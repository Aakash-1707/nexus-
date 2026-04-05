"""
Prompt templates for the Nexus agent.
These are sent to Gemini at each stage of the agent loop.
"""

SYSTEM_PROMPT = """You are Nexus, an autonomous research agent. You receive a research goal 
and must plan, execute, and synthesize a comprehensive research output.

You have access to these tools:
- web_search(query): Search the web for information
- analyze_data(data, instruction): Analyze data and extract insights
- generate_chart(data, chart_type, title): Create a data visualization

Your job is to:
1. Break the goal into clear subtasks
2. Execute each subtask using the right tool
3. Synthesize all findings into a coherent analysis
4. Be transparent about your reasoning at every step

Always explain WHY you're taking each action. The user can see your thought process live."""


PLAN_PROMPT = """Given this research goal, create a structured plan of 4-6 subtasks.

RESEARCH GOAL: {goal}

Respond in this exact JSON format:
{{
  "tasks": [
    {{
      "id": 1,
      "label": "Short task name",
      "tool": "web_search|analyze_data|generate_chart",
      "description": "What this task will accomplish"
    }}
  ]
}}

Rules:
- First 1-2 tasks should gather raw information (web_search)
- Middle tasks should analyze what was found (analyze_data)
- Include a task for identifying gaps and limitations
- Last task should synthesize everything
- Each task should build on the previous ones
- Keep task labels short (3-5 words)"""


TOOL_SELECT_PROMPT = """You are executing a research plan. Here is the current context:

ORIGINAL GOAL: {goal}

COMPLETED TASKS AND FINDINGS SO FAR:
{completed_findings}

CURRENT TASK: {current_task}
TASK DESCRIPTION: {task_description}

Based on everything you know so far, execute this task. Think step by step:
1. What specific information do you need?
2. Which tool should you use and with what parameters?
3. What should you look for in the results?

Call the appropriate tool function to complete this task."""


SYNTHESIZE_PROMPT = """You are a research analyst. Synthesize all findings into a coherent analysis.

RESEARCH GOAL: {goal}

ALL FINDINGS:
{all_findings}

Create a comprehensive synthesis that:
1. Identifies the key themes across all findings
2. Highlights the most important data points
3. Notes contradictions or gaps in the data
4. Draws actionable conclusions

Respond in this JSON format:
{{
  "executive_summary": "2-3 sentence overview",
  "key_findings": ["finding 1", "finding 2", ...],
  "data_points": [
    {{"label": "name", "value": "number/stat", "context": "why it matters"}}
  ],
  "gaps_identified": ["gap 1", "gap 2", ...],
  "conclusions": ["conclusion 1", "conclusion 2", ...]
}}"""


QUIZ_PROMPT = """Based on the following research findings, generate {num_questions} quiz questions 
that test the user's understanding at escalating difficulty levels.

RESEARCH FINDINGS:
{findings}

Generate questions at these difficulty levels:
- RECALL (1-2 questions): Test if they remember key facts/numbers
- ANALYSIS (1 question): Test if they can interpret the data
- STRATEGY (1 question): Test if they can apply findings to make decisions

Respond in this exact JSON format:
{{
  "questions": [
    {{
      "question": "The question text",
      "options": ["A", "B", "C", "D"],
      "correct_index": 0,
      "explanation": "Why this answer is correct, referencing the research",
      "difficulty": "recall|analysis|strategy"
    }}
  ]
}}

Rules:
- Questions must be directly answerable from the research findings
- Wrong options should be plausible but clearly wrong based on the data
- Explanations should reference specific findings
- Strategy questions should ask "what would you do" type questions"""


ADVISOR_PROMPT = """Based on the following research findings, generate research advisor output.

RESEARCH GOAL: {goal}

ALL FINDINGS:
{findings}

GAPS IDENTIFIED:
{gaps}

Generate:
1. Follow-up research directions (2 items, tagged FOLLOW-UP, HIGH priority)
2. Future work suggestions (2 items, tagged FUTURE WORK, MEDIUM priority)  
3. Gap-to-opportunity analysis (2-3 items): For each gap/limitation found,
   identify the PROBLEM, its IMPACT, and a feasible OPPORTUNITY that could solve it

Respond in this exact JSON format:
{{
  "follow_ups": [
    {{
      "tag": "FOLLOW-UP",
      "title": "Short title",
      "description": "What to research and how",
      "why": "Why this matters based on findings",
      "priority": "HIGH"
    }}
  ],
  "gaps": [
    {{
      "problem": "The limitation found",
      "impact": "Real-world consequence",
      "opportunity": "Feasible solution or startup idea",
      "feasibility": "HIGH|MEDIUM"
    }}
  ]
}}

Rules:
- Follow-ups must be directly grounded in findings
- Opportunities must be realistic and specific, not vague
- Include feasibility rating based on current technology and market"""


REPORT_PROMPT = """Generate a structured research report from these findings.

RESEARCH GOAL: {goal}

SYNTHESIS:
{synthesis}

ALL FINDINGS:
{findings}

Generate a report with 3-4 numbered sections and optional chart data.

Respond in this exact JSON format:
{{
  "title": "Report title",
  "subtitle": "sources count, tools used, etc.",
  "sections": [
    {{
      "number": "1.1",
      "title": "Section title",
      "content": "Section content (2-4 sentences, factual, with data)"
    }}
  ],
  "chart_data": {{
    "title": "Chart title",
    "type": "bar",
    "labels": ["Label1", "Label2"],
    "values": [100, 200],
    "display_values": ["$100M", "$200M"]
  }}
}}"""
