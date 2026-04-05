"""
WebSocket Connection Manager.
Handles multiple concurrent agent sessions and broadcasts
live updates to connected frontend clients.
"""
import json
import asyncio
from typing import Optional
from fastapi import WebSocket


class ConnectionManager:
    """Manages WebSocket connections for agent streaming."""
    
    def __init__(self):
        # Map of session_id -> list of connected WebSockets
        self.connections: dict[str, list[WebSocket]] = {}
        # Map of session_id -> asyncio.Event for pause/resume
        self.pause_events: dict[str, asyncio.Event] = {}
    
    async def connect(self, session_id: str, websocket: WebSocket):
        """Accept a new WebSocket connection for a session."""
        await websocket.accept()
        if session_id not in self.connections:
            self.connections[session_id] = []
        self.connections[session_id].append(websocket)
        
        # Create pause event (set = running, clear = paused)
        if session_id not in self.pause_events:
            self.pause_events[session_id] = asyncio.Event()
            self.pause_events[session_id].set()  # Start in running state
    
    def disconnect(self, session_id: str, websocket: WebSocket):
        """Remove a WebSocket connection."""
        if session_id in self.connections:
            self.connections[session_id] = [
                ws for ws in self.connections[session_id] if ws != websocket
            ]
            if not self.connections[session_id]:
                del self.connections[session_id]
                if session_id in self.pause_events:
                    del self.pause_events[session_id]
    
    async def send(self, session_id: str, message: dict):
        """Send a message to all WebSocket clients for a session."""
        if session_id not in self.connections:
            return
        
        dead = []
        for ws in self.connections[session_id]:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        
        # Clean up dead connections
        for ws in dead:
            self.connections[session_id].remove(ws)
    
    async def broadcast_stream(self, session_id: str, stream_type: str, text: str, 
                                task_id: int = None, task_status: str = None, data: dict = None):
        """Convenience method to send a typed stream message."""
        import time
        message = {
            "type": stream_type,
            "text": text,
            "task_id": task_id,
            "task_status": task_status,
            "data": data,
            "timestamp": time.time(),
        }
        await self.send(session_id, message)
    
    def pause(self, session_id: str):
        """Pause the agent for a session."""
        if session_id in self.pause_events:
            self.pause_events[session_id].clear()
    
    def resume(self, session_id: str):
        """Resume the agent for a session."""
        if session_id in self.pause_events:
            self.pause_events[session_id].set()
    
    def is_paused(self, session_id: str) -> bool:
        """Check if agent is paused."""
        if session_id in self.pause_events:
            return not self.pause_events[session_id].is_set()
        return False
    
    async def wait_if_paused(self, session_id: str):
        """Block execution if the agent is paused. Returns when resumed."""
        if session_id in self.pause_events:
            await self.pause_events[session_id].wait()


# Global singleton
manager = ConnectionManager()
