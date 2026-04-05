"""
NEXUS Agent Orchestrator
========================
This is the brain of Nexus. It runs the full agent loop:
  Goal → Plan → Execute (with tools) → Synthesize → Quiz → Advise → Report

Uses Gemini via Vertex AI with function calling for tool selection.
Streams every step to the frontend via WebSocket.
"""
import os
import json
import asyncio
import time
from typing import Optional

import google.generativeai as genai
from google.generativeai.types import content_types

from .websocket_manager import manager
from .tools import WebSearchTool, DataAnalyzerTool, ChartGenTool
from .models.schemas import (
    Task, TaskStatus, StreamType, AgentState,
    QuizSet, AdvisorOutput, Report
)
from .models.prompts import (
    SYSTEM_PROMPT, PLAN_PROMPT, TOOL_SELECT_PROMPT,
    SYNTHESIZE_PROMPT, QUIZ_PROMPT, ADVISOR_PROMPT, REPORT_PROMPT
)

# JSON Schema keys not supported by Gemini's protobuf Schema (e.g. OpenAPI "default")
_GEMINI_SCHEMA_SKIP = frozenset({"default", "$schema", "additionalProperties"})


def _strip_unsupported_schema_fields(obj):
    if isinstance(obj, dict):
        return {
            k: _strip_unsupported_schema_fields(v)
            for k, v in obj.items()
            if k not in _GEMINI_SCHEMA_SKIP
        }
    if isinstance(obj, list):
        return [_strip_unsupported_schema_fields(x) for x in obj]
    return obj


def _tool_schema_specs(tools: dict) -> list[tuple[str, str, dict]]:
    """(name, description, parameters) for each tool, safe for Gemini / Vertex schemas."""
    specs: list[tuple[str, str, dict]] = []
    for t in tools.values():
        fd = t.get_function_declaration()
        params = fd.get("parameters")
        if params is not None:
            params = _strip_unsupported_schema_fields(params)
        else:
            params = {"type": "object", "properties": {}}
        specs.append((fd["name"], fd.get("description") or "", params))
    return specs


