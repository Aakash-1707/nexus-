# NEXUS — Teammate Setup Guide

## Get Running in 5 Minutes (No API Keys Needed)

The project runs in **mock mode** by default — you'll see the full agent loop with placeholder data. Real API keys are only needed during the hackathon.

---

## Prerequisites

Install these if you don't have them:

| Tool | Download | Check if installed |
|------|----------|--------------------|
| **Node.js 18+** | [nodejs.org](https://nodejs.org) (pick LTS) | `node --version` |
| **Python 3.11+** | [python.org](https://python.org) | `python --version` |
| **Git** | [git-scm.com](https://git-scm.com) | `git --version` |

---

## Step 1: Clone the Repo

```bash
git clone https://github.com/Sharan-Magesh/Nexus.git
cd Nexus
```

---

## Step 2: Start the Backend

### Windows
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install fastapi uvicorn[standard] websockets google-generativeai pydantic python-dotenv httpx pandas matplotlib aiohttp python-multipart
copy .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

### Mac / Linux
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install fastapi uvicorn[standard] websockets google-generativeai pydantic python-dotenv httpx pandas matplotlib aiohttp python-multipart
cp .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

### You should see:
```
[NEXUS] No GOOGLE_API_KEY found — running in MOCK MODE
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

### Verify it works:
Open **http://localhost:8000** in your browser. You should see:
```json
{"name":"Nexus API","version":"1.0.0","status":"running","active_sessions":0}
```

Open **http://localhost:8000/docs** for interactive API docs.

---

## Step 3: Start the Frontend (new terminal window)

```bash
cd frontend
npm install
npm run dev
```

### You should see:
```
VITE v5.x.x  ready in 500ms
➜  Local:   http://localhost:5173/
```

Open **http://localhost:5173** — you'll see Nexus running!

---

## Step 4: Test the Full Flow

1. Open http://localhost:5173
2. Type any research goal in the input (e.g., "Research EV charging in India")
3. Click LAUNCH AGENT
4. Watch the agent stream — tasks will light up, results stream in
5. Scroll down to see the quiz, advisor, and report sections populate

Everything works end-to-end in mock mode.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `python` not found | Try `python3` instead |
| `pip install` fails | Use `python -m pip install` instead |
| `uvicorn` not found | Use `python -m uvicorn` instead |
| Port 8000 in use | Use `--port 8001` and update `vite.config.js` proxy target |
| Frontend can't reach backend | Make sure backend is running first on port 8000 |
| `npm` not found | Install Node.js from nodejs.org |
| Module not found errors | Make sure venv is activated (you should see `(venv)` in terminal) |

---

## When You Get API Keys (Hackathon Day)

Edit `backend/.env` and fill in:

```
GOOGLE_API_KEY=your-gemini-key
GOOGLE_SEARCH_API_KEY=your-search-key
GOOGLE_SEARCH_ENGINE_ID=your-engine-id
```

Restart the backend — it will automatically switch from mock mode to real Gemini.

---

## Project Structure (Know Where to Work)

```
nexus/
├── frontend/                 ← React UI
│   └── src/
│       ├── App.jsx           ← Main UI (all sections)
│       └── hooks/
│           └── useNexusAgent.js  ← WebSocket connection to backend
│
├── backend/                  ← Python FastAPI
│   └── app/
│       ├── main.py           ← API routes + WebSocket endpoint
│       ├── agent.py          ← THE BRAIN — agent loop + mock mode
│       ├── websocket_manager.py ← Manages live connections
│       ├── models/
│       │   ├── schemas.py    ← Data models
│       │   └── prompts.py    ← Gemini prompt templates
│       └── tools/
│           ├── web_search.py ← Google Search tool
│           ├── data_analyzer.py ← Analysis tool
│           └── chart_gen.py  ← Chart tool
│
├── CONTINUATION_GUIDE.md     ← Context for AI assistants
└── README.md                 ← Full project docs
```

---

## Team Roles

| Person | Focus | Key Files |
|--------|-------|-----------|
| **Frontend** | UI polish, animations, responsive | `frontend/src/App.jsx` |
| **Agent Engineer** | Gemini integration, prompt tuning | `backend/app/agent.py`, `prompts.py` |
| **Tools & Data** | Real API integration, tool testing | `backend/app/tools/` |
| **Integration** | Wire frontend↔backend, deploy, demo | `useNexusAgent.js`, `Dockerfile` |
