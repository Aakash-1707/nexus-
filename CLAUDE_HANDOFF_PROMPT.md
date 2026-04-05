# NEXUS — AI Assistant Handoff Prompt
# ════════════════════════════════════════════════════════════════
# Copy EVERYTHING below this line and paste it as your first 
# message in a new Claude chat to continue this project.
# ════════════════════════════════════════════════════════════════

I'm building **NEXUS** — an autonomous research agent for a hackathon. I need your help continuing development. Here's the full context:

## Hackathon Track
**Google's Track: "Build With AI: The Agentic Frontier"**
- Must use Google Cloud Platform (Vertex AI, Gemini)
- Build a functional agent or agentic workflow
- Prove AI can act as an active collaborator
- Use long-context reasoning
- Team of 4, 48 hours

## What NEXUS Does
User gives a research goal → Agent autonomously:
1. **Plans** subtasks (4-6 tasks)
2. **Executes** each using tools (web search, data analysis, chart gen)
3. **Synthesizes** all findings using long-context reasoning
4. **Generates**: comprehension quiz, research advisor (follow-ups + gap analysis), and a polished report
5. Everything streams **live** to the frontend via WebSocket
6. User can **pause, redirect, or approve** the agent mid-run (human-in-the-loop)

## What's Already Built

### Frontend (`frontend/src/App.jsx`)
- Single-page scrolling React app (Luminosity Lab / ASU inspired)
- Sections: Hero, Workspace (task graph + agent stream), Process (4-step), Research Advisor (follow-ups + gap→opportunity), Learn Mode (quiz with streaks/scoring), Report
- Interactive floating physics particles with mouse repulsion
- Typography: Bebas Neue + Instrument Sans + IBM Plex Mono
- Numbered section headers (01 // WELCOME style)
- Human-in-the-loop controls: Pause, Redirect, Approve buttons
- Currently uses MOCK DATA hardcoded in the component

### Backend (`backend/app/`)
- `main.py` — FastAPI with routes: launch, stream (WebSocket), pause, resume, redirect, status
- `agent.py` — Full agent orchestrator with Plan→Execute→Synthesize→Quiz/Advisor/Report pipeline. Has MOCK MODE that runs without API keys.
- `websocket_manager.py` — Multi-session WebSocket manager with pause/resume events
- `models/schemas.py` — Pydantic models for tasks, quiz, advisor, report, WebSocket messages
- `models/prompts.py` — All Gemini prompt templates (planning, tool selection, synthesis, quiz gen, advisor gen, report gen)
- `tools/web_search.py` — Google Custom Search API (with mock fallback)
- `tools/data_analyzer.py` — Data analysis tool
- `tools/chart_gen.py` — Chart generation tool
- `Dockerfile` — Google Cloud Run ready

### Frontend↔Backend Bridge (`frontend/src/hooks/useNexusAgent.js`)
- React hook that connects to the backend WebSocket
- Provides: tasks, stream, quiz, advisor, report, status, launch(), pause(), resume(), redirect()
- **NOT YET WIRED** to the frontend App.jsx (App.jsx still uses hardcoded mock data)

## GitHub Repo
https://github.com/Sharan-Magesh/Nexus.git

## Tech Stack
- Frontend: React + Vite (inline styles, no Tailwind yet)
- Backend: Python FastAPI + WebSockets
- AI: Gemini 2.0 via `google-generativeai` SDK with function calling
- Tools: Google Custom Search API, data analysis, chart gen
- Deploy target: Google Cloud Run

## What Needs To Be Done Next (in priority order)

### 1. Wire Frontend to Backend (HIGHEST PRIORITY)
Replace all hardcoded mock data in `App.jsx` with the `useNexusAgent` hook.
- Import and use `useNexusAgent()` in the main component
- Hero input → `launch(goal)`
- Task graph → `tasks` from hook
- Agent stream → `stream` from hook  
- Quiz → `quiz` from hook (currently hardcoded `QUIZ` array)
- Advisor → `advisor` from hook
- Report → `report` from hook
- Pause/Resume/Redirect buttons → `pause()`, `resume()`, `redirect(text)`
- Stats bar → derive from `tasks` (completed count, etc.)
- Show loading/empty states when data hasn't arrived yet

### 2. Test End-to-End with Real Gemini API
- Get GOOGLE_API_KEY from aistudio.google.com/apikey
- Set up Google Custom Search for web_search tool
- Test the full agent loop with real responses
- Tune prompts in `prompts.py` for better output quality

### 3. Deploy to Google Cloud Run
- Build Docker image
- Deploy to Cloud Run
- Update frontend API_BASE to point to deployed URL

### 4. Polish for Demo
- Prepare 3 demo scenarios and pre-test them
- Add error handling and loading states
- Ensure smooth animations during real WebSocket streaming
- Build pitch deck (5 slides)

## Important Notes
- The frontend currently works standalone with hardcoded data — scrolling, quiz, physics particles all work
- The backend runs in mock mode without API keys — simulates the full agent loop
- The `useNexusAgent.js` hook is complete but not integrated into App.jsx yet
- When wiring, the quiz/advisor/report data shapes from the backend match what the frontend expects

Please start with whatever step I ask for. If I say "wire the frontend", focus on integrating useNexusAgent into App.jsx. If I say "test with real API", help me set up the Gemini keys and test. Ask me what I want to work on first.
