/**
 * NEXUS — React WebSocket Hook
 * ==============================
 * Drop this into your React frontend project.
 * It handles connecting to the backend, receiving stream events,
 * and sending control commands (pause/resume/redirect).
 * 
 * Usage:
 *   const { tasks, stream, quiz, advisor, report, status, launch, pause, resume, redirect } = useNexusAgent();
 *   
 *   // Launch the agent
 *   await launch("Research EV charging in India");
 *   
 *   // tasks, stream, quiz, advisor, report will auto-update via WebSocket
 */

import { useState, useRef, useCallback, useEffect } from 'react';

/** Empty string = same origin (Vite dev server proxies /api → backend). Set VITE_API_URL for direct API host. */
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

function apiPath(path) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${p}` : p;
}

function streamWsUrl(sessionId) {
  if (API_BASE) {
    const wsOrigin = API_BASE.replace(/^http/, 'ws');
    return `${wsOrigin}/api/agent/stream/${sessionId}`;
  }
  const proto = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = typeof window !== 'undefined' ? window.location.host : 'localhost:5173';
  return `${proto}//${host}/api/agent/stream/${sessionId}`;
}

export function useNexusAgent() {
  const [tasks, setTasks] = useState([]);
  const [stream, setStream] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [advisor, setAdvisor] = useState(null);
  const [report, setReport] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, running, paused, complete, error
  const [sessionId, setSessionId] = useState(null);
  const [launchError, setLaunchError] = useState(null);
  const [launching, setLaunching] = useState(false);

  const wsRef = useRef(null);

  // ─── Connect WebSocket ──────────────────────────────────────
  const connectWS = useCallback((sid) => {
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        /* ignore */
      }
      wsRef.current = null;
    }

    const ws = new WebSocket(streamWsUrl(sid));
    
    ws.onopen = () => {
      console.log('[Nexus] WebSocket connected');
    };
    
    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        console.warn('[Nexus] Invalid WebSocket message');
        return;
      }
      
      // Skip heartbeats
      if (msg.type === 'heartbeat') return;
      
      // Handle different message types
      switch (msg.type) {
        case 'plan':
          // Full task plan received
          if (msg.data?.tasks) {
            setTasks(msg.data.tasks);
          }
          break;
        
        case 'think':
        case 'act':
        case 'data':
        case 'error':
          // Add to stream log
          setStream(prev => [...prev, {
            type: msg.type,
            text: msg.text,
            taskId: msg.task_id,
            timestamp: msg.timestamp,
          }]);
          
          // Update task status if provided
          if (msg.task_id && msg.task_status) {
            setTasks(prev => prev.map(t => 
              t.id === msg.task_id 
                ? { ...t, status: msg.task_status, result: msg.text }
                : t
            ));
          }
          break;
        
        case 'quiz':
          setQuiz(msg.data);
          break;
        
        case 'advisor':
          setAdvisor(msg.data);
          break;
        
        case 'report':
          setReport(msg.data);
          break;
        
        case 'paused':
          setStatus('paused');
          setStream(prev => [...prev, { type: 'paused', text: msg.text, timestamp: msg.timestamp }]);
          break;
        
        case 'complete':
          setStatus('complete');
          setStream(prev => [...prev, { type: 'complete', text: msg.text, timestamp: msg.timestamp }]);
          break;
      }
    };
    
    ws.onerror = (err) => {
      console.error('[Nexus] WebSocket error:', err);
      setStatus('error');
    };
    
    ws.onclose = () => {
      console.log('[Nexus] WebSocket closed');
    };
    
    wsRef.current = ws;
  }, []);

  // ─── Launch Agent ───────────────────────────────────────────
  const launch = useCallback(async (goal) => {
    const trimmed = typeof goal === 'string' ? goal.trim() : '';
    setLaunchError(null);

    if (trimmed.length < 5) {
      setLaunchError('Enter a research goal (at least 5 characters).');
      setStatus('idle');
      return;
    }

    // Reset state
    setTasks([]);
    setStream([]);
    setQuiz(null);
    setAdvisor(null);
    setReport(null);
    setStatus('running');
    setLaunching(true);

    try {
      const res = await fetch(apiPath('/api/agent/launch'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: trimmed }),
      });

      let data;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        const detail = data?.detail;
        const msg =
          typeof detail === 'string'
            ? detail
            : Array.isArray(detail)
              ? detail.map((d) => d.msg || d).join(' ')
              : data?.message || `Launch failed (${res.status}). Is the API running on port 8000?`;
        setLaunchError(msg);
        setStatus('error');
        return;
      }

      if (!data?.session_id) {
        setLaunchError('Invalid response from server (no session_id).');
        setStatus('error');
        return;
      }

      setSessionId(data.session_id);
      connectWS(data.session_id);
      return data.session_id;
    } catch (err) {
      console.error('[Nexus] Launch failed:', err);
      setLaunchError(
        err?.message?.includes('Failed to fetch')
          ? 'Cannot reach the API. Start the backend (e.g. uvicorn on port 8000) and keep npm run dev running.'
          : err?.message || 'Launch failed.'
      );
      setStatus('error');
    } finally {
      setLaunching(false);
    }
  }, [connectWS]);

  // ─── Control Commands ───────────────────────────────────────
  const pause = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'pause' }));
      setStatus('paused');
    }
  }, []);
  
  const resume = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'resume' }));
      setStatus('running');
    }
  }, []);
  
  const redirect = useCallback((instruction) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'redirect', instruction }));
    }
  }, []);

  // ─── Cleanup ────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    // State
    tasks,
    stream,
    quiz,
    advisor,
    report,
    status,
    sessionId,
    launchError,
    launching,

    // Actions
    launch,
    pause,
    resume,
    redirect,
  };
}
