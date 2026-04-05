# Nexus Backend

FastAPI + Gemini agent orchestrator with WebSocket streaming.

## Setup

```bash
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API keys
uvicorn app.main:app --reload --port 8000
```

## API Docs

Once running, visit **http://localhost:8000/docs** for interactive Swagger docs.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/agent/launch` | Start agent with a goal |
| WS | `/api/agent/stream/{session_id}` | Live updates |
| POST | `/api/agent/pause/{session_id}` | Pause agent |
| POST | `/api/agent/resume/{session_id}` | Resume agent |
| POST | `/api/agent/redirect/{session_id}` | Redirect agent |
| GET | `/api/agent/status/{session_id}` | Get agent state |
