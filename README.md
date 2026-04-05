# NEXUS — Autonomous Research Agent

> **Google Cloud Track: Build With AI — The Agentic Frontier**
> Hackathon project · 4-person team · 48 hours

Give Nexus a research goal. Watch it reason, call tools, and synthesize findings in real-time.
Then let it quiz you, guide your next steps, and turn every gap into an opportunity.

---

## Quick Start

### Prerequisites
- **Node.js 18+** — [https://nodejs.org](https://nodejs.org)
- **Python 3.11+** — [https://python.org](https://python.org)
- **Google Cloud account** with credits (provided by hackathon)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/nexus.git
cd nexus
```

### 2. Start the Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # Edit with your API keys
uvicorn app.main:app --reload --port 8000
```

### 3. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** — you're running Nexus.

---

## Architecture

```
┌─────────────────────────┐         ┌──────────────────────────┐
│   FRONTEND (React)      │  WS/SSE │   BACKEND (FastAPI)      │
│                         │◄───────►│                          │
│  • Hero + Goal Input    │         │  • Agent Orchestrator    │
│  • Live Task Graph      │         │  • Gemini Function Call  │
│  • Agent Stream         │         │  • WebSocket Manager     │
│  • Research Advisor     │         │  • Tool Executor         │
│  • Comprehension Quiz   │         │                          │
│  • Auto Report          │         │  Tools:                  │
│  • Human-in-the-Loop    │         │  ├── Web Search (Google) │
│    (Pause/Redirect)     │         │  ├── Data Analyzer       │
│                         │         │  └── Chart Generator     │
└─────────────────────────┘         └──────────┬───────────────┘
                                               │
                                    ┌──────────▼───────────────┐
                                    │   GOOGLE CLOUD           │
                                    │  • Gemini 2.0 (Vertex)   │
                                    │  • Custom Search API     │
                                    │  • Cloud Run (deploy)    │
                                    └──────────────────────────┘
```

## Agent Loop
```
User Goal
  → Gemini PLANS subtasks (4-6 tasks)
    → For each task:
        → Gemini SELECTS tool (function calling)
        → Backend EXECUTES tool
        → Result streamed to frontend via WebSocket
        → Human can PAUSE / REDIRECT / APPROVE
  → Gemini SYNTHESIZES all findings (long-context)
  → Generates: QUIZ + ADVISOR + REPORT (in parallel)
  → User reviews, learns, and goes deeper
```

---

## Project Structure

```
nexus/
├── README.md                    ← You are here
├── CONTINUATION_GUIDE.md        ← Context for AI assistants
├── .gitignore
│
├── frontend/                    ← React + Vite
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   │   ├── App.jsx              ← Main UI (single-page scroll)
│   │   ├── main.jsx             ← React entry point
│   │   ├── hooks/
│   │   │   └── useNexusAgent.js ← WebSocket hook for backend
│   │   └── index.css            ← Global styles
│   └── public/
│
└── backend/                     ← Python FastAPI
    ├── requirements.txt
    ├── .env.example
    ├── Dockerfile
    └── app/
        ├── main.py              ← Routes + WebSocket endpoint
        ├── agent.py             ← Agent orchestrator (THE BRAIN)
        ├── websocket_manager.py ← Session + connection manager
        ├── models/
        │   ├── schemas.py       ← Pydantic data models
        │   └── prompts.py       ← Gemini prompt templates
        └── tools/
            ├── base.py          ← Tool interface
            ├── web_search.py    ← Google Search tool
            ├── data_analyzer.py ← Analysis tool
            └── chart_gen.py     ← Chart tool
```

---

## Team Roles (48h)

| Person | Role | Owns |
|--------|------|------|
| **P1** | Frontend Lead | `frontend/` — UI polish, animations, responsive |
| **P2** | Agent Engineer | `backend/app/agent.py` + `prompts.py` — Gemini loop, prompt tuning |
| **P3** | Tools & Data | `backend/app/tools/` — Build & test each tool, real API integration |
| **P4** | Integration + Demo | Wire frontend↔backend, Cloud Run deploy, pitch deck, demo script |

---

## Timeline

| Hours | Phase | Focus |
|-------|-------|-------|
| 0–6 | Setup | Clone repo, get API keys, run both servers, agree on data contracts |
| 6–20 | Core Build | P1: UI polish. P2: Agent loop with real Gemini. P3: Real tool APIs. P4: WebSocket wiring |
| 20–32 | Integration | Connect everything end-to-end, fix bugs, test 3 demo scenarios |
| 32–42 | Polish | Animations, error handling, edge cases, demo rehearsal |
| 42–48 | Demo Prep | Pitch script, backup recording, practice 5x |

---

## API Keys You Need

| Key | Where to get it | Used for |
|-----|-----------------|----------|
| `GOOGLE_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) | Gemini API |
| `GOOGLE_SEARCH_API_KEY` | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) | Custom Search |
| `GOOGLE_SEARCH_ENGINE_ID` | [Programmable Search](https://programmablesearchengine.google.com/) | Custom Search |

---

## Deploy to Cloud Run

```bash
cd backend
gcloud builds submit --tag gcr.io/YOUR_PROJECT/nexus-backend
gcloud run deploy nexus-backend \
  --image gcr.io/YOUR_PROJECT/nexus-backend \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_API_KEY=xxx,GOOGLE_SEARCH_API_KEY=xxx,GOOGLE_SEARCH_ENGINE_ID=xxx
```

---

## Track Requirements Checklist

- [x] **Reason** — Live reasoning graph, visible thought process
- [x] **Use tools** — Web search, data analysis, chart generation (autonomous)
- [x] **Autonomous** — Goal decomposition, self-directed execution
- [x] **Active collaborator** — Quiz, advisor, human-in-the-loop, gap→opportunity
- [x] **Long-context** — Cross-task synthesis, findings referenced across all stages
- [x] **Google Cloud** — Gemini via Vertex AI, Cloud Run deployment

---

Built with Gemini 2.0 · Vertex AI · Google Cloud Run
