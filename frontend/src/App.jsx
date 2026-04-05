import { useState, useEffect, useRef, useMemo } from "react";
import { useNexusAgent } from "./hooks/useNexusAgent";
/* ══════════════════════════════════════════════════════════════════════
   NEXUS — FINAL EDITION
   Single-page scrolling experience · Luminosity Lab structure
   ══════════════════════════════════════════════════════════════════════ */

const C = {
  bg: "#0a0a0a", bg2: "#111111", bg3: "#181818",
  accent: "#00e5ff", accent2: "#7b61ff", green: "#00e676",
  amber: "#ffab00", red: "#ff5252",
  text: "#ffffff", sub: "rgba(255,255,255,0.55)", dim: "rgba(255,255,255,0.25)",
  border: "rgba(255,255,255,0.08)", glass: "rgba(255,255,255,0.03)",
};

const TOOL_LABELS = {
  web_search: "Web Search",
  analyze_data: "Data Analyzer",
  generate_chart: "Chart Gen",
};

// ═══════════════ PHYSICS CANVAS ═════════════════════════════════════
function Particles() {
  const ref = useRef(null);
  const mouse = useRef({ x: -999, y: -999 });
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d");
    let W, H, raf;
    const resize = () => { W = c.width = window.innerWidth; H = c.height = window.innerHeight; };
    resize(); window.addEventListener("resize", resize);
    const N = 60;
    const pts = Array.from({ length: N }, () => ({
      x: Math.random() * (W || 1200), y: Math.random() * (H || 800),
      vx: (Math.random() - 0.5) * 0.2, vy: (Math.random() - 0.5) * 0.2,
      r: Math.random() * 1.5 + 0.4, a: Math.random() * 0.2 + 0.03,
      col: [C.accent, C.accent2, C.green][~~(Math.random() * 3)],
    }));
    const mv = e => { mouse.current = { x: e.clientX, y: e.clientY + window.scrollY }; };
    window.addEventListener("mousemove", mv);
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const scrollY = window.scrollY;
      const mx = mouse.current.x, my = mouse.current.y - scrollY;
      for (const p of pts) {
        const dx = p.x - mx, dy = p.y - my, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 180 && d > 0) { const f = (180 - d) / 180; p.vx += (dx / d) * f * 0.3; p.vy += (dy / d) * f * 0.3; }
        p.vx *= 0.96; p.vy *= 0.96;
        p.vx += (Math.random() - 0.5) * 0.012; p.vy += (Math.random() - 0.5) * 0.012;
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; if (p.y > H + 10) p.y = -10;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.col; ctx.globalAlpha = p.a; ctx.fill();
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, p.col); g.addColorStop(1, "transparent");
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
        ctx.fillStyle = g; ctx.globalAlpha = p.a * 0.15; ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], dd = Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
        if (dd < 100) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = C.accent; ctx.globalAlpha = (1 - dd / 100) * 0.04; ctx.lineWidth = 0.4; ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); window.removeEventListener("mousemove", mv); };
  }, []);
  return <canvas ref={ref} style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }} />;
}

// ═══════════════ REUSABLE ═══════════════════════════════════════════
function Num({ to, sfx = "" }) {
  const [v, setV] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);
  useEffect(() => {
    if (typeof to !== "number") return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        let c = 0; const s = Math.max(1, Math.ceil(to / 40));
        const t = setInterval(() => { c += s; if (c >= to) { setV(to); clearInterval(t); } else setV(c); }, 28);
      }
    }, { threshold: 0.5 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [to]);
  return <span ref={ref}>{typeof to === "number" ? v : to}{sfx}</span>;
}

function SecHead({ num, tag, title, sub: subtitle, align = "left" }) {
  return (
    <div style={{ textAlign: align, marginBottom: 48 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, justifyContent: align === "center" ? "center" : "flex-start" }}>
        <span style={{ fontFamily: "var(--mono)", fontSize: 14, color: C.accent, fontWeight: 400, letterSpacing: 2 }}>{num}</span>
        <span style={{ color: C.dim, fontSize: 14 }}>//</span>
        <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: C.dim, letterSpacing: 5, textTransform: "uppercase" }}>{tag}</span>
      </div>
      <h2 style={{ fontFamily: "var(--head)", fontSize: align === "center" ? 52 : 42, fontWeight: 700, color: C.text, lineHeight: 1.1, letterSpacing: -1, marginBottom: subtitle ? 16 : 0 }}>{title}</h2>
      {subtitle && <p style={{ fontFamily: "var(--body)", fontSize: 16, color: C.sub, lineHeight: 1.8, maxWidth: 600, margin: align === "center" ? "0 auto" : 0 }}>{subtitle}</p>}
    </div>
  );
}

function Pulse({ c = C.accent, s = 8 }) {
  return (
    <span style={{ position: "relative", display: "inline-block", width: s, height: s }}>
      <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: c, animation: "nx-pulse 1.5s ease-out infinite" }} />
      <span style={{ position: "absolute", inset: 0, borderRadius: "50%", background: c }} />
    </span>
  );
}