class NexusAgent:
    """
    The autonomous research agent.
    
    Usage:
        agent = NexusAgent(session_id="abc123")
        await agent.run("Research EV charging in India")
    """
    
    def __init__(self, session_id: str):
        self.session_id = session_id
        self.state = AgentState.idle
        self.tasks: list[Task] = []
        self.findings: list[dict] = []  # All tool results accumulated
        self.synthesis: dict = {}
        self.redirect_instruction: Optional[str] = None
        self.mock_mode = False
        
        # Initialize tools
        self.tools = {
            "web_search": WebSearchTool(),
            "analyze_data": DataAnalyzerTool(),
            "generate_chart": ChartGenTool(),
        }
        
        # Gemini: Vertex AI (project + ADC / service account) OR AI Studio API key
        project = os.getenv("GOOGLE_CLOUD_PROJECT", "").strip()
        api_key = os.getenv("GOOGLE_API_KEY", "").strip()
        model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
        specs = _tool_schema_specs(self.tools)

        if project:
            import vertexai
            from vertexai.generative_models import FunctionDeclaration, GenerativeModel, Tool

            location = os.getenv("GOOGLE_CLOUD_LOCATION", "us-central1").strip()
            vertexai.init(project=project, location=location)
            declarations = [
                FunctionDeclaration(name=n, description=desc, parameters=params)
                for n, desc, params in specs
            ]
            self.model = GenerativeModel(
                model_name,
                tools=[Tool(function_declarations=declarations)],
                system_instruction=SYSTEM_PROMPT,
            )
            print(
                f"[NEXUS] Using Vertex AI (project={project}, location={location}, model={model_name})"
            )
        elif api_key:
            genai.configure(api_key=api_key)
            function_declarations = [
                content_types.FunctionDeclaration(
                    name=n, description=desc, parameters=params,
                )
                for n, desc, params in specs
            ]
            self.model = genai.GenerativeModel(
                model_name=model_name,
                system_instruction=SYSTEM_PROMPT,
                tools=function_declarations,
            )
            print("[NEXUS] Using Gemini API (GOOGLE_API_KEY)")
        else:
            print(
                "[NEXUS] No GOOGLE_CLOUD_PROJECT or GOOGLE_API_KEY — running in MOCK MODE"
            )
            self.mock_mode = True
            self.model = None
    
    # ─── Main Agent Loop ──────────────────────────────────────────
    
    async def run(self, goal: str):
        """
        Run the complete agent pipeline for a given goal.
        This is the main entry point.
        """
        try:
            if self.mock_mode:
                await self._run_mock(goal)
                return
            
            # Phase 1: PLAN
            self.state = AgentState.planning
            await self._stream("think", f"Received goal: \"{goal}\". Let me break this down into subtasks...")
            await self._plan(goal)
            
            # Phase 2: EXECUTE each task
            self.state = AgentState.executing
            for i, task in enumerate(self.tasks):
                # Check for pause
                await manager.wait_if_paused(self.session_id)
                
                # Check for redirect
                if self.redirect_instruction:
                    await self._stream("think", f"Redirecting: {self.redirect_instruction}")
                    goal = f"{goal}. Additional direction: {self.redirect_instruction}"
                    self.redirect_instruction = None
                
                await self._execute_task(task, goal)
            
            # Phase 3: SYNTHESIZE
            self.state = AgentState.synthesizing
            await self._stream("think", "All tasks complete. Synthesizing findings across all subtasks...")
            await self._synthesize(goal)
            
            # Phase 4: GENERATE outputs (quiz, advisor, report)
            self.state = AgentState.advising
            await self._stream("think", "Generating comprehension quiz, research advisor suggestions, and final report...")
            
            await asyncio.gather(
                self._generate_quiz(goal),
                self._generate_advisor(goal),
                self._generate_report(goal),
            )
            
            # Done
            self.state = AgentState.complete
            await self._stream("complete", "Research complete. Review the findings, take the quiz, and explore follow-up directions.")
        
        except Exception as e:
            self.state = AgentState.error
            await self._stream("error", f"Agent error: {str(e)}")
            raise
    
    # ─── Phase 1: Planning ────────────────────────────────────────
    
    async def _plan(self, goal: str):
        """Use Gemini to break the goal into subtasks."""
        prompt = PLAN_PROMPT.format(goal=goal)
        
        try:
            response = await asyncio.to_thread(
                self.model.generate_content, prompt
            )
            
            # Parse the JSON response
            text = response.text.strip()
            # Clean markdown code fences if present
            if text.startswith("```"):
                text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
            
            plan = json.loads(text)
            
            self.tasks = [
                Task(
                    id=t["id"],
                    label=t["label"],
                    tool=t.get("tool", ""),
                    status=TaskStatus.pending,
                )
                for t in plan["tasks"]
            ]
            
            # Stream the plan to frontend
            await self._stream("plan", f"Created plan with {len(self.tasks)} subtasks", data={
                "tasks": [t.model_dump() for t in self.tasks]
            })
            
            for task in self.tasks:
                await self._stream("think", f"Planned: [{task.id}] {task.label} → using {task.tool}", task_id=task.id)
                await asyncio.sleep(0.3)  # Small delay for visual effect
        
        except json.JSONDecodeError:
            # Fallback: create a default plan
            self.tasks = [
                Task(id=1, label="Research the topic", tool="web_search", status=TaskStatus.pending),
                Task(id=2, label="Analyze findings", tool="analyze_data", status=TaskStatus.pending),
                Task(id=3, label="Identify gaps", tool="analyze_data", status=TaskStatus.pending),
                Task(id=4, label="Generate report", tool="generate_chart", status=TaskStatus.pending),
            ]
            await self._stream("plan", "Created default 4-task plan", data={
                "tasks": [t.model_dump() for t in self.tasks]
            })
    
    # ─── Phase 2: Execution ───────────────────────────────────────
    
    async def _execute_task(self, task: Task, goal: str):
        """Execute a single task using Gemini + tool calling."""
        task.status = TaskStatus.active
        start = time.time()
        
        await self._stream("act", f"Starting: {task.label}", task_id=task.id, task_status="active")
        
        # Build context from completed findings
        completed = "\n".join(
            f"Task {f['task_id']}: {f['result']}"
            for f in self.findings
        )
        
        prompt = TOOL_SELECT_PROMPT.format(
            goal=goal,
            completed_findings=completed or "No findings yet.",
            current_task=task.label,
            task_description=f"Use the {task.tool} tool to complete this task.",
        )
        
        try:
            # Call Gemini with function calling enabled
            response = await asyncio.to_thread(
                self.model.generate_content, prompt
            )
            
            # Check if Gemini wants to call a function
            tool_result = None
            
            if response.candidates and response.candidates[0].content.parts:
                for part in response.candidates[0].content.parts:
                    # Handle function calls
                    if hasattr(part, 'function_call') and part.function_call:
                        fc = part.function_call
                        tool_name = fc.name
                        tool_args = dict(fc.args) if fc.args else {}
                        
                        await self._stream("act", f"Calling {tool_name}: {json.dumps(tool_args)[:200]}", task_id=task.id)
                        
                        # Execute the tool
                        if tool_name in self.tools:
                            tool_result = await self.tools[tool_name].execute(**tool_args)
                            await self._stream("data", tool_result["result"][:500], task_id=task.id)
                        else:
                            tool_result = {"success": False, "result": f"Unknown tool: {tool_name}", "data": {}}
                    
                    # Handle text responses (reasoning)
                    elif hasattr(part, 'text') and part.text:
                        await self._stream("think", part.text[:500], task_id=task.id)
            
            # If no function was called, use the tool directly based on task.tool
            if tool_result is None and task.tool in self.tools:
                await self._stream("act", f"Direct call to {task.tool}", task_id=task.id)
                if task.tool == "web_search":
                    tool_result = await self.tools["web_search"].execute(query=f"{goal} {task.label}")
                elif task.tool == "analyze_data":
                    tool_result = await self.tools["analyze_data"].execute(
                        data=completed, instruction=task.label
                    )
                elif task.tool == "generate_chart":
                    tool_result = await self.tools["generate_chart"].execute(
                        data=completed, chart_type="bar", title=task.label
                    )
                if tool_result:
                    await self._stream("data", tool_result["result"][:500], task_id=task.id)
            
            # Store findings
            duration = round(time.time() - start, 1)
            task.status = TaskStatus.done
            task.duration = f"{duration}s"
            task.result = (tool_result or {}).get("result", "Completed")[:300]
            
            self.findings.append({
                "task_id": task.id,
                "task_label": task.label,
                "result": task.result,
                "data": (tool_result or {}).get("data", {}),
                "duration": duration,
            })
            
            await self._stream("data", f"Completed: {task.label} ({duration}s)", task_id=task.id, task_status="done")
        
        except Exception as e:
            task.status = TaskStatus.failed
            task.result = f"Failed: {str(e)}"
            await self._stream("error", f"Task failed: {str(e)}", task_id=task.id, task_status="failed")
    
    # ─── Phase 3: Synthesis ───────────────────────────────────────
    
    async def _synthesize(self, goal: str):
        """Synthesize all findings into a coherent analysis."""
        all_findings = "\n\n".join(
            f"[Task {f['task_id']}] {f['task_label']}:\n{f['result']}"
            for f in self.findings
        )
        
        prompt = SYNTHESIZE_PROMPT.format(goal=goal, all_findings=all_findings)
        
        try:
            response = await asyncio.to_thread(
                self.model.generate_content, prompt
            )
            text = response.text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
            
            self.synthesis = json.loads(text)
            await self._stream("data", f"Synthesis complete: {self.synthesis.get('executive_summary', '')[:300]}")
        
        except (json.JSONDecodeError, Exception) as e:
            self.synthesis = {
                "executive_summary": "Synthesis completed with available findings.",
                "key_findings": [f["result"] for f in self.findings],
                "gaps_identified": [],
            }
            await self._stream("data", "Synthesis complete (fallback mode)")
    
    # ─── Phase 4a: Quiz Generation ────────────────────────────────
    
    async def _generate_quiz(self, goal: str):
        """Generate comprehension quiz from findings."""
        findings_text = "\n".join(
            f"- {f['result']}" for f in self.findings
        )
        
        prompt = QUIZ_PROMPT.format(
            num_questions=4,
            findings=findings_text,
        )
        
        try:
            response = await asyncio.to_thread(
                self.model.generate_content, prompt
            )
            text = response.text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
            
            quiz_data = json.loads(text)
            await self._stream("quiz", "Quiz generated", data=quiz_data)
        
        except Exception as e:
            await self._stream("error", f"Quiz generation failed: {str(e)}")
    
    # ─── Phase 4b: Advisor Generation ─────────────────────────────
    
    async def _generate_advisor(self, goal: str):
        """Generate follow-up research and gap analysis."""
        findings_text = "\n".join(f"- {f['result']}" for f in self.findings)
        gaps_text = "\n".join(f"- {g}" for g in self.synthesis.get("gaps_identified", []))
        
        prompt = ADVISOR_PROMPT.format(
            goal=goal,
            findings=findings_text,
            gaps=gaps_text or "No specific gaps identified yet.",
        )
        
        try:
            response = await asyncio.to_thread(
                self.model.generate_content, prompt
            )
            text = response.text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
            
            advisor_data = json.loads(text)
            await self._stream("advisor", "Research advisor suggestions ready", data=advisor_data)
        
        except Exception as e:
            await self._stream("error", f"Advisor generation failed: {str(e)}")
    
    # ─── Phase 4c: Report Generation ──────────────────────────────
    
    async def _generate_report(self, goal: str):
        """Generate the final report."""
        findings_text = "\n".join(f"- {f['result']}" for f in self.findings)
        synthesis_text = json.dumps(self.synthesis, indent=2)
        
        prompt = REPORT_PROMPT.format(
            goal=goal,
            synthesis=synthesis_text,
            findings=findings_text,
        )
        
        try:
            response = await asyncio.to_thread(
                self.model.generate_content, prompt
            )
            text = response.text.strip()
            if text.startswith("```"):
                text = text.split("\n", 1)[1].rsplit("```", 1)[0].strip()
            
            report_data = json.loads(text)
            await self._stream("report", "Report generated", data=report_data)
        
        except Exception as e:
            await self._stream("error", f"Report generation failed: {str(e)}")
    
    # ─── Utility ──────────────────────────────────────────────────
    
    async def _stream(self, stream_type: str, text: str, task_id: int = None, 
                       task_status: str = None, data: dict = None):
        """Send a stream message to connected WebSocket clients."""
        await manager.broadcast_stream(
            self.session_id,
            stream_type=stream_type,
            text=text,
            task_id=task_id,
            task_status=task_status,
            data=data,
        )
        # Small delay so frontend can render each message visually
        await asyncio.sleep(0.15)
    
    def set_redirect(self, instruction: str):
        """Set a redirect instruction for the next task."""
        self.redirect_instruction = instruction
    
    def get_status(self) -> dict:
        """Get current agent status."""
        return {
            "session_id": self.session_id,
            "state": self.state.value,
            "current_task": next(
                (t.id for t in self.tasks if t.status == TaskStatus.active), None
            ),
            "tasks_completed": sum(1 for t in self.tasks if t.status == TaskStatus.done),
            "tasks_total": len(self.tasks),
        }
    
    # ─── Mock Mode (runs without API keys) ────────────────────────

    async def _run_mock(self, goal: str):
        """
        Simulate the full agent loop with realistic mock data.
        This lets you test the entire UI flow without any API keys.
        """
        await self._stream("think", f"[MOCK MODE] Received goal: \"{goal}\". Breaking into subtasks...")
        await asyncio.sleep(0.5)

        # Phase 1: Plan
        self.state = AgentState.planning
        mock_tasks = [
            {"id": 1, "label": "Research key players", "tool": "web_search"},
            {"id": 2, "label": "Analyze market data", "tool": "analyze_data"},
            {"id": 3, "label": "Compare technologies", "tool": "web_search"},
            {"id": 4, "label": "Identify market gaps", "tool": "analyze_data"},
            {"id": 5, "label": "Suggest follow-ups", "tool": "analyze_data"},
        ]
        self.tasks = [Task(id=t["id"], label=t["label"], tool=t["tool"], status=TaskStatus.pending) for t in mock_tasks]
        await self._stream("plan", f"Created plan with {len(self.tasks)} subtasks", data={"tasks": [t.model_dump() for t in self.tasks]})
        await asyncio.sleep(0.3)

        # Phase 2: Execute each task
        self.state = AgentState.executing
        mock_results = [
            "Found 12 relevant companies. Key players: Tata Power ($1.8B), Ather Energy ($780M), ChargeZone ($520M), Statiq ($410M), Exponent Energy.",
            "Total sector funding: $4.2B across Series A-D. Tata Power leads at 43%. Battery swapping growing 340% YoY.",
            "DC fast charging holds 60% market share, AC slow charging 25%, battery swapping 15% but fastest-growing segment.",
            "Critical gap: Rural charging infrastructure has <5% penetration despite 40% of projected EV growth in tier-2/3 cities. No unified payment system across networks.",
            "Follow-up areas identified: battery swapping standardization, rural infrastructure expansion, V2G grid integration.",
        ]

        for i, task in enumerate(self.tasks):
            await manager.wait_if_paused(self.session_id)
            
            task.status = TaskStatus.active
            await self._stream("act", f"Starting: {task.label}", task_id=task.id, task_status="active")
            await asyncio.sleep(0.8)

            await self._stream("think", f"Analyzing data for: {task.label}...", task_id=task.id)
            await asyncio.sleep(0.6)

            await self._stream("act", f"Calling {task.tool} tool...", task_id=task.id)
            await asyncio.sleep(1.0)

            result = mock_results[i]
            task.status = TaskStatus.done
            task.duration = f"{1.5 + i * 0.8:.1f}s"
            task.result = result
            self.findings.append({"task_id": task.id, "task_label": task.label, "result": result, "data": {}, "duration": 1.5 + i * 0.8})

            await self._stream("data", result, task_id=task.id, task_status="done")
            await asyncio.sleep(0.4)

        # Phase 3: Synthesize
        self.state = AgentState.synthesizing
        await self._stream("think", "All tasks complete. Cross-referencing findings across all subtasks...")
        await asyncio.sleep(1.0)
        self.synthesis = {
            "executive_summary": f"Research on \"{goal}\" reveals a $4.2B market dominated by Tata Power (43%). Battery swapping is the fastest-growing segment at 340% YoY, while rural infrastructure remains critically underserved at <5% penetration.",
            "key_findings": [f["result"] for f in self.findings],
            "gaps_identified": ["Rural charging <5% penetration", "No unified payment system", "30-40% charger downtime"],
        }
        await self._stream("data", self.synthesis["executive_summary"])
        await asyncio.sleep(0.5)

        # Phase 4: Generate quiz, advisor, report
        self.state = AgentState.advising
        await self._stream("think", "Generating quiz, research advisor, and report...")
        await asyncio.sleep(0.5)

        # Quiz
        await self._stream("quiz", "Quiz generated", data={
            "questions": [
                {"question": "Which company leads total funding?", "options": ["Ather Energy", "Tata Power", "ChargeZone", "Exponent"], "correct_index": 1, "explanation": "Tata Power leads with $1.8B — 43% of total $4.2B.", "difficulty": "recall"},
                {"question": "What is battery swapping's YoY growth?", "options": ["120%", "210%", "340%", "480%"], "correct_index": 2, "explanation": "Battery swapping shows 340% YoY growth in urban two-wheeler segments.", "difficulty": "recall"},
                {"question": "Which gap is the largest opportunity?", "options": ["Urban fast-charging", "Rural infrastructure", "Fleet management", "Highway corridors"], "correct_index": 1, "explanation": "Rural infrastructure has <5% penetration despite 40% projected growth.", "difficulty": "analysis"},
                {"question": "What's the best investment strategy?", "options": ["More urban chargers", "Rural + battery swap combo", "Fleet-only networks", "Highway corridors"], "correct_index": 1, "explanation": "Combining rural expansion (biggest gap) with battery swapping (fastest growth) addresses both supply and demand.", "difficulty": "strategy"},
            ]
        })

        # Advisor
        await self._stream("advisor", "Research advisor ready", data={
            "follow_ups": [
                {"tag": "FOLLOW-UP", "title": "Battery Swapping Standardization", "description": "Research ASEAN regulatory landscape and interoperability standards for battery swapping.", "why": "Fastest-growing segment with unresolved technical barriers.", "priority": "HIGH"},
                {"tag": "FOLLOW-UP", "title": "Tier-2/3 City EV Adoption", "description": "Investigate consumer behavior, two-wheeler dominance, and FAME III subsidy impact.", "why": "Largest untapped market at 40% of projected growth.", "priority": "HIGH"},
                {"tag": "FUTURE WORK", "title": "V2G Grid Integration", "description": "Explore vehicle-to-grid coupling with India's solar expansion.", "why": "Grid stability flagged as growing concern.", "priority": "MEDIUM"},
                {"tag": "FUTURE WORK", "title": "AI-Optimized Station Placement", "description": "Use geospatial + traffic data to model optimal placement.", "why": "Current approach is ad-hoc; data-driven could 3x utilization.", "priority": "MEDIUM"},
            ],
            "gaps": [
                {"problem": "No unified payment across networks", "impact": "Users need 4-5 apps", "opportunity": "Universal EV payment roaming platform", "feasibility": "HIGH"},
                {"problem": "Inconsistent charging speeds", "impact": "Consumer confusion, range anxiety", "opportunity": "Standardized speed-tier labeling system", "feasibility": "HIGH"},
                {"problem": "30-40% charger downtime", "impact": "Erodes trust in public charging", "opportunity": "IoT predictive maintenance platform", "feasibility": "MEDIUM"},
            ]
        })

        # Report
        await self._stream("report", "Report generated", data={
            "title": f"Research Report: {goal}",
            "subtitle": "5 tasks · 3 tools · mock mode",
            "sections": [
                {"number": "1.1", "title": "Executive Summary", "content": self.synthesis["executive_summary"]},
                {"number": "1.2", "title": "Key Players", "content": "12 companies identified. Tata Power leads public charging deployment, Ather dominates integrated ecosystem. ChargeZone and Statiq rising in highway corridors."},
                {"number": "1.3", "title": "Technology Landscape", "content": "DC fast charging 60% share, AC slow 25%, battery swapping 15% (340% YoY). Swapping dominant in urban two-wheeler segment."},
                {"number": "1.4", "title": "Critical Gaps", "content": "No unified payment, inconsistent speed labeling, 30-40% downtime, <5% rural penetration. Each maps to a viable opportunity."},
            ],
            "chart_data": {
                "title": "Funding Distribution",
                "type": "bar",
                "labels": ["Tata Power", "Ather", "ChargeZone", "Statiq", "Others"],
                "values": [1800, 780, 520, 410, 690],
                "display_values": ["$1.8B", "$780M", "$520M", "$410M", "$690M"]
            }
        })

        # Done
        self.state = AgentState.complete
        await self._stream("complete", "Research complete. Review findings, take the quiz, and explore follow-up directions.")


# ─── Session Store ────────────────────────────────────────────────
# In production, use Redis. For hackathon, in-memory is fine.
active_agents: dict[str, NexusAgent] = {}
