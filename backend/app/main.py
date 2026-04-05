"""
NEXUS — Main FastAPI Application
=================================
This is the entry point. Run with:
  uvicorn app.main:app --reload --port 8000
"""
import os
import asyncio
import uuid

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from .agent import NexusAgent, active_agents
from .websocket_manager import manager
from .models.schemas import (
    LaunchRequest, LaunchResponse, RedirectRequest, AgentStatusResponse
)

# Load environment variables
load_dotenv()

# ─── App Setup ────────────────────────────────────────────────────

app = FastAPI(
    title="Nexus API",
    description="Autonomous Research Agent — Backend API",
    version="1.0.0",
)

# CORS — allow frontend to connect
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Health Check ─────────────────────────────────────────────────

@app.get("/")
async def root():
    return {
        "name": "Nexus API",
        "version": "1.0.0",
        "status": "running",
        "active_sessions": len(active_agents),
    }


# ─── Launch Agent ─────────────────────────────────────────────────

@app.post("/api/agent/launch", response_model=LaunchResponse)
async def launch_agent(request: LaunchRequest):
    """
    Start a new agent session with a research goal.
    Returns a session_id. Connect to the WebSocket at
    /api/agent/stream/{session_id} to receive live updates.
    """
    session_id = str(uuid.uuid4())
    
    # Create the agent
    agent = NexusAgent(session_id=session_id)
    active_agents[session_id] = agent
    
    # Run the agent in the background (don't block the response)
    asyncio.create_task(_run_agent_safe(agent, request.goal))
    
    return LaunchResponse(
        session_id=session_id,
        status="launched",
        message="Agent started. Connect to WebSocket for live updates.",
    )


async def _run_agent_safe(agent: NexusAgent, goal: str):
    """Run agent with error handling. Cleans up on completion."""
    try:
        # Small delay to let WebSocket connect first
        await asyncio.sleep(0.5)
        await agent.run(goal)
    except Exception as e:
        print(f"Agent error: {e}")
    # Note: We keep the agent in active_agents so status can be queried.
    # In production, add TTL-based cleanup.


# ─── WebSocket Streaming ──────────────────────────────────────────

@app.websocket("/api/agent/stream/{session_id}")
async def agent_stream(websocket: WebSocket, session_id: str):
    """
    WebSocket endpoint for receiving live agent updates.
    
    Connect to this after calling /api/agent/launch.
    Messages are JSON objects with:
      - type: "think" | "act" | "data" | "plan" | "quiz" | "advisor" | "report" | "complete" | "error" | "paused"
      - text: human-readable message
      - task_id: which task this relates to (optional)
      - task_status: "pending" | "active" | "done" | "failed" (optional)
      - data: structured data payload (optional)
      - timestamp: unix timestamp
    """
    await manager.connect(session_id, websocket)
    
    try:
        # Keep connection alive and listen for client messages
        while True:
            try:
                # Wait for messages from the frontend (pause/resume/redirect)
                data = await asyncio.wait_for(websocket.receive_json(), timeout=30.0)
                
                if data.get("action") == "pause":
                    manager.pause(session_id)
                    await manager.broadcast_stream(session_id, "paused", "Agent paused by user")
                
                elif data.get("action") == "resume":
                    manager.resume(session_id)
                    await manager.broadcast_stream(session_id, "think", "Agent resumed")
                
                elif data.get("action") == "redirect":
                    if session_id in active_agents:
                        active_agents[session_id].set_redirect(data.get("instruction", ""))
                        await manager.broadcast_stream(
                            session_id, "think",
                            f"Redirect received: {data.get('instruction', '')}"
                        )
                
            except asyncio.TimeoutError:
                # Send a heartbeat to keep the connection alive
                try:
                    await websocket.send_json({"type": "heartbeat"})
                except Exception:
                    break
    
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(session_id, websocket)


# ─── Agent Control Endpoints ──────────────────────────────────────

@app.post("/api/agent/pause/{session_id}")
async def pause_agent(session_id: str):
    """Pause the agent. It will stop after the current task completes."""
    if session_id not in active_agents:
        raise HTTPException(404, "Session not found")
    
    manager.pause(session_id)
    await manager.broadcast_stream(session_id, "paused", "Agent paused")
    return {"status": "paused"}


@app.post("/api/agent/resume/{session_id}")
async def resume_agent(session_id: str):
    """Resume a paused agent."""
    if session_id not in active_agents:
        raise HTTPException(404, "Session not found")
    
    manager.resume(session_id)
    await manager.broadcast_stream(session_id, "think", "Agent resumed")
    return {"status": "resumed"}


@app.post("/api/agent/redirect/{session_id}")
async def redirect_agent(session_id: str, request: RedirectRequest):
    """Redirect the agent with new instructions. Takes effect at the next task."""
    if session_id not in active_agents:
        raise HTTPException(404, "Session not found")
    
    active_agents[session_id].set_redirect(request.new_direction)
    await manager.broadcast_stream(
        session_id, "think",
        f"Redirect queued: {request.new_direction}"
    )
    return {"status": "redirect_queued", "instruction": request.new_direction}


@app.get("/api/agent/status/{session_id}", response_model=AgentStatusResponse)
async def agent_status(session_id: str):
    """Get the current status of an agent session."""
    if session_id not in active_agents:
        raise HTTPException(404, "Session not found")
    
    return active_agents[session_id].get_status()


# ─── Init ─────────────────────────────────────────────────────────

@app.get("/__init__")
async def app_init():
    return {"status": "initialized"}