// ═══════════════ REPORT BAR CHART ═══════════════════════════════════
function ReportBarChart({ data }) {
  const [hovered, setHovered] = useState(null);

  const chartData = data || {
    title: "Funding Distribution",
    labels: ["Tata Power", "Ather", "ChargeZone", "Statiq", "Others"],
    values: [1800, 780, 520, 410, 690],
    display_values: ["$1.8B", "$780M", "$520M", "$410M", "$690M"],
  };

  const max = Math.max(...chartData.values);
  const W = 560;
  const H = 180;
  const PAD_L = 16;
  const BAR_GAP = 20;
  const n = chartData.labels.length;
  const barW = (W - PAD_L - BAR_GAP * (n - 1)) / n;
  const BAR_COLORS = [C.accent, C.accent2, C.green, C.amber, "#ff6e9c"];

  return (
    <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "28px 28px 20px", backdropFilter: "blur(12px)", marginTop: 12 }}>
      <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: C.dim, letterSpacing: 4, marginBottom: 24 }}>
        {chartData.title.toUpperCase()}
      </div>
      <svg viewBox={`0 0 ${W} ${H + 40}`} style={{ width: "100%", overflow: "visible" }}>
        <defs>
          {BAR_COLORS.map((col, i) => (
            <linearGradient key={i} id={`ng${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={col} stopOpacity="0.55" />
              <stop offset="100%" stopColor={col} stopOpacity="0.05" />
            </linearGradient>
          ))}
        </defs>
        {[0.25, 0.5, 0.75, 1].map((frac) => (
          <line key={frac}
            x1={PAD_L} y1={H - frac * H * 0.9}
            x2={W} y2={H - frac * H * 0.9}
            stroke={C.border} strokeWidth="0.6" strokeDasharray="4 4"
          />
        ))}
        {chartData.labels.map((label, i) => {
          const barH = (chartData.values[i] / max) * H * 0.9;
          const x = PAD_L + i * (barW + BAR_GAP);
          const y = H - barH;
          const col = BAR_COLORS[i % BAR_COLORS.length];
          const isHov = hovered === i;
          return (
            <g key={i} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} style={{ cursor: "pointer" }}>
              {isHov && <rect x={x - 3} y={y - 6} width={barW + 6} height={barH + 6} rx="10" fill={col} opacity="0.07" />}
              <rect x={x} y={y} width={barW} height={barH} rx="6"
                fill={`url(#ng${i})`} stroke={col} strokeWidth={isHov ? "1" : "0.4"}
                opacity={isHov ? 1 : 0.8} style={{ transition: "opacity 0.2s" }}
              />
              <text x={x + barW / 2} y={y - 10} textAnchor="middle"
                fill={col} fontFamily="var(--mono)" fontSize="10" fontWeight="600"
                opacity={isHov ? 1 : 0.65}>
                {chartData.display_values?.[i] ?? chartData.values[i]}
              </text>
              <text x={x + barW / 2} y={H + 18} textAnchor="middle"
                fill={isHov ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.35)"}
                fontFamily="var(--mono)" fontSize="9" letterSpacing="0.5"
                style={{ transition: "fill 0.2s" }}>
                {label}
              </text>
            </g>
          );
        })}
        <line x1={PAD_L} y1={H} x2={W} y2={H} stroke={C.border} strokeWidth="1" />
      </svg>
      {hovered !== null && (
        <div style={{ marginTop: 8, padding: "8px 14px", background: `${BAR_COLORS[hovered % BAR_COLORS.length]}08`, border: `1px solid ${BAR_COLORS[hovered % BAR_COLORS.length]}20`, borderRadius: 8, display: "inline-flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: BAR_COLORS[hovered % BAR_COLORS.length], fontWeight: 600 }}>
            {chartData.display_values?.[hovered] ?? chartData.values[hovered]}
          </span>
          <span style={{ fontFamily: "var(--body)", fontSize: 12, color: "rgba(255,255,255,0.6)" }}>
            {chartData.labels[hovered]}
          </span>
        </div>
      )}
    </div>
  );
}

// ═══════════════ DONUT CHART ═════════════════════════════════════════
function DonutChart({ title = "Technology Mix", segments }) {
  const [hovered, setHovered] = useState(null);

  const data = segments || [
    { label: "DC Fast Charging", value: 60, color: C.accent },
    { label: "AC Slow Charging", value: 25, color: C.accent2 },
    { label: "Battery Swapping", value: 15, color: C.green },
  ];

  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 72;
  const cx = 96;
  const cy = 96;
  let cursor = -Math.PI / 2;

  const arcs = data.map((seg) => {
    const angle = (seg.value / total) * 2 * Math.PI;
    const x1 = cx + R * Math.cos(cursor);
    const y1 = cy + R * Math.sin(cursor);
    cursor += angle;
    const x2 = cx + R * Math.cos(cursor);
    const y2 = cy + R * Math.sin(cursor);
    const large = angle > Math.PI ? 1 : 0;
    const innerR = R * 0.55;
    const ix1 = cx + innerR * Math.cos(cursor);
    const iy1 = cy + innerR * Math.sin(cursor);
    const ix2 = cx + innerR * Math.cos(cursor - angle);
    const iy2 = cy + innerR * Math.sin(cursor - angle);
    const path = [`M ${x1} ${y1}`, `A ${R} ${R} 0 ${large} 1 ${x2} ${y2}`, `L ${ix1} ${iy1}`, `A ${innerR} ${innerR} 0 ${large} 0 ${ix2} ${iy2}`, "Z"].join(" ");
    return { ...seg, path };
  });

  return (
    <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: "24px", backdropFilter: "blur(12px)", display: "flex", alignItems: "center", gap: 28, marginTop: 12 }}>
      <div style={{ flexShrink: 0 }}>
        <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: C.dim, letterSpacing: 4, marginBottom: 12 }}>
          {title.toUpperCase()}
        </div>
        <svg viewBox="0 0 192 192" style={{ width: 160, display: "block" }}>
          {arcs.map((arc, i) => (
            <path key={i} d={arc.path}
              fill={arc.color}
              opacity={hovered === null ? 0.7 : hovered === i ? 1 : 0.25}
              stroke={C.bg} strokeWidth="2"
              style={{ cursor: "pointer", transition: "opacity 0.2s" }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
          <text x={cx} y={cy - 6} textAnchor="middle"
            fill={hovered !== null ? data[hovered].color : "rgba(255,255,255,0.9)"}
            fontFamily="var(--head)" fontSize="22" fontWeight="700"
            style={{ transition: "fill 0.2s" }}>
            {hovered !== null ? `${data[hovered].value}%` : `${total}%`}
          </text>
          <text x={cx} y={cy + 14} textAnchor="middle"
            fill="rgba(255,255,255,0.35)" fontFamily="var(--mono)" fontSize="8" letterSpacing="1">
            {hovered !== null ? data[hovered].label.toUpperCase().split(" ")[0] : "OF MIX"}
          </text>
        </svg>
      </div>
      <div style={{ flex: 1 }}>
        {data.map((seg, i) => (
          <div key={i}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < data.length - 1 ? `1px solid ${C.border}` : "none", cursor: "pointer", opacity: hovered === null || hovered === i ? 1 : 0.35, transition: "opacity 0.2s" }}>
            <div style={{ width: 10, height: 10, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
            <span style={{ flex: 1, fontFamily: "var(--body)", fontSize: 13, color: "rgba(255,255,255,0.75)" }}>{seg.label}</span>
            <span style={{ fontFamily: "var(--mono)", fontSize: 14, color: seg.color, fontWeight: 600 }}>{seg.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════ DATA POINTS STRIP ══════════════════════════════════
function DataPointsStrip({ points }) {
  const data = points || [
    { label: "Total Sector Funding", value: "$4.2B", context: "Across all Series A–D rounds" },
    { label: "Market Leader Share", value: "43%", context: "Tata Power dominance" },
    { label: "Battery Swap YoY", value: "340%", context: "Urban two-wheeler segment" },
    { label: "Rural Penetration", value: "<5%", context: "Despite 40% projected EV growth" },
  ];

  const ACCENTS = [C.accent, C.accent2, C.green, C.amber];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 28 }}>
      {data.map((pt, i) => {
        const accent = ACCENTS[i % ACCENTS.length];
        return (
          <div key={i} style={{ background: `${accent}05`, border: `1px solid ${accent}15`, borderLeft: `2px solid ${accent}`, borderRadius: "0 12px 12px 0", padding: "18px 20px", backdropFilter: "blur(12px)" }}>
            <div style={{ fontFamily: "var(--head)", fontSize: 34, color: accent, lineHeight: 1, marginBottom: 8, letterSpacing: -1 }}>{pt.value}</div>
            <div style={{ fontFamily: "var(--body)", fontSize: 13, color: "rgba(255,255,255,0.85)", fontWeight: 600, marginBottom: 4 }}>{pt.label}</div>
            <div style={{ fontFamily: "var(--body)", fontSize: 11, color: "rgba(255,255,255,0.4)", lineHeight: 1.5 }}>{pt.context}</div>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════ DATA ═══════════════════════════════════════════════
const QUIZ = [
  { q: "Which company leads total funding in India's EV charging sector?", opts: ["Ather Energy", "Tata Power", "ChargeZone", "Exponent"], ans: 1, why: "Tata Power leads at $1.8B — 43% of the total $4.2B." },
  { q: "What is the YoY growth rate for battery swapping?", opts: ["120%", "210%", "340%", "480%"], ans: 2, why: "Battery swapping shows 340% YoY growth in urban two-wheeler segments." },
  { q: "Which gap is the largest untapped opportunity?", opts: ["Urban fast-charging", "Rural infrastructure", "Fleet management", "Cross-border"], ans: 1, why: "Rural infrastructure has <5% penetration despite 40% of projected growth." },
];

// ═══════════════ MAIN APP ══════════════════════════════════════════
export default function Nexus() {
  const [qi, setQi] = useState(0);
  const [qSel, setQSel] = useState(null);
  const [qScore, setQScore] = useState(0);
  const [qStreak, setQStreak] = useState(0);
  const [qDone, setQDone] = useState(false);
  const [expAdv, setExpAdv] = useState(null);
  const [goal, setGoal] = useState("");
  const {
    tasks,
    stream,
    status,
    launch,
    launchError,
    launching,
    pause,
    resume,
    redirect,
  } = useNexusAgent();

  const isPaused = status === "paused";

  const graphTasks = useMemo(() => {
    if (!tasks.length) return [];
    return tasks.map((t) => ({
      id: t.id,
      label: t.label,
      st:
        t.status === "done"
          ? "done"
          : t.status === "active"
            ? "active"
            : t.status === "failed"
              ? "failed"
              : "pending",
      tool: TOOL_LABELS[t.tool] || t.tool || "Tool",
      time: t.duration || "—",
      out: t.result || "",
    }));
  }, [tasks]);

  const streamItems = useMemo(() => {
    if (stream.length > 0) return stream;
    if (status === "running")
      return [{ type: "think", text: "Starting… waiting for the first update from the agent." }];
    return [{ type: "think", text: "Live stream appears here after you launch a research goal above." }];
  }, [stream, status]);

  const navPulse =
    status === "paused"
      ? { col: C.amber, label: "PAUSED" }
      : status === "error"
        ? { col: C.red, label: "ERROR" }
        : status === "complete"
          ? { col: C.green, label: "DONE" }
          : status === "running"
            ? { col: C.green, label: "LIVE" }
            : { col: C.dim, label: "READY" };

  const pickQ = (idx) => {
    if (qSel !== null) return;
    setQSel(idx);
    const ok = idx === QUIZ[qi].ans;
    if (ok) { setQScore(s => s + 1); setQStreak(s => s + 1); } else setQStreak(0);
    setTimeout(() => {
      if (qi < QUIZ.length - 1) { setQi(c => c + 1); setQSel(null); }
      else setQDone(true);
    }, 2000);
  };

  const section = { width: "100%", maxWidth: 1200, margin: "0 auto", padding: "100px 48px" };
  const divider = { width: "100%", height: 1, background: C.border };

  return (
    <div style={{ background: C.bg, color: C.text, fontFamily: "var(--body)", minHeight: "100vh", position: "relative" }}>
      <Particles />

      {/* ═══ NAV ═══════════════════════════════════════════════════ */}
      <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 100, padding: "16px 48px", display: "flex", justifyContent: "space-between", alignItems: "center", backdropFilter: "blur(24px)", background: "rgba(10,10,10,0.75)", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: `linear-gradient(135deg, ${C.accent}, ${C.accent2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700, color: "#000", fontFamily: "var(--head)" }}>N</div>
          <span style={{ fontFamily: "var(--head)", fontSize: 18, fontWeight: 700, letterSpacing: 4, color: C.text }}>NEXUS</span>
        </div>
        <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
          {["Workspace", "Process", "Advisor", "Learn", "Report"].map(s => (
            <a key={s} href={`#${s.toLowerCase()}`} style={{ fontFamily: "var(--mono)", fontSize: 11, color: C.sub, letterSpacing: 2, textDecoration: "none", textTransform: "uppercase", transition: "color 0.3s" }}
              onMouseOver={e => e.target.style.color = C.accent} onMouseOut={e => e.target.style.color = C.sub}>{s}</a>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Pulse c={navPulse.col} s={6} />
          <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: navPulse.col, letterSpacing: 2 }}>{navPulse.label}</span>
        </div>
      </nav>

      {/* ═══ 01 // HERO ═══════════════════════════════════════════ */}
      <section style={{ ...section, paddingTop: 160, paddingBottom: 80, textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, justifyContent: "center", marginBottom: 32 }}>
          <span style={{ fontFamily: "var(--mono)", fontSize: 14, color: C.accent, letterSpacing: 2 }}>01</span>
          <span style={{ color: C.dim, fontSize: 14 }}>//</span>
          <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: C.dim, letterSpacing: 5 }}>WELCOME</span>
        </div>
        <h1 style={{ fontFamily: "var(--head)", fontSize: 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, marginBottom: 24, maxWidth: 900, margin: "0 auto 24px" }}>
          Autonomous research,{" "}
          <span style={{ background: `linear-gradient(135deg, ${C.accent}, ${C.accent2})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>delivered live.</span>
        </h1>
        <p style={{ fontFamily: "var(--body)", fontSize: 18, color: C.sub, lineHeight: 1.8, maxWidth: 640, margin: "0 auto 48px" }}>
          Give Nexus a research goal. Watch it reason, call tools, and synthesize findings in real-time. Then let it quiz you, guide your next steps, and turn every gap into an opportunity.
        </p>

        {/* Input */}
        <div style={{ maxWidth: 700, margin: "0 auto 64px" }}>
          <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, display: "flex", alignItems: "center", padding: "6px 6px 6px 24px", backdropFilter: "blur(20px)" }}>
            <span style={{ color: C.accent, fontSize: 16, marginRight: 14, opacity: 0.4, fontFamily: "var(--mono)" }}>▸</span>
            <input
              placeholder="Enter a research goal..."
              value={goal}
              onChange={e => setGoal(e.target.value)}
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#fff", fontSize: 15, fontFamily: "var(--body)", padding: "14px 0" }}
            />
            <button
              type="button"
              disabled={launching}
              onClick={async () => {
                const sid = await launch(goal);
                if (sid) {
                  requestAnimationFrame(() => {
                    document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  });
                }
              }}
              style={{
                background: launching ? C.border : `linear-gradient(135deg, ${C.accent}, ${C.accent2})`,
                border: "none",
                borderRadius: 12,
                padding: "14px 32px",
                color: launching ? C.sub : "#000",
                fontSize: 12,
                fontWeight: 700,
                cursor: launching ? "wait" : "pointer",
                fontFamily: "var(--head)",
                letterSpacing: 3,
                opacity: launching ? 0.85 : 1,
              }}
            >
              {launching ? "STARTING…" : "LAUNCH AGENT"}
            </button>
          </div>
          {launchError && (
            <p style={{ marginTop: 14, color: C.red, fontSize: 14, fontFamily: "var(--body)", lineHeight: 1.5 }}>{launchError}</p>
          )}
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 32, maxWidth: 800, margin: "0 auto" }}>
          {[
            { v: 6, l: "AUTONOMOUS TASKS" },
            { v: 5, l: "TOOLS INTEGRATED" },
            { v: 18, l: "SOURCES ANALYZED" },
            { v: 4, l: "QUIZ QUESTIONS" },
          ].map((s, i) => (
            <div key={i} style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "var(--head)", fontSize: 48, fontWeight: 700, color: C.text, lineHeight: 1 }}>
                <Num to={s.v} sfx="+" />
              </div>
              <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: C.dim, letterSpacing: 3, marginTop: 8 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      <div style={divider} />

      {/* ═══ 02 // WORKSPACE ═══════════════════════════════════════ */}
      <section id="workspace" style={section}>
        <SecHead num="02" tag="WORKSPACE" title="Watch the Agent Think." sub="The live task graph shows every step of the agent's reasoning. Pause, redirect, or approve decisions at any point — you're always in control." />

        <div style={{ display: "grid", gridTemplateColumns: "400px 1fr", gap: 24 }}>
          {/* Task Graph */}
          <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, padding: 28, backdropFilter: "blur(16px)" }}>
            <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: C.dim, letterSpacing: 4, marginBottom: 20 }}>TASK GRAPH</div>
            {graphTasks.length === 0 ? (
              <div style={{ padding: "20px 0", fontSize: 13, color: C.sub, lineHeight: 1.7, fontFamily: "var(--body)" }}>
                No run yet. Enter a goal in the hero and click <strong style={{ color: C.accent }}>Launch</strong> — the live task plan will appear here.
              </div>
            ) : (
              graphTasks.map((tk, i) => {
                const col =
                  tk.st === "done" ? C.green : tk.st === "active" ? C.accent : tk.st === "failed" ? C.red : C.dim;
                return (
                  <div key={tk.id} style={{ display: "flex", gap: 14, opacity: tk.st === "pending" ? 0.45 : 1 }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 32 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 10, border: `1.5px solid ${col}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: col, background: tk.st === "done" ? `${col}10` : "transparent", boxShadow: tk.st === "active" ? `0 0 16px ${C.accent}18` : "none" }}>
                        {tk.st === "active" ? <Pulse c={C.accent} s={6} /> : tk.st === "done" ? "✓" : tk.st === "failed" ? "!" : tk.id}
                      </div>
                      {i < graphTasks.length - 1 && <div style={{ width: 1.5, minHeight: 28, background: tk.st === "done" ? `${col}50` : C.border }} />}
                    </div>
                    <div style={{ flex: 1, paddingBottom: i < graphTasks.length - 1 ? 8 : 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: tk.st === "pending" ? C.dim : C.text, fontFamily: "var(--body)", marginBottom: 3 }}>{tk.label}</div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <span style={{ fontSize: 8, padding: "2px 8px", borderRadius: 4, background: `${C.accent2}10`, color: C.accent2, fontFamily: "var(--mono)", letterSpacing: 1.5, textTransform: "uppercase" }}>{tk.tool}</span>
                        {tk.time !== "—" && <span style={{ fontSize: 9, color: C.dim, fontFamily: "var(--mono)" }}>{tk.time}</span>}
                      </div>
                      {tk.out && tk.st !== "pending" && <div style={{ fontSize: 11, color: C.sub, marginTop: 5, lineHeight: 1.6 }}>{tk.out}</div>}
                    </div>
                  </div>
                );
              })
            )}
            {/* Controls */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: 8, color: C.dim, letterSpacing: 4, marginBottom: 10 }}>HUMAN-IN-THE-LOOP</div>
              <div style={{ display: "flex", gap: 8 }}>
                {[
                  {
                    label: isPaused ? "▶ RESUME" : "❚❚ PAUSE",
                    col: isPaused ? C.amber : C.red,
                    fn: () => (isPaused ? resume() : pause()),
                  },
                  {
                    label: "↻ REDIRECT",
                    col: C.accent,
                    fn: () => {
                      const t = typeof window !== "undefined" && window.prompt("New direction for the agent (min 5 characters):");
                      if (t && t.trim().length >= 5) redirect(t.trim());
                    },
                  },
                  { label: "✓ APPROVE", col: C.green, fn: () => {} },
                ].map((b, i) => (
                  <button key={i} onClick={b.fn} style={{ flex: 1, padding: "9px 0", borderRadius: 8, background: `${b.col}08`, border: `1px solid ${b.col}20`, color: b.col, fontSize: 9, fontWeight: 700, cursor: "pointer", fontFamily: "var(--head)", letterSpacing: 2 }}>{b.label}</button>
                ))}
              </div>
            </div>
          </div>

          {/* Stream */}
          <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, padding: 28, backdropFilter: "blur(16px)" }}>
            <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: C.dim, letterSpacing: 4, marginBottom: 20 }}>AGENT STREAM</div>
            {isPaused && (
              <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 14, background: `${C.amber}06`, border: `1px solid ${C.amber}15`, display: "flex", alignItems: "center", gap: 10 }}>
                <Pulse c={C.amber} s={5} />
                <span style={{ fontSize: 12, color: C.amber, fontFamily: "var(--body)" }}>Agent paused — waiting for your direction</span>
              </div>
            )}
            {streamItems.map((s, i) => {
              const cfg =
                { think: { col: C.accent2, ico: "◆" }, act: { col: C.accent, ico: "▸" }, data: { col: C.green, ico: "●" }, error: { col: C.red, ico: "!" }, complete: { col: C.green, ico: "✓" }, paused: { col: C.amber, ico: "❚" } }[s.type] || {
                  col: C.dim,
                  ico: "·",
                };
              return (
                <div key={`${s.timestamp ?? i}-${i}`} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: `1px solid ${C.border}` }}>
                  <span style={{ minWidth: 48, fontSize: 8, color: cfg.col, fontFamily: "var(--mono)", letterSpacing: 1.5, marginTop: 3 }}>{cfg.ico} {String(s.type || "msg").toUpperCase()}</span>
                  <span style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", lineHeight: 1.7, fontFamily: "var(--body)" }}>{s.text}</span>
                </div>
              );
            })}
            {status === "running" && !isPaused && (
              <div style={{ display: "flex", gap: 6, padding: "14px 0", alignItems: "center" }}>
                <span style={{ color: C.accent2, fontSize: 8, fontFamily: "var(--mono)", width: 48, letterSpacing: 1.5 }}>◆ THINK</span>
                {[0, 1, 2].map((j) => <div key={j} style={{ width: 4, height: 4, borderRadius: "50%", background: C.accent2, animation: `nx-dot 1.2s ease ${j * 0.2}s infinite` }} />)}
              </div>
            )}
          </div>
        </div>
      </section>

      <div style={divider} />

      {/* ═══ 03 // PROCESS ═════════════════════════════════════════ */}
      <section id="process" style={section}>
        <SecHead num="03" tag="PROCESS" title="From Goal to Insight." sub="Nexus follows a rigorous 4-stage pipeline. Every stage is visible, verifiable, and interruptible." align="center" />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20 }}>
          {[
            { n: "01", t: "Decompose", d: "Breaks your research goal into autonomous subtasks using chain-of-thought reasoning." },
            { n: "02", t: "Execute", d: "Calls tools — web search, data analysis, code execution — to complete each subtask." },
            { n: "03", t: "Synthesize", d: "Cross-references all findings using long-context memory. Builds the complete picture." },
            { n: "04", t: "Advise", d: "Generates follow-up research, identifies gaps, and quizzes you on understanding." },
          ].map((s, i) => (
            <div key={i} style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: 28, backdropFilter: "blur(12px)", transition: "all 0.4s", cursor: "default" }}
              onMouseOver={e => { e.currentTarget.style.borderColor = `${C.accent}30`; e.currentTarget.style.transform = "translateY(-4px)"; }}
              onMouseOut={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = "translateY(0)"; }}>
              <div style={{ fontFamily: "var(--head)", fontSize: 36, color: C.accent, fontWeight: 700, marginBottom: 12, lineHeight: 1 }}>{s.n}</div>
              <div style={{ fontFamily: "var(--head)", fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 10 }}>{s.t}</div>
              <div style={{ fontFamily: "var(--body)", fontSize: 13, color: C.sub, lineHeight: 1.8 }}>{s.d}</div>
            </div>
          ))}
        </div>
      </section>

      <div style={divider} />

      {/* ═══ 04 // ADVISOR ═════════════════════════════════════════ */}
      <section id="advisor" style={section}>
        <SecHead num="04" tag="RESEARCH ADVISOR" title="What Comes Next." sub="Nexus doesn't stop at answers. It guides your next research moves, identifies future work, and transforms every limitation into an opportunity." />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 48 }}>
          {[
            { tag: "FOLLOW-UP", col: C.accent, title: "Battery Swapping vs Fast Charging", desc: "340% YoY growth but facing standardization barriers. Research ASEAN regulatory landscape and interoperability standards.", why: "Fastest-growing tech segment with unresolved barriers — high-impact direction.", pri: "HIGH" },
            { tag: "FOLLOW-UP", col: C.accent, title: "Tier-2/3 City EV Adoption", desc: "Rural infrastructure covers <5%. Investigate consumer behavior, two-wheeler dominance, and FAME III subsidies.", why: "Largest untapped market — 40% of projected growth with minimal infrastructure.", pri: "HIGH" },
            { tag: "FUTURE WORK", col: C.accent2, title: "V2G Grid Integration", desc: "Vehicle-to-grid could transform EVs into distributed energy storage. Explore coupling with India's solar expansion.", why: "Grid stability flagged as growing concern with rapid EV adoption.", pri: "MEDIUM" },
            { tag: "FUTURE WORK", col: C.accent2, title: "AI-Optimized Station Placement", desc: "Use geospatial + traffic data to model optimal placement. Current approach is ad-hoc; data-driven could 3x utilization.", why: "Directly actionable — combines ML with real infrastructure impact.", pri: "MEDIUM" },
          ].map((f, i) => (
            <div key={i} onClick={() => setExpAdv(expAdv === i ? null : i)}
              style={{ background: C.glass, border: `1px solid ${expAdv === i ? `${f.col}25` : C.border}`, borderRadius: 16, padding: 24, cursor: "pointer", backdropFilter: "blur(12px)", transition: "all 0.4s" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <span style={{ fontSize: 8, padding: "3px 10px", borderRadius: 5, background: `${f.col}08`, color: f.col, fontFamily: "var(--mono)", letterSpacing: 2 }}>{f.tag}</span>
                <span style={{ fontSize: 8, padding: "3px 8px", borderRadius: 4, background: f.pri === "HIGH" ? `${C.amber}08` : `${C.dim}08`, color: f.pri === "HIGH" ? C.amber : C.sub, fontFamily: "var(--mono)", letterSpacing: 1 }}>{f.pri}</span>
              </div>
              <div style={{ fontFamily: "var(--head)", fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 10, lineHeight: 1.3 }}>{f.title}</div>
              <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.7, maxHeight: expAdv === i ? 300 : 42, overflow: "hidden", transition: "max-height 0.5s ease" }}>{f.desc}</div>
              {expAdv === i && (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.border}`, fontSize: 12, color: C.dim, lineHeight: 1.7 }}>
                  <span style={{ color: f.col, fontWeight: 700 }}>WHY: </span>{f.why}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Gap Analysis */}
        <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: C.dim, letterSpacing: 4, marginBottom: 24 }}>GAP ANALYSIS — PROBLEMS → OPPORTUNITIES</div>
        {[
          { con: "No unified payment across charging networks", impact: "Users need 4-5 apps to charge", opp: "Universal EV payment roaming platform", feas: "HIGH" },
          { con: "Charging speeds vary with no clear labeling", impact: "Consumer confusion, range anxiety", opp: "Standardized speed-tier system with real-time API", feas: "HIGH" },
          { con: "30-40% of public chargers offline at any time", impact: "Erodes trust in public charging", opp: "IoT predictive maintenance platform", feas: "MEDIUM" },
        ].map((g, i) => (
          <div key={i} style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24, marginBottom: 12, backdropFilter: "blur(12px)" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 32px 1fr 32px 1fr", gap: 8, alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 8, color: C.red, fontFamily: "var(--mono)", letterSpacing: 3, marginBottom: 8, fontWeight: 600 }}>PROBLEM</div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.7 }}>{g.con}</div>
              </div>
              <div style={{ textAlign: "center", color: C.dim, fontSize: 18, fontFamily: "var(--head)" }}>→</div>
              <div>
                <div style={{ fontSize: 8, color: C.amber, fontFamily: "var(--mono)", letterSpacing: 3, marginBottom: 8, fontWeight: 600 }}>IMPACT</div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.7 }}>{g.impact}</div>
              </div>
              <div style={{ textAlign: "center", color: C.dim, fontSize: 18, fontFamily: "var(--head)" }}>→</div>
              <div>
                <div style={{ fontSize: 8, color: C.green, fontFamily: "var(--mono)", letterSpacing: 3, marginBottom: 8, fontWeight: 600 }}>OPPORTUNITY</div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.82)", lineHeight: 1.7, fontWeight: 600 }}>{g.opp}</div>
                <span style={{ marginTop: 8, display: "inline-block", fontSize: 8, padding: "2px 8px", borderRadius: 4, background: `${C.green}06`, color: C.green, fontFamily: "var(--mono)", letterSpacing: 1 }}>FEASIBILITY: {g.feas}</span>
              </div>
            </div>
          </div>
        ))}
      </section>

      <div style={divider} />

      {/* ═══ 05 // LEARN ═══════════════════════════════════════════ */}
      <section id="learn" style={section}>
        <SecHead num="05" tag="LEARN MODE" title="Prove Your Understanding." sub="Nexus generates context-aware questions from its own findings. Escalating difficulty — from recall to strategy." />

        {!qDone ? (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 24 }}>
            <div style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, padding: 32, backdropFilter: "blur(16px)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <div style={{ display: "flex", gap: 5 }}>
                  {QUIZ.map((_, i) => <div key={i} style={{ width: i === qi ? 24 : 7, height: 7, borderRadius: 4, background: i < qi ? C.green : i === qi ? C.accent : C.border, transition: "all 0.5s" }} />)}
                </div>
                {qStreak >= 2 && <span style={{ fontSize: 11, color: C.amber, fontWeight: 700, fontFamily: "var(--mono)" }}>🔥 {qStreak} STREAK</span>}
              </div>
              <div style={{ fontFamily: "var(--head)", fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 28, lineHeight: 1.5 }}>{QUIZ[qi].q}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {QUIZ[qi].opts.map((o, i) => {
                  let bg = C.glass, bor = C.border, tc = "rgba(255,255,255,0.7)";
                  if (qSel !== null) {
                    if (i === QUIZ[qi].ans) { bg = `${C.green}08`; bor = C.green; tc = C.green; }
                    else if (i === qSel) { bg = `${C.red}06`; bor = C.red; tc = C.red; }
                  }
                  return (
                    <button key={i} onClick={() => pickQ(i)} style={{ background: bg, border: `1px solid ${bor}`, borderRadius: 12, padding: "14px 16px", textAlign: "left", cursor: qSel !== null ? "default" : "pointer", color: tc, fontSize: 14, fontFamily: "var(--body)", fontWeight: 500, display: "flex", alignItems: "center", gap: 14, transition: "all 0.3s" }}>
                      <span style={{ width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, background: qSel !== null && i === QUIZ[qi].ans ? `${C.green}12` : "rgba(255,255,255,0.03)", color: qSel !== null && i === QUIZ[qi].ans ? C.green : C.dim, fontFamily: "var(--mono)" }}>{String.fromCharCode(65 + i)}</span>
                      {o}
                    </button>
                  );
                })}
              </div>
              {qSel !== null && (
                <div style={{ marginTop: 18, padding: 16, borderRadius: 12, background: qSel === QUIZ[qi].ans ? `${C.green}04` : `${C.red}04`, border: `1px solid ${qSel === QUIZ[qi].ans ? `${C.green}18` : `${C.red}15`}`, fontSize: 13, color: C.sub, lineHeight: 1.8 }}>
                  <span style={{ fontWeight: 700, color: qSel === QUIZ[qi].ans ? C.green : C.red }}>{qSel === QUIZ[qi].ans ? "Correct! " : "Not quite. "}</span>{QUIZ[qi].why}
                </div>
              )}
            </div>

            {/* Insight Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: C.dim, letterSpacing: 4, marginBottom: 8 }}>INSIGHT CARDS</div>
              {[
                { t: "MARKET SIZE", text: "India's EV charging → $14.7B by 2030", col: C.accent },
                { t: "KEY GAP", text: "Rural infrastructure <5% vs 40% growth", col: C.amber },
                { t: "TECH TREND", text: "Battery swapping 340% YoY growth", col: C.accent2 },
                { t: "LEADER", text: "Tata Power $1.8B — 43% of total", col: C.green },
              ].map((c, i) => (
                <div key={i} style={{ padding: 16, borderRadius: 12, background: `${c.col}03`, border: `1px solid ${c.col}10`, backdropFilter: "blur(8px)" }}>
                  <div style={{ fontSize: 8, fontWeight: 600, color: c.col, marginBottom: 6, fontFamily: "var(--mono)", letterSpacing: 3 }}>{c.t}</div>
                  <div style={{ fontSize: 12, color: C.sub, lineHeight: 1.6 }}>{c.text}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ textAlign: "center", background: C.glass, border: `1px solid ${C.border}`, borderRadius: 20, padding: "60px 32px", backdropFilter: "blur(16px)", maxWidth: 600, margin: "0 auto" }}>
            <div style={{ position: "relative", width: 160, height: 160, margin: "0 auto 32px" }}>
              <svg viewBox="0 0 160 160" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="80" cy="80" r="68" fill="none" stroke={C.border} strokeWidth="4" />
                <circle cx="80" cy="80" r="68" fill="none" stroke={`url(#scG)`} strokeWidth="4" strokeDasharray={`${Math.round((qScore / QUIZ.length) * 100) * 4.27} 427`} strokeLinecap="round" style={{ transition: "stroke-dasharray 1.5s ease" }} />
                <defs><linearGradient id="scG"><stop offset="0%" stopColor={C.accent} /><stop offset="100%" stopColor={C.green} /></linearGradient></defs>
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontFamily: "var(--head)", fontSize: 44, fontWeight: 700 }}>{Math.round((qScore / QUIZ.length) * 100)}%</span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 8, color: C.dim, letterSpacing: 4 }}>MASTERY</span>
              </div>
            </div>
            <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 700, marginBottom: 8 }}>{qScore === QUIZ.length ? "Research Mastered" : "Solid Understanding"}</div>
            <div style={{ fontSize: 14, color: C.sub, marginBottom: 28 }}>{qScore}/{QUIZ.length} correct</div>
            <button onClick={() => { setQi(0); setQSel(null); setQScore(0); setQStreak(0); setQDone(false); }}
              style={{ background: `${C.accent}08`, border: `1px solid ${C.accent}25`, borderRadius: 12, padding: "12px 28px", color: C.accent, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "var(--head)", letterSpacing: 2 }}>RETAKE</button>
          </div>
        )}
      </section>

      <div style={divider} />

      {/* ═══ 06 // REPORT ═════════════════════════════════════════ */}
      <section id="report" style={section}>
        <SecHead num="06" tag="REPORT" title="Auto-Generated Deliverable." sub="Everything the agent discovered, synthesized into a polished report with data visualization and citations." />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <div style={{ fontFamily: "var(--head)", fontSize: 28, fontWeight: 700, marginBottom: 4 }}>EV Charging Landscape: India 2026</div>
            <div style={{ fontSize: 13, color: C.sub }}>18 sources · 5 tools · auto-generated</div>
          </div>
          <button style={{ background: `${C.green}08`, border: `1px solid ${C.green}20`, borderRadius: 10, padding: "10px 24px", color: C.green, fontSize: 10, fontWeight: 700, cursor: "pointer", fontFamily: "var(--head)", letterSpacing: 2 }}>EXPORT PDF</button>
        </div>

        {/* Key Metrics Strip */}
        <DataPointsStrip />

        {[
          { n: "6.1", t: "Executive Summary", c: "Total sector funding: $4.2B. Tata Power leads at $1.8B (43%), Ather Energy $780M (19%). Major opportunity in tier-2/3 cities where penetration is below 5%." },
          { n: "6.2", t: "Key Players", c: "12 companies across 4 regions. Tata Power leads public deployment, Ather dominates integrated ecosystem. ChargeZone and Statiq rising in highway corridors." },
          { n: "6.3", t: "Technology Landscape", c: "DC fast charging 60%, AC slow 25%, battery swapping 15% (340% YoY). Swapping dominant in urban two-wheeler segment." },
        ].map((s, i) => (
          <div key={i} style={{ background: C.glass, border: `1px solid ${C.border}`, borderRadius: 16, padding: 24, marginBottom: 12, backdropFilter: "blur(12px)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: C.green, fontFamily: "var(--mono)", fontWeight: 600 }}>{s.n}</span>
              <span style={{ fontFamily: "var(--head)", fontSize: 18, fontWeight: 700, color: C.text }}>{s.t}</span>
            </div>
            <div style={{ fontSize: 14, color: C.sub, lineHeight: 1.9 }}>{s.c}</div>
          </div>
        ))}

        {/* Funding Bar Chart */}
        <ReportBarChart />

        {/* Technology Mix Donut */}
        <DonutChart title="Technology Mix" />
      </section>

      <div style={divider} />

      {/* ═══ FOOTER ═══════════════════════════════════════════════ */}
      <footer style={{ ...section, paddingBottom: 60, textAlign: "center" }}>
        <p style={{ fontFamily: "var(--body)", fontSize: 18, color: C.sub, fontStyle: "italic", lineHeight: 1.8, maxWidth: 680, margin: "0 auto 24px" }}>
          "The future belongs to AI Agents — systems that can reason, use tools, and take action autonomously."
        </p>
        <p style={{ fontFamily: "var(--mono)", fontSize: 10, color: C.dim, letterSpacing: 3 }}>
          GOOGLE CLOUD · BUILD WITH AI: THE AGENTIC FRONTIER
        </p>
        <div style={{ marginTop: 48, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: `linear-gradient(135deg, ${C.accent}, ${C.accent2})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#000", fontFamily: "var(--head)" }}>N</div>
            <span style={{ fontFamily: "var(--head)", fontSize: 14, fontWeight: 700, letterSpacing: 3, color: C.sub }}>NEXUS</span>
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            {["GEMINI 2.0 PRO", "VERTEX AI", "CLOUD RUN"].map(t => (
              <span key={t} style={{ fontFamily: "var(--mono)", fontSize: 8, color: C.dim, letterSpacing: 2 }}>{t}</span>
            ))}
          </div>
        </div>
      </footer>

      {/* ═══ STYLES ═══════════════════════════════════════════════ */}
      <style>{`
        :root {
          --head: 'Bebas Neue', 'Impact', sans-serif;
          --body: 'Instrument Sans', 'Helvetica Neue', sans-serif;
          --mono: 'IBM Plex Mono', 'Courier New', monospace;
        }
        @keyframes nx-pulse{0%{transform:scale(1);opacity:.6}100%{transform:scale(2.8);opacity:0}}
        @keyframes nx-dot{0%,60%,100%{opacity:.12;transform:translateY(0)}30%{opacity:1;transform:translateY(-4px)}}
        *{box-sizing:border-box;margin:0;padding:0}
        html{scroll-behavior:smooth}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:${C.border};border-radius:4px}
        body{overflow-x:hidden}
      `}</style>
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Instrument+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
    </div>
  );
}
