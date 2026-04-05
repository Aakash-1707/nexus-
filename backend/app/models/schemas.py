"""
Pydantic models for the Nexus API.
These define the shape of every request, response, and WebSocket message.
"""
from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum
import uuid
import time


# ─── Enums ────────────────────────────────────────────────────────────

class TaskStatus(str, Enum):
    pending = "pending"
    active = "active"
    done = "done"
    failed = "failed"
    paused = "paused"

class StreamType(str, Enum):
    think = "think"     # Agent reasoning
    act = "act"         # Tool being called
    data = "data"       # Tool result
    error = "error"     # Error occurred
    plan = "plan"       # Task plan created
    complete = "complete"  # Agent finished
    quiz = "quiz"       # Quiz generated
    advisor = "advisor" # Advisor suggestions generated
    report = "report"   # Report generated
    paused = "paused"   # Agent paused, waiting for human

class AgentState(str, Enum):
    idle = "idle"
    planning = "planning"
    executing = "executing"
    synthesizing = "synthesizing"
    advising = "advising"
    paused = "paused"
    complete = "complete"
    error = "error"


# ─── Request Models ───────────────────────────────────────────────────

class LaunchRequest(BaseModel):
    """Request to start the agent with a research goal."""
    goal: str = Field(..., min_length=5, max_length=2000, description="The research goal in plain English")

class RedirectRequest(BaseModel):
    """Request to redirect the agent mid-run."""
    new_direction: str = Field(..., min_length=5, max_length=1000, description="New direction for the agent")


# ─── Task Models ──────────────────────────────────────────────────────

class Task(BaseModel):
    """A single subtask in the agent's plan."""
    id: int
    label: str
    status: TaskStatus = TaskStatus.pending
    tool: str = ""
    duration: str = "—"
    result: str = ""

class TaskPlan(BaseModel):
    """The agent's complete plan for a research goal."""
    goal: str
    tasks: list[Task]


# ─── WebSocket Message Models ─────────────────────────────────────────

class WSMessage(BaseModel):
    """A message sent over WebSocket to the frontend."""
    type: StreamType
    text: str = ""
    task_id: Optional[int] = None
    task_status: Optional[TaskStatus] = None
    data: Optional[dict] = None
    timestamp: float = Field(default_factory=time.time)


# ─── Quiz Models ──────────────────────────────────────────────────────

class QuizQuestion(BaseModel):
    question: str
    options: list[str]
    correct_index: int
    explanation: str
    difficulty: str = "recall"  # recall, analysis, strategy

class QuizSet(BaseModel):
    questions: list[QuizQuestion]


# ─── Advisor Models ───────────────────────────────────────────────────

class FollowUp(BaseModel):
    tag: str  # "FOLLOW-UP" or "FUTURE WORK"
    title: str
    description: str
    why: str
    priority: str  # HIGH, MEDIUM, LOW

class GapOpportunity(BaseModel):
    problem: str
    impact: str
    opportunity: str
    feasibility: str  # HIGH, MEDIUM, LOW

class AdvisorOutput(BaseModel):
    follow_ups: list[FollowUp]
    gaps: list[GapOpportunity]


# ─── Report Models ────────────────────────────────────────────────────

class ReportSection(BaseModel):
    number: str
    title: str
    content: str

class Report(BaseModel):
    title: str
    subtitle: str
    sections: list[ReportSection]
    chart_data: Optional[dict] = None


# ─── Session / Response Models ────────────────────────────────────────

class LaunchResponse(BaseModel):
    session_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str = "launched"
    message: str = "Agent started. Connect to WebSocket for live updates."

class AgentStatusResponse(BaseModel):
    session_id: str
    state: AgentState
    current_task: Optional[int] = None
    tasks_completed: int = 0
    tasks_total: int = 0
