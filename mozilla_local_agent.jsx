import { useState, useEffect, useRef } from "react";

// ── Mock Data ─────────────────────────────────────────────────────────────────
const LOCAL_DOCS = [
  {
    id: "policy", name: "company_policy.pdf", icon: "📄", type: "PDF • 3.2MB", size: "3.2MB",
    content: { summary: "Company HR policy covering leave, remote work, and code of conduct. Last updated Q1 2025." },
    keywords: ["policy","leave","remote","hr","conduct","vacation","office","work","company","holiday","pto"],
  },
  {
    id: "arch", name: "system_architecture.md", icon: "📝", type: "MD • 842KB", size: "842KB",
    content: { summary: "Microservices architecture with Kubernetes, Redis caching, and PostgreSQL. API gateway via NGINX. Deployed on AWS us-east-1." },
    keywords: ["architecture","kubernetes","redis","postgres","nginx","aws","deploy","api","server","system","infra","infrastructure","tech"],
  },
  {
    id: "finance", name: "Q1_financials.xlsx", icon: "📊", type: "XLSX • 1.7MB", size: "1.7MB",
    content: { summary: "Q1 2025 financials: Revenue $4.2M, OpEx $2.8M, Net Profit $1.4M. Growth 18% QoQ." },
    keywords: ["revenue","profit","financial","finance","q1","quarter","money","budget","cost","growth","opex"],
  },
  {
    id: "prod", name: "product_roadmap.docx", icon: "🗒", type: "DOCX • 560KB", size: "560KB",
    content: { summary: "2025 roadmap: Q2 mobile app launch, Q3 AI features, Q4 enterprise tier. ML integration prioritized." },
    keywords: ["roadmap","product","feature","mobile","launch","enterprise","ai","ml","q2","q3","q4","plan","2025"],
  },
];

const WEB_RESULTS = [
  { id: "w1", source: "CNET 2025",        domain: "cnet.com",         text: "Industry benchmark for HR leave policies: 25 days PTO annually is the global tech standard.", keywords: ["leave","pto","holiday","hr","policy","vacation"] },
  { id: "w2", source: "AWS Blog",         domain: "aws.amazon.com",   text: "AWS us-east-1 offers 99.99% SLA with automatic multi-AZ failover for EKS clusters.", keywords: ["aws","architecture","kubernetes","deploy","infra","infrastructure"] },
  { id: "w3", source: "TechCrunch 2025",  domain: "techcrunch.com",   text: "SaaS average Q1 2025 growth was 12% QoQ, with top performers exceeding 20%.", keywords: ["revenue","growth","finance","financial","q1","quarter","saas"] },
  { id: "w4", source: "Product Hunt",     domain: "producthunt.com",  text: "AI-first product launches in 2025 saw 3x faster adoption rates than traditional features.", keywords: ["product","ai","ml","launch","feature","roadmap"] },
];

const PRESET_QUESTIONS = [
  { label: "HR Policy",       icon: "👤", q: "What is our remote work and leave policy?" },
  { label: "Architecture",    icon: "⚙️",  q: "How is our system infrastructure set up?" },
  { label: "Financials",      icon: "📈", q: "How did we perform financially in Q1?" },
  { label: "Product Roadmap", icon: "🚀", q: "What is planned on the product roadmap for 2025?" },
];

const PIPELINE_STEPS = [
  { id: "encode",   emoji: "🗂",  label: "encoderfile",  detail: "Chunking & embedding docs locally",   delay: 400  },
  { id: "llama",    emoji: "🦙",  label: "llamafile",    detail: "Running local LLM inference",         delay: 1100 },
  { id: "mcp",      emoji: "🔗",  label: "mcpd router",  detail: "Evaluating knowledge coverage",       delay: 1900 },
  { id: "web",      emoji: "🌐",  label: "Web fetch",    detail: "Querying public internet",            delay: 2800 },
  { id: "agent",    emoji: "🤖",  label: "any-agent",    detail: "Orchestrating multi-step reasoning",  delay: 3600 },
  { id: "done",     emoji: "✅",  label: "Answer ready", detail: "Synthesized from all sources",        delay: 4400 },
];

const TECH_STACK = [
  { name: "encoderfile", color: "#818cf8", desc: "Local doc embedding — no data leaves disk" },
  { name: "llamafile",   color: "#34d399", desc: "Self-contained LLM — runs fully offline" },
  { name: "mcpd",        color: "#f59e0b", desc: "MCP daemon — routes local-first, web-second" },
  { name: "any-agent",   color: "#f472b6", desc: "Flexible agent orchestrator for multi-step tasks" },
];

