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

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const WS_BASE = API_BASE.replace('http', 'ws');

export function useNexusAgent() {
  const [tasks, setTasks] = useState([]);
  const [stream, setStream] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [advisor, setAdvisor] = useState(null);
  const [report, setReport] = useState(null);
  const [status, setStatus] = useState('idle'); // idle, running, paused, complete, error
  const [sessionId, setSessionId] = useState(null);
  
  const wsRef = useRef(null);

  // ─── Connect WebSocket ──────────────────────────────────────
  const connectWS = useCallback((sid) => {
    const ws = new WebSocket(`${WS_BASE}/api/agent/stream/${sid}`);
    
    ws.onopen = () => {
      console.log('[Nexus] WebSocket connected');
    };
    
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      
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
    // Reset state
    setTasks([]);
    setStream([]);
    setQuiz(null);
    setAdvisor(null);
    setReport(null);
    setStatus('running');
    
    try {
      const res = await fetch(`${API_BASE}/api/agent/launch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal }),
      });
      
      const data = await res.json();
      setSessionId(data.session_id);
      
      // Connect WebSocket
      connectWS(data.session_id);
      
      return data.session_id;
    } catch (err) {
      console.error('[Nexus] Launch failed:', err);
      setStatus('error');
      throw err;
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
    
    // Actions
    launch,
    pause,
    resume,
    redirect,
  };
}
