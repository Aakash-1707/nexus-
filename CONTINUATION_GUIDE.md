# NEXUS — Continuation Guide
## Copy this to your next Claude/AI chat to continue exactly where we left off

---

## WHAT WE BUILT (completed)

### 1. Frontend (React JSX — `nexus-final.jsx`)
- Single-page scrolling experience modeled on ASU Luminosity Lab
- Sections: Hero, Workspace (task graph + agent stream), Process (4-step), 
  Research Advisor (follow-ups + gap analysis), Learn Mode (quiz), Report
- Interactive floating physics particles with mouse repulsion
- Bold typography: Bebas Neue + Instrument Sans + IBM Plex Mono
- Human-in-the-loop controls: Pause, Redirect, Approve
- Gamified quiz with streaks, difficulty scaling, insight cards
- Dark cinematic aesthetic, numbered sections (01 // WELCOME)

### 2. Backend (Python FastAPI — `nexus-backend/`)
- `app/main.py` — FastAPI app with all routes + WebSocket endpoint
- `app/agent.py` — Core agent orchestrator (Plan → Execute → Synthesize → Quiz/Advisor/Report)
- `app/websocket_manager.py` — Multi-session WebSocket manager with pause/resume
- `app/tools/web_search.py` — Google Custom Search API tool
- `app/tools/data_analyzer.py` — Data analysis tool
- `app/tools/chart_gen.py` — Chart generation tool
- `app/models/schemas.py` — All Pydantic models
- `app/models/prompts.py` — All Gemini prompt templates
- `Dockerfile` — Google Cloud Run deployment ready

### 3. Frontend-Backend Bridge
- `frontend-hook/useNexusAgent.js` — React hook for WebSocket connection

---

## WHAT'S NEXT (in priority order)

### Step 1: Wire Frontend to Backend
Replace all mock data in `nexus-final.jsx` with the `useNexusAgent` hook.
The hook provides: tasks, stream, quiz, advisor, report, status, launch, 
pause, resume, redirect.

Key integration points:
- Hero section input → `launch(goal)` 
- Task graph → `tasks` state from hook
- Agent stream → `stream` state from hook
- Quiz section → `quiz` state from hook
- Advisor section → `advisor` state from hook
- Report section → `report` state from hook
- Pause/Resume/Redirect buttons → `pause()`, `resume()`, `redirect(text)`

### Step 2: Test with Gemini API
- Get a Google Cloud project and enable Vertex AI
- Get a Gemini API key (or use service account)
- Set up Google Custom Search API for the web_search tool
- Run backend: `uvicorn app.main:app --reload`
- Run frontend: `npm run dev`
- Test with a real goal

### Step 3: Deploy to Google Cloud Run
```bash
# Build and push Docker image
gcloud builds submit --tag gcr.io/YOUR_PROJECT/nexus-backend
# Deploy
gcloud run deploy nexus-backend \
  --image gcr.io/YOUR_PROJECT/nexus-backend \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_API_KEY=xxx,GOOGLE_SEARCH_API_KEY=xxx
```

### Step 4: Polish Demo Scenarios
Prepare 3 demo scenarios and pre-test them:
1. "Research the competitive landscape of EV charging startups in India"
2. "Analyze the impact of AI regulation in the EU vs US in 2026"
3. "Research emerging battery technologies and their market potential"

### Step 5: Pitch Deck (5 slides)
1. The Problem — research takes hours of manual work
2. The Solution — Nexus: autonomous research agent
3. Live Demo — show the agent working
4. Tech Stack — Gemini + Vertex AI + Cloud Run
5. Impact — future of human-AI collaboration

---

## PROJECT CONTEXT FOR NEXT MODEL

### Hackathon Track
Google's Track: "Build With AI: The Agentic Frontier"
- Must use Google Cloud Platform (Vertex AI, Gemini)
- Build a functional agent or agentic workflow
- Prove AI can act as an active collaborator
- Use long-context reasoning

### Team
- 4 people, 48 hours
- Mixed skills (frontend, backend, AI, integration)

### Tech Stack
- Frontend: React + Vite + Tailwind (but current prototype is inline styles)
- Backend: Python + FastAPI + WebSockets
- AI: Gemini 2.0 via google-generativeai SDK
- Tools: Google Custom Search API, data analysis, chart gen
- Deploy: Google Cloud Run (Docker)

### Key Files
```
nexus-final.jsx          — Complete frontend (single file React component)
nexus-backend/
  app/main.py            — FastAPI routes + WebSocket
  app/agent.py           — Agent orchestrator (THE CORE)
  app/websocket_manager.py — WebSocket manager
  app/models/schemas.py  — Data models
  app/models/prompts.py  — Gemini prompts
  app/tools/*.py         — Agent tools
  frontend-hook/useNexusAgent.js — React hook for backend connection
  Dockerfile             — Cloud Run deployment
  requirements.txt       — Python dependencies
```