// ── Pipeline Logic ─────────────────────────────────────────────────────────────
function runPipeline(question, privacyMode) {
  const q = question.toLowerCase();
  const matchedDocs = LOCAL_DOCS.filter(doc => doc.keywords.some(kw => q.includes(kw)));
  if (matchedDocs.length === 0) matchedDocs.push(LOCAL_DOCS[0]);

  const needsWeb = !privacyMode && WEB_RESULTS.some(r => r.keywords.some(kw => q.includes(kw)));
  const matchedWeb = needsWeb ? WEB_RESULTS.filter(r => r.keywords.some(kw => q.includes(kw))) : [];

  // Contradiction detection
  const financeConflict = matchedDocs.some(d => d.id === "finance") && matchedWeb.some(w => w.id === "w3") && !privacyMode;
  const contradictions = financeConflict ? [{
    topic: "Q1 Growth Rate",
    local: { source: "Q1_financials.xlsx", claim: "Company grew 18% QoQ in Q1 2025" },
    web:   { source: "TechCrunch 2025",    claim: "Industry SaaS avg was 12% QoQ; top performers >20%" },
    note:  "18% is above average but below top-tier. Verify against segment benchmarks.",
  }] : [];

  // Build answer segments with provenance
  let segments = [];
  const q_has = (...kws) => kws.some(k => q.includes(k));

  if (q_has("leave","pto","remote","policy","vacation","conduct","holiday","hr")) {
    segments = [
      { text: "Your company policy document outlines remote work provisions and paid leave entitlements. Key terms cover flexible work arrangements and a structured code of conduct.", source: "local", docId: "policy" },
      ...(matchedWeb.find(w=>w.id==="w1") ? [{ text: " For context, the global tech industry benchmark is 25 days PTO annually — compare this against your policy to assess competitiveness.", source: "web", docId: "w1" }] : []),
    ];
  } else if (q_has("architecture","kubernetes","redis","infra","infrastructure","aws","nginx","system","server","api","deploy")) {
    segments = [
      { text: "Your system runs a microservices architecture on Kubernetes, backed by Redis caching and PostgreSQL. Traffic flows through an NGINX API gateway, deployed to AWS us-east-1.", source: "local", docId: "arch" },
      ...(matchedWeb.find(w=>w.id==="w2") ? [{ text: " AWS us-east-1 guarantees 99.99% SLA with automatic multi-AZ failover for EKS — your current setup is well-supported.", source: "web", docId: "w2" }] : []),
    ];
  } else if (q_has("revenue","finance","financial","q1","growth","profit","budget","opex","money","cost")) {
    segments = [
      { text: "Q1 2025 results: Revenue $4.2M, OpEx $2.8M, Net Profit $1.4M. Growth of 18% QoQ.", source: "local", docId: "finance" },
      ...(matchedWeb.find(w=>w.id==="w3") ? [{ text: " Industry data shows SaaS peers averaged 12% QoQ growth — your 18% puts you well above average, though top performers cleared 20%.", source: "web", docId: "w3" }] : []),
      ...(financeConflict && !privacyMode ? [{ text: " ⚠️ Note: your 18% growth sits between the industry average (12%) and top-tier (>20%). Segment benchmarking is advised before reporting.", source: "conflict", docId: "conflict" }] : []),
    ];
  } else if (q_has("roadmap","product","feature","mobile","launch","q2","q3","q4","enterprise","ai","ml","plan","2025")) {
    segments = [
      { text: "2025 roadmap highlights: Q2 mobile app launch, Q3 AI feature integration, Q4 enterprise tier rollout. ML capabilities are flagged as the highest-priority investment.", source: "local", docId: "prod" },
      ...(matchedWeb.find(w=>w.id==="w4") ? [{ text: " Market data suggests AI-first launches in 2025 achieve adoption 3× faster — your Q3 AI priority aligns well with this trend.", source: "web", docId: "w4" }] : []),
    ];
  } else {
    segments = [
      { text: matchedDocs.map(d => d.content.summary).join(" "), source: "local", docId: matchedDocs[0]?.id },
      ...(matchedWeb.length ? [{ text: " " + matchedWeb.map(w=>w.text).join(" "), source: "web", docId: matchedWeb[0]?.id }] : []),
    ];
  }

  const raw = Math.max(Math.min(52 + (matchedDocs.length * 12) + (matchedWeb.length * 8), 96) - contradictions.length * 8, 28);
  const score = raw;
  const confidence = score >= 80 ? "High" : score >= 55 ? "Medium" : "Low";

  return { matchedDocs, matchedWeb, contradictions, segments, score, confidence, webBlocked: privacyMode };
}

// ── Tiny Utilities ─────────────────────────────────────────────────────────────
const scoreColor = s => s >= 80 ? "#34d399" : s >= 55 ? "#fbbf24" : "#f87171";
const confColor  = c => c === "High" ? "#34d399" : c === "Medium" ? "#fbbf24" : "#f87171";
const segBg     = s => s === "local" ? "rgba(99,102,241,.18)" : s === "web" ? "rgba(52,211,153,.14)" : "rgba(251,191,36,.18)";
const segBorder = s => s === "local" ? "rgba(99,102,241,.55)" : s === "web" ? "rgba(52,211,153,.5)" : "rgba(251,191,36,.6)";
const segColor  = s => s === "local" ? "#a5b4fc" : s === "web" ? "#6ee7b7" : "#fde68a";
const segLabel  = s => s === "local" ? "📄 Local" : s === "web" ? "🌐 Web" : "⚠ Conflict";

function AnimatedScore({ score, animate }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!animate) return;
    const start = Date.now();
    const tick = () => {
      const t = Math.min((Date.now() - start) / 1400, 1);
      setVal(Math.round((1 - Math.pow(1 - t, 3)) * score));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [animate, score]);
  return val;
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function MozillaLocalAgent() {
  const [question, setQuestion]           = useState("");
  const [privacyMode, setPrivacyMode]     = useState(true);
  const [running, setRunning]             = useState(false);
  const [result, setResult]               = useState(null);
  const [trailStatus, setTrailStatus]     = useState({});
  const [visibleSteps, setVisibleSteps]   = useState([]);
  const [animateScore, setAnimateScore]   = useState(false);
  const [conflictVisible, setConflict]    = useState(false);
  const [history, setHistory]             = useState([]);
  const [showProv, setShowProv]           = useState(false);
  const [activeTab, setActiveTab]         = useState("answer"); // "answer" | "sources"
  const timers = useRef([]);
  const inputRef = useRef(null);

  const clearT = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const reset = () => {
    clearT(); setQuestion(""); setRunning(false); setResult(null);
    setTrailStatus({}); setVisibleSteps([]); setAnimateScore(false);
    setConflict(false); setShowProv(false); setActiveTab("answer");
  };

  const runAgent = (q) => {
    if (!q.trim() || running) return;
    clearT(); setRunning(true); setResult(null);
    setTrailStatus({}); setVisibleSteps([]); setAnimateScore(false);
    setConflict(false); setShowProv(false); setActiveTab("answer");

    const res = runPipeline(q, privacyMode);
    const steps = privacyMode
      ? PIPELINE_STEPS.map(s => s.id === "web" ? { ...s, label: "Web skipped", emoji: "🔒", detail: "Privacy Mode ON" } : s)
      : PIPELINE_STEPS;

    steps.forEach((step) => {
      const t1 = setTimeout(() => {
        setVisibleSteps(p => [...p, step.id]);
        setTrailStatus(p => ({ ...p, [step.id]: "active" }));
      }, step.delay);
      const t2 = setTimeout(() => setTrailStatus(p => ({ ...p, [step.id]: "done" })), step.delay + 600);
      timers.current.push(t1, t2);
    });

    if (res.contradictions.length) {
      const tc = setTimeout(() => setConflict(true), PIPELINE_STEPS.find(s=>s.id==="agent").delay + 700);
      timers.current.push(tc);
    }

    const last = steps[steps.length - 1];
    const tf = setTimeout(() => {
      setResult(res);
      setRunning(false);
      setAnimateScore(true);
      setHistory(h => [{
        q, score: res.score, confidence: res.confidence,
        ts: new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),
        conflicted: res.contradictions.length > 0,
        webUsed: res.matchedWeb.length > 0,
      }, ...h].slice(0, 6));
    }, last.delay + 700);
    timers.current.push(tf);
  };

  const handlePreset = (q) => { setQuestion(q); runAgent(q); };
  const sc = result ? scoreColor(result.score) : "#818cf8";
  const displayScore = result ? result.score : 0;

  return (
    <div style={{ fontFamily: "'Inter', system-ui, sans-serif", background: "#05080f", minHeight: "100vh", color: "#e2e8f0", display: "flex", flexDirection: "column", fontSize: 14 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.25} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shakeIn { 0%{opacity:0;transform:translateY(10px)} 20%{transform:translateX(-4px)} 40%{transform:translateX(4px)} 60%{transform:translateX(-2px)} 80%{transform:translateX(2px)} 100%{opacity:1;transform:translateX(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes glow { 0%,100%{box-shadow:0 0 8px rgba(99,102,241,.3)} 50%{box-shadow:0 0 20px rgba(99,102,241,.6)} }
        @keyframes scanLine { 0%{top:0%} 100%{top:100%} }
        @keyframes borderPulse { 0%,100%{border-color:rgba(99,102,241,.2)} 50%{border-color:rgba(99,102,241,.6)} }

        .fade-up { animation: fadeUp .4s ease forwards; }
        .shake-in { animation: shakeIn .55s ease forwards; }
        .glow-ring { animation: glow 2s ease infinite; }
        .border-pulse { animation: borderPulse 2s ease infinite; }

        input::placeholder { color: #2d3748; }
        input:focus, textarea:focus { outline: none; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: rgba(99,102,241,.3); border-radius: 99px; }

        .step-node { transition: all .4s cubic-bezier(.4,0,.2,1); }
        .doc-card { transition: all .3s ease; }
        .doc-card:hover { background: rgba(99,102,241,.08) !important; }
        .preset-btn { transition: all .2s ease; }
        .preset-btn:hover { background: rgba(99,102,241,.12) !important; border-color: rgba(99,102,241,.4) !important; transform: translateX(2px); }
        .hist-item { transition: background .2s; }
        .hist-item:hover { background: rgba(255,255,255,.04) !important; cursor: pointer; }
        .prov-seg { border-radius: 3px; padding: 1px 4px; cursor: default; transition: filter .2s; }
        .prov-seg:hover { filter: brightness(1.35); }
        .tab-btn { transition: all .2s; cursor: pointer; border: none; font-family: inherit; }
      `}</style>

      {/* ══ HEADER ══════════════════════════════════════════════════════════════ */}
      <header style={{
        background: "rgba(5,8,15,.95)", backdropFilter: "blur(24px)",
        borderBottom: "1px solid rgba(99,102,241,.15)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 24px", height: 58, flexShrink: 0,
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Logo */}
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: "linear-gradient(135deg, rgba(99,102,241,.35), rgba(52,211,153,.15))",
            border: "1px solid rgba(99,102,241,.5)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17,
          }}>🦙</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#c7d2fe", letterSpacing: "-0.03em", lineHeight: 1 }}>
              LocalMind
            </div>
            <div style={{ fontSize: 9, color: "#3d4a6b", letterSpacing: ".1em", textTransform: "uppercase", marginTop: 2 }}>
              Mozilla.ai · Local-first agent
            </div>
          </div>
          {/* Tech stack pills */}
          <div style={{ display: "flex", gap: 6, marginLeft: 10 }}>
            {TECH_STACK.map(t => (
              <span key={t.name} style={{
                fontSize: 9, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace",
                color: t.color, background: t.color + "18",
                border: `1px solid ${t.color}30`,
                borderRadius: 5, padding: "2px 8px", letterSpacing: ".03em",
              }}>{t.name}</span>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Privacy toggle */}
          <div
            onClick={() => setPrivacyMode(p => !p)}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              background: privacyMode ? "rgba(52,211,153,.1)" : "rgba(248,113,113,.08)",
              border: `1px solid ${privacyMode ? "rgba(52,211,153,.3)" : "rgba(248,113,113,.25)"}`,
              borderRadius: 99, padding: "5px 14px 5px 10px", cursor: "pointer", transition: "all .3s",
            }}
          >
            <div style={{ width: 28, height: 16, borderRadius: 99, background: privacyMode ? "#34d399" : "#374151", position: "relative", transition: "background .3s", flexShrink: 0 }}>
              <div style={{ position: "absolute", top: 2, left: privacyMode ? 14 : 2, width: 12, height: 12, borderRadius: "50%", background: "#fff", transition: "left .3s" }} />
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, color: privacyMode ? "#34d399" : "#9ca3af", letterSpacing: ".05em" }}>
              {privacyMode ? "🔒 LOCAL ONLY" : "🌐 WEB ENABLED"}
            </span>
          </div>

          {(running || result) && (
            <button onClick={reset} style={{
              fontSize: 11, color: "#64748b", background: "transparent",
              border: "1px solid rgba(255,255,255,.08)", borderRadius: 7,
              padding: "5px 12px", cursor: "pointer", fontFamily: "inherit",
            }}>↺ Reset</button>
          )}

          <div style={{
            fontSize: 10, fontWeight: 700, color: "#818cf8",
            background: "rgba(99,102,241,.1)", border: "1px solid rgba(99,102,241,.25)",
            borderRadius: 99, padding: "4px 12px", letterSpacing: ".04em",
          }}>Mozilla.ai Hackathon 2025</div>
        </div>
      </header>

      {/* ══ BODY ═══════════════════════════════════════════════════════════════ */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden", height: "calc(100vh - 58px)" }}>

        {/* ── LEFT SIDEBAR ──────────────────────────────────────────────────── */}
        <aside style={{
          width: 260, flexShrink: 0, borderRight: "1px solid rgba(255,255,255,.05)",
          background: "#060a14", display: "flex", flexDirection: "column",
          overflowY: "auto", padding: "18px 14px", gap: 16,
        }}>
          {/* Doc vault */}
          <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase" }}>
            Private Vault — {LOCAL_DOCS.length} documents
          </div>
          {LOCAL_DOCS.map(doc => {
            const used = result?.matchedDocs.some(d => d.id === doc.id);
            return (
              <div key={doc.id} className="doc-card" style={{
                background: used ? "rgba(99,102,241,.07)" : "rgba(15,20,35,.7)",
                border: `1px solid ${used ? "rgba(99,102,241,.4)" : "rgba(255,255,255,.06)"}`,
                borderRadius: 10, padding: "10px 12px",
                display: "flex", alignItems: "center", gap: 10,
                boxShadow: used ? "0 0 16px rgba(99,102,241,.1)" : "none",
              }}>
                <span style={{ fontSize: 19 }}>{doc.icon}</span>
                <div style={{ flex: 1, overflow: "hidden" }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#e2e8f0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{doc.name}</div>
                  <div style={{ fontSize: 9, color: "#3d4a6b", marginTop: 2, fontFamily: "'JetBrains Mono', monospace" }}>{doc.type}</div>
                </div>
                {used
                  ? <span style={{ fontSize: 9, fontWeight: 700, color: "#34d399", background: "rgba(52,211,153,.1)", border: "1px solid rgba(52,211,153,.25)", borderRadius: 5, padding: "2px 7px" }}>✓</span>
                  : <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#1a2035", display: "inline-block" }} />
                }
              </div>
            );
          })}

          <div style={{ height: 1, background: "rgba(255,255,255,.04)" }} />

          {/* Input */}
          <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase" }}>Ask the agent</div>
          <div style={{
            background: "rgba(10,15,28,.9)", border: "1px solid rgba(99,102,241,.2)",
            borderRadius: 10, padding: "8px 12px", display: "flex", gap: 8, alignItems: "center",
          }} className={running ? "" : "border-pulse"}>
            <input
              ref={inputRef}
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => e.key === "Enter" && runAgent(question)}
              placeholder="Ask anything about your docs…"
              disabled={running}
              style={{ flex: 1, background: "transparent", border: "none", fontSize: 12, color: "#e2e8f0", fontFamily: "inherit" }}
            />
          </div>
          <button
            onClick={() => runAgent(question)}
            disabled={running || !question.trim()}
            style={{
              background: running ? "#1a2035" : "linear-gradient(135deg, #4f46e5, #6366f1)",
              border: "none", borderRadius: 9, padding: "10px 0",
              color: "#fff", fontSize: 13, fontWeight: 700, cursor: running ? "not-allowed" : "pointer",
              fontFamily: "inherit", transition: "all .2s",
              boxShadow: !running && question.trim() ? "0 4px 16px rgba(99,102,241,.35)" : "none",
            }}
          >
            {running ? "Researching…" : "Ask Agent →"}
          </button>

          {/* Presets */}
          <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase" }}>Quick demos</div>
          {PRESET_QUESTIONS.map(({ label, icon, q }) => (
            <button
              key={q} className="preset-btn"
              onClick={() => handlePreset(q)} disabled={running}
              style={{
                background: "transparent", border: "1px solid rgba(99,102,241,.18)",
                borderRadius: 8, padding: "9px 10px", color: "#94a3b8",
                fontSize: 11, textAlign: "left", cursor: running ? "not-allowed" : "pointer",
                fontFamily: "inherit", lineHeight: 1.4,
              }}
            >
              <span style={{ fontSize: 10, color: "#3d4a6b", display: "block", marginBottom: 2 }}>{icon} {label}</span>
              {q}
            </button>
          ))}

          {/* History */}
          {history.length > 0 && (
            <>
              <div style={{ height: 1, background: "rgba(255,255,255,.04)" }} />
              <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase" }}>Session history</div>
              {history.map((h, i) => (
                <div key={i} className="hist-item" style={{ borderRadius: 8, padding: "8px 10px", border: "1px solid rgba(255,255,255,.04)" }}
                  onClick={() => { setQuestion(h.q); runAgent(h.q); }}>
                  <div style={{ fontSize: 11, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginBottom: 4 }}>{h.q}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: scoreColor(h.score) }}>{h.score}%</span>
                    <span style={{ fontSize: 10, color: confColor(h.confidence) }}>{h.confidence}</span>
                    {h.conflicted && <span style={{ fontSize: 9, color: "#fbbf24" }}>⚠ conflict</span>}
                    {h.webUsed && <span style={{ fontSize: 9, color: "#34d399" }}>🌐</span>}
                    <span style={{ marginLeft: "auto", fontSize: 9, color: "#1e293b" }}>{h.ts}</span>
                  </div>
                </div>
              ))}
            </>
          )}
        </aside>

        {/* ── MAIN AREA ─────────────────────────────────────────────────────── */}
        <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#060b18" }}>

          {/* Pipeline Trail Bar */}
          <div style={{ borderBottom: "1px solid rgba(255,255,255,.05)", padding: "16px 24px", flexShrink: 0, background: "#060a14" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <span style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase" }}>Pipeline</span>
              {running && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#818cf8", animation: "pulse 1s infinite" }} />}
              {result && <span style={{ fontSize: 9, color: "#34d399", fontFamily: "'JetBrains Mono', monospace" }}>// complete</span>}
            </div>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 0 }}>
              {PIPELINE_STEPS.map((step, i) => {
                const st = trailStatus[step.id];
                const visible = visibleSteps.includes(step.id);
                const isWeb = step.id === "web";
                const blocked = isWeb && privacyMode;
                const isDone = st === "done";
                const isActive = st === "active";
                return (
                  <div key={step.id} style={{ display: "flex", alignItems: "center", flex: i < PIPELINE_STEPS.length - 1 ? 1 : "none" }}>
                    <div className="step-node" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, opacity: visible ? 1 : 0.18 }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: "50%",
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
                        background: isDone ? (blocked ? "rgba(75,85,99,.2)" : "rgba(52,211,153,.1)") : isActive ? "rgba(99,102,241,.2)" : "rgba(255,255,255,.03)",
                        border: `2px solid ${isDone ? (blocked ? "#374151" : "#34d399") : isActive ? "#818cf8" : "rgba(255,255,255,.07)"}`,
                        boxShadow: isActive ? "0 0 18px rgba(99,102,241,.45)" : "none",
                        transition: "all .4s cubic-bezier(.4,0,.2,1)",
                      }}>
                        {blocked ? "🔒" : step.emoji}
                      </div>
                      <div style={{ textAlign: "center", maxWidth: 64 }}>
                        <div style={{
                          fontSize: 9, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace",
                          color: isDone ? (blocked ? "#374151" : "#34d399") : isActive ? "#a5b4fc" : "#1e293b",
                          letterSpacing: ".03em",
                        }}>
                          {blocked ? "skipped" : step.label}
                        </div>
                        {isActive && <div style={{ fontSize: 8, color: "#3d4a6b", marginTop: 1, lineHeight: 1.3 }}>{step.detail}</div>}
                      </div>
                    </div>
                    {i < PIPELINE_STEPS.length - 1 && (
                      <div style={{
                        flex: 1, height: 2, marginBottom: 20, margin: "0 5px 20px",
                        background: isDone ? (blocked ? "#1a2035" : "rgba(52,211,153,.35)") : isActive ? "rgba(99,102,241,.35)" : "rgba(255,255,255,.05)",
                        transition: "background .5s",
                        borderRadius: 99,
                      }} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Answer Area */}
          <div style={{ flex: 1, overflowY: "auto", padding: "22px 24px" }}>

            {/* Empty state */}
            {!result && !running && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 12, color: "#1e293b" }}>
                <div style={{ fontSize: 46 }}>🦙</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#3d4a6b" }}>Local-first. Internet when needed.</div>
                <div style={{ fontSize: 12, color: "#1e293b", maxWidth: 340, textAlign: "center", lineHeight: 1.6 }}>
                  Built on <code style={{ fontFamily: "'JetBrains Mono', monospace", color: "#818cf8" }}>encoderfile</code>, <code style={{ fontFamily: "'JetBrains Mono', monospace", color: "#34d399" }}>llamafile</code>, <code style={{ fontFamily: "'JetBrains Mono', monospace", color: "#fbbf24" }}>mcpd</code>, and <code style={{ fontFamily: "'JetBrains Mono', monospace", color: "#f472b6" }}>any-agent</code>
                </div>
                <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                  {[
                    ["🔒", "Privacy first", "Docs never leave your machine"],
                    ["🧠", "Gap detection", "Knows when to search the web"],
                    ["⚡", "Conflict flags", "Catches contradictions automatically"],
                    ["📊", "Trust scoring", "Every answer rated 0–100"],
                  ].map(([icon, title, desc]) => (
                    <div key={title} style={{
                      background: "rgba(255,255,255,.02)", border: "1px solid rgba(255,255,255,.05)",
                      borderRadius: 12, padding: "12px 16px", maxWidth: 148, textAlign: "center",
                    }}>
                      <div style={{ fontSize: 20, marginBottom: 6 }}>{icon}</div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>{title}</div>
                      <div style={{ fontSize: 10, color: "#1e293b", lineHeight: 1.5 }}>{desc}</div>
                    </div>
                  ))}
                </div>

                {/* Tech stack explainer */}
                <div style={{ marginTop: 20, background: "rgba(10,15,28,.6)", border: "1px solid rgba(99,102,241,.15)", borderRadius: 14, padding: "16px 20px", maxWidth: 480, width: "100%" }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 12 }}>Stack Overview</div>
                  {TECH_STACK.map(t => (
                    <div key={t.name} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 8 }}>
                      <code style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: t.color, background: t.color + "18", border: `1px solid ${t.color}25`, borderRadius: 4, padding: "2px 7px", flexShrink: 0 }}>{t.name}</code>
                      <span style={{ fontSize: 11, color: "#475569", lineHeight: 1.5 }}>{t.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Results */}
            {result && (
              <div className="fade-up">

                {/* Contradiction card */}
                {result.contradictions.length > 0 && conflictVisible && (
                  <div className="shake-in" style={{
                    background: "rgba(251,191,36,.06)", border: "1px solid rgba(251,191,36,.35)",
                    borderRadius: 14, padding: "16px 18px", marginBottom: 16,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <span style={{ fontSize: 15 }}>⚠️</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#fbbf24", letterSpacing: ".06em", textTransform: "uppercase" }}>
                        Conflict — {result.contradictions[0].topic}
                      </span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                      <div style={{ background: "rgba(99,102,241,.1)", border: "1px solid rgba(99,102,241,.2)", borderRadius: 8, padding: "10px 12px" }}>
                        <div style={{ fontSize: 9, color: "#818cf8", fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 4 }}>📄 Local Document</div>
                        <div style={{ fontSize: 10, color: "#64748b", marginBottom: 3, fontFamily: "'JetBrains Mono', monospace" }}>{result.contradictions[0].local.source}</div>
                        <div style={{ fontSize: 12, color: "#e2e8f0", fontWeight: 600 }}>{result.contradictions[0].local.claim}</div>
                      </div>
                      <div style={{ background: "rgba(248,113,113,.07)", border: "1px solid rgba(248,113,113,.2)", borderRadius: 8, padding: "10px 12px" }}>
                        <div style={{ fontSize: 9, color: "#f87171", fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 4 }}>🌐 Web Source</div>
                        <div style={{ fontSize: 10, color: "#64748b", marginBottom: 3, fontFamily: "'JetBrains Mono', monospace" }}>{result.contradictions[0].web.source}</div>
                        <div style={{ fontSize: 12, color: "#e2e8f0", fontWeight: 600 }}>{result.contradictions[0].web.claim}</div>
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: "#92400e", background: "rgba(251,191,36,.08)", borderRadius: 6, padding: "7px 10px", fontStyle: "italic" }}>
                      {result.contradictions[0].note}
                    </div>
                  </div>
                )}

                {/* Answer card */}
                <div style={{ background: "rgba(10,15,28,.7)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 14, padding: "18px 20px", marginBottom: 14 }}>
                  {/* Tabs */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                    <div style={{ display: "flex", gap: 4 }}>
                      {["answer", "sources"].map(tab => (
                        <button key={tab} className="tab-btn" onClick={() => setActiveTab(tab)} style={{
                          fontSize: 10, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase",
                          padding: "4px 12px", borderRadius: 6,
                          background: activeTab === tab ? "rgba(99,102,241,.2)" : "transparent",
                          color: activeTab === tab ? "#a5b4fc" : "#3d4a6b",
                          border: `1px solid ${activeTab === tab ? "rgba(99,102,241,.35)" : "rgba(255,255,255,.06)"}`,
                        }}>{tab}</button>
                      ))}
                    </div>
                    <button onClick={() => setShowProv(p => !p)} style={{
                      fontSize: 10, color: showProv ? "#a5b4fc" : "#475569",
                      background: showProv ? "rgba(99,102,241,.1)" : "transparent",
                      border: "1px solid rgba(255,255,255,.08)", borderRadius: 6,
                      padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", transition: "all .2s",
                    }}>
                      {showProv ? "Hide" : "Show"} provenance
                    </button>
                  </div>

                  {activeTab === "answer" && (
                    <div style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.85 }}>
                      {showProv ? (
                        <span>
                          {result.segments.map((seg, i) => (
                            <span key={i} className="prov-seg" title={segLabel(seg.source)} style={{
                              background: segBg(seg.source),
                              borderBottom: `2px solid ${segBorder(seg.source)}`,
                              padding: "1px 4px", borderRadius: 3, color: segColor(seg.source),
                            }}>{seg.text}</span>
                          ))}
                          <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
                            {[["local","📄 Local doc"],["web","🌐 Web source"],["conflict","⚠ Conflict"]].map(([s,l]) => (
                              <span key={s} style={{
                                fontSize: 9, color: segColor(s), background: segBg(s),
                                border: `1px solid ${segBorder(s)}`, borderRadius: 5, padding: "2px 8px",
                              }}>{l}</span>
                            ))}
                          </div>
                        </span>
                      ) : (
                        result.segments.map(s => s.text).join("")
                      )}
                    </div>
                  )}

                  {activeTab === "sources" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {result.matchedDocs.map(d => (
                        <div key={d.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, background: "rgba(99,102,241,.06)", border: "1px solid rgba(99,102,241,.18)", borderRadius: 9, padding: "10px 14px" }}>
                          <span style={{ fontSize: 20 }}>{d.icon}</span>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "#a5b4fc", marginBottom: 3 }}>{d.name}</div>
                            <div style={{ fontSize: 10, color: "#64748b", fontFamily: "'JetBrains Mono', monospace" }}>{d.type} · local document</div>
                            <div style={{ fontSize: 11, color: "#475569", marginTop: 5, lineHeight: 1.5 }}>{d.content.summary}</div>
                          </div>
                        </div>
                      ))}
                      {result.matchedWeb.map(w => (
                        <div key={w.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, background: "rgba(52,211,153,.05)", border: "1px solid rgba(52,211,153,.18)", borderRadius: 9, padding: "10px 14px" }}>
                          <span style={{ fontSize: 20 }}>🌐</span>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 600, color: "#6ee7b7", marginBottom: 3 }}>{w.source}</div>
                            <div style={{ fontSize: 10, color: "#64748b", fontFamily: "'JetBrains Mono', monospace" }}>{w.domain} · web</div>
                            <div style={{ fontSize: 11, color: "#475569", marginTop: 5, lineHeight: 1.5 }}>{w.text}</div>
                          </div>
                        </div>
                      ))}
                      {result.webBlocked && (
                        <div style={{ fontSize: 11, color: "#34d399", background: "rgba(52,211,153,.06)", border: "1px solid rgba(52,211,153,.2)", borderRadius: 9, padding: "10px 14px" }}>
                          🔒 Web search was skipped — Privacy Mode is ON. All answers sourced from local documents only.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Privacy note */}
                {result.webBlocked && (
                  <div style={{ background: "rgba(52,211,153,.05)", border: "1px solid rgba(52,211,153,.18)", borderRadius: 10, padding: "11px 14px", fontSize: 11, color: "#6ee7b7", lineHeight: 1.65 }}>
                    🔒 <strong>Local Only Mode.</strong> The agent answered entirely from your private documents using <code style={{ fontFamily: "'JetBrains Mono', monospace" }}>encoderfile</code> embeddings and <code style={{ fontFamily: "'JetBrains Mono', monospace" }}>llamafile</code> inference. No data left your device. Toggle to "Web Enabled" to allow <code style={{ fontFamily: "'JetBrains Mono', monospace" }}>mcpd</code> to route queries to the public internet when local knowledge is insufficient.
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* ── RIGHT SIDEBAR ──────────────────────────────────────────────────── */}
        <aside style={{
          width: 236, flexShrink: 0, borderLeft: "1px solid rgba(255,255,255,.05)",
          background: "#060a14", display: "flex", flexDirection: "column",
          overflowY: "auto", padding: "18px 14px", gap: 16,
        }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase" }}>Integrity Analysis</div>

          {/* Trust score */}
          <div style={{ background: "rgba(10,15,28,.6)", border: "1px solid rgba(255,255,255,.06)", borderRadius: 14, padding: "18px 14px", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 14 }}>Trust Score</div>
            <div style={{ position: "relative", width: 108, height: 108 }}>
              <svg width="108" height="108" style={{ transform: "rotate(-90deg)" }}>
                <circle cx="54" cy="54" r="46" fill="transparent" stroke="rgba(255,255,255,.04)" strokeWidth="8" />
                <circle cx="54" cy="54" r="46" fill="transparent"
                  stroke={sc} strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 46}`}
                  strokeDashoffset={result && animateScore ? `${2 * Math.PI * 46 * (1 - displayScore / 100)}` : `${2 * Math.PI * 46}`}
                  strokeLinecap="round"
                  style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(.4,0,.2,1), stroke .4s" }}
                />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: 28, fontWeight: 900, color: "#e2e8f0", fontFamily: "'JetBrains Mono', monospace" }}>
                  {result && animateScore ? <AnimatedScore score={displayScore} animate={animateScore} /> : "--"}
                </span>
                {result && <span style={{ fontSize: 10, color: sc, fontWeight: 700 }}>%</span>}
              </div>
            </div>
            {result && (
              <div className="fade-up" style={{ marginTop: 14, width: "100%", display: "flex", flexDirection: "column", gap: 7 }}>
                <div style={{ height: 5, background: "rgba(255,255,255,.05)", borderRadius: 99, overflow: "hidden" }}>
                  <div style={{ height: "100%", background: sc, borderRadius: 99, width: `${displayScore}%`, transition: "width 1.4s cubic-bezier(.4,0,.2,1)" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  <div style={{ background: "rgba(99,102,241,.08)", borderRadius: 7, padding: "7px 9px" }}>
                    <div style={{ fontSize: 8, color: "#3d4a6b", textTransform: "uppercase", letterSpacing: ".06em" }}>Sources</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#a5b4fc", marginTop: 2 }}>{result.matchedDocs.length}L + {result.matchedWeb.length}W</div>
                  </div>
                  <div style={{ background: result.contradictions.length ? "rgba(251,191,36,.08)" : "rgba(52,211,153,.08)", borderRadius: 7, padding: "7px 9px" }}>
                    <div style={{ fontSize: 8, color: "#3d4a6b", textTransform: "uppercase", letterSpacing: ".06em" }}>Conflicts</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: result.contradictions.length ? "#fbbf24" : "#34d399", marginTop: 2 }}>{result.contradictions.length}</div>
                  </div>
                </div>
                <div style={{ background: confColor(result.confidence) + "18", border: `1px solid ${confColor(result.confidence)}30`, borderRadius: 7, padding: "7px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 9, color: "#3d4a6b", textTransform: "uppercase", letterSpacing: ".05em" }}>Confidence</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: confColor(result.confidence) }}>{result.confidence}</span>
                </div>
              </div>
            )}
          </div>

          {/* Pipeline status */}
          <div style={{ background: "rgba(10,15,28,.5)", border: "1px solid rgba(255,255,255,.05)", borderRadius: 12, padding: "12px 12px" }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 10 }}>Pipeline status</div>
            {PIPELINE_STEPS.map(s => {
              const st = trailStatus[s.id];
              const blocked = s.id === "web" && privacyMode;
              return (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 7, padding: "4px 0" }}>
                  <span style={{ fontSize: 12 }}>{blocked ? "🔒" : s.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 9, fontFamily: "'JetBrains Mono', monospace", color: st === "done" ? (blocked ? "#374151" : "#34d399") : st === "active" ? "#a5b4fc" : "#1e293b", fontWeight: st === "active" ? 700 : 400 }}>
                      {blocked ? "web.skipped" : s.label}
                    </div>
                  </div>
                  {st === "done" && <span style={{ fontSize: 10, color: blocked ? "#374151" : "#34d399" }}>{blocked ? "—" : "✓"}</span>}
                  {st === "active" && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#818cf8", animation: "pulse 1s infinite" }} />}
                </div>
              );
            })}
          </div>

          {/* Stack reference */}
          <div style={{ background: "rgba(10,15,28,.5)", border: "1px solid rgba(255,255,255,.05)", borderRadius: 12, padding: "12px 12px" }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 10 }}>Stack</div>
            {TECH_STACK.map(t => (
              <div key={t.name} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: t.color, fontWeight: 600, marginBottom: 2 }}>{t.name}</div>
                <div style={{ fontSize: 10, color: "#1e293b", lineHeight: 1.4 }}>{t.desc}</div>
              </div>
            ))}
          </div>

          {/* Advantages over basic RAG */}
          <div style={{ background: "rgba(10,15,28,.5)", border: "1px solid rgba(255,255,255,.05)", borderRadius: 12, padding: "12px 12px" }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: "#3d4a6b", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 10 }}>LocalMind vs RAG</div>
            {[
              ["🔒", "Local-first privacy"],
              ["🧠", "Gap-aware routing"],
              ["⚡", "Contradiction detection"],
              ["📊", "Trust scoring"],
              ["🔗", "MCP-native routing"],
              ["🎨", "Source provenance"],
            ].map(([icon, label]) => (
              <div key={label} style={{ display: "flex", gap: 7, padding: "3px 0", alignItems: "center" }}>
                <span style={{ fontSize: 11 }}>{icon}</span>
                <span style={{ fontSize: 10, color: "#3d4a6b" }}>{label}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
