import { useNavigate } from "react-router";
import { useState, useCallback, useRef, useEffect } from "react";
import { GripHorizontal, ArrowRight } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
interface CardData {
  id: string;
  word: string;
  font: "inter" | "serif";
  x: number;
  y: number;
}

const HANDLE_H = 36;
const PORT_COLOR = "#22c55e";
const TEAL = "#008080";

// Port definitions per card
const PORTS: Record<string, { left: string[]; right: string[] }> = {
  connect: { left: ["Your", "Power"], right: ["Your", "Power"] },
  your: { left: ["Connect", "Power"], right: ["Connect", "Power"] },
  power: { left: ["Connect", "Your"], right: ["Connect", "Your"] },
};

// 3 canonical edges (right port → left port)
const EDGE_DEFS = [
  { from: "connect", fromIdx: 0, to: "your", toIdx: 0 },
  { from: "your", fromIdx: 1, to: "power", toIdx: 1 },
  { from: "connect", fromIdx: 1, to: "power", toIdx: 0 },
];

// Active port ↔ edge mapping (only ports that CAN be wired)
const PORT_TO_EDGE: Record<string, number> = {
  "connect-r-0": 0, "your-l-0": 0,
  "your-r-1": 1, "power-l-1": 1,
  "connect-r-1": 2, "power-l-0": 2,
};

// Valid partner for each active port
const PORT_PARTNER: Record<string, string> = {
  "connect-r-0": "your-l-0", "your-l-0": "connect-r-0",
  "your-r-1": "power-l-1", "power-l-1": "your-r-1",
  "connect-r-1": "power-l-0", "power-l-0": "connect-r-1",
};

// ─── CSS animations ───────────────────────────────────────────
const HERO_STYLES = `
@keyframes heroFadeInUp {
  from { opacity: 0; transform: translateY(18px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes portPulse {
  0%, 100% { box-shadow: 0 0 4px #00808066; }
  50%      { box-shadow: 0 0 14px #008080cc; }
}
@keyframes targetBreathe {
  0%, 100% { transform: scale(1); }
  50%      { transform: scale(1.35); }
}
@keyframes edgeFlash {
  0%   { opacity: 1; stroke-width: 4; }
  100% { opacity: 0.65; stroke-width: 2; }
}
`;

// ─── Helpers ──────────────────────────────────────────────────
function getPortPosition(
  cards: CardData[],
  refs: Record<string, HTMLDivElement | null>,
  portKey: string
) {
  const [cardId, side, idxStr] = portKey.split("-");
  const idx = parseInt(idxStr);
  const card = cards.find((c) => c.id === cardId);
  const el = refs[cardId];
  if (!card || !el) return null;

  const bodyH = el.offsetHeight - HANDLE_H;
  const x = side === "r" ? card.x + el.offsetWidth : card.x;
  const y = card.y + HANDLE_H + (bodyH * (idx + 1)) / 3;
  return { x, y };
}

// ─── Hero Section ─────────────────────────────────────────────
function HeroSection() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLDivElement>(null);
  const cardBodyRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const cardsRef = useRef<CardData[]>([]);

  const [cards, setCards] = useState<CardData[]>([
    { id: "connect", word: "CONNECT", font: "inter", x: -9999, y: -9999 },
    { id: "your", word: "YOUR", font: "serif", x: -9999, y: -9999 },
    { id: "power", word: "POWER", font: "inter", x: -9999, y: -9999 },
  ]);
  cardsRef.current = cards;

  const [ready, setReady] = useState(false);

  // ── Wiring state ──
  const [connectedEdges, setConnectedEdges] = useState<Set<number>>(new Set());
  const [wiringFrom, setWiringFrom] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [justConnected, setJustConnected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  // ── Drag state ──
  const draggingRef = useRef<{
    id: string;
    mx: number;
    my: number;
    ox: number;
    oy: number;
  } | null>(null);

  // ─── Initialize layout ───
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const doLayout = () => {
      const rect = canvas.getBoundingClientRect();
      const sizes: Record<string, { w: number; h: number }> = {};
      for (const id of ["connect", "your", "power"]) {
        const el = cardBodyRefs.current[id];
        if (el) sizes[id] = { w: el.offsetWidth, h: el.offsetHeight };
      }

      const gap = Math.max(20, Math.min(56, rect.width * 0.025));
      const totalW =
        (sizes.connect?.w || 400) +
        (sizes.your?.w || 280) +
        (sizes.power?.w || 340) +
        gap * 2;
      let startX = Math.max(8, (rect.width - totalW) / 2);

      const updates: Record<string, { x: number; y: number }> = {};
      for (const id of ["connect", "your", "power"]) {
        const s = sizes[id] || { w: 400, h: 200 };
        updates[id] = { x: startX, y: (rect.height - s.h) / 2 };
        startX += s.w + gap;
      }

      setCards((prev) =>
        prev.map((c) => ({
          ...c,
          x: updates[c.id]?.x ?? 0,
          y: updates[c.id]?.y ?? 0,
        }))
      );
      setTimeout(() => setReady(true), 60);
    };

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(doLayout));
    } else {
      setTimeout(doLayout, 300);
    }
  }, []);

  // Show hint after cards appear
  useEffect(() => {
    if (ready) {
      const t = setTimeout(() => setShowHint(true), 1400);
      return () => clearTimeout(t);
    }
  }, [ready]);

  // Hide hint after first connection
  useEffect(() => {
    if (connectedEdges.size > 0) setShowHint(false);
  }, [connectedEdges.size]);

  // ─── Card dragging ───
  const startDrag = useCallback(
    (id: string, clientX: number, clientY: number) => {
      const card = cardsRef.current.find((c) => c.id === id);
      if (!card) return;
      draggingRef.current = { id, mx: clientX, my: clientY, ox: card.x, oy: card.y };
      setWiringFrom(null); // cancel any active wiring
    },
    []
  );

  useEffect(() => {
    const onMove = (cx: number, cy: number) => {
      if (!draggingRef.current) return;
      const { id, mx, my, ox, oy } = draggingRef.current;
      setCards((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, x: ox + (cx - mx), y: oy + (cy - my) } : c
        )
      );
    };
    const onMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) onMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onEnd = () => { draggingRef.current = null; };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, []);

  // ─── Wiring mouse tracking ───
  useEffect(() => {
    if (!wiringFrom) return;
    const onMove = (cx: number, cy: number) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMousePos({ x: cx - rect.left, y: cy - rect.top });
    };
    const onMM = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const onTM = (e: TouchEvent) => {
      if (e.touches.length > 0) onMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    window.addEventListener("mousemove", onMM);
    window.addEventListener("touchmove", onTM, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMM);
      window.removeEventListener("touchmove", onTM);
    };
  }, [wiringFrom]);

  // Cancel wiring on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWiringFrom(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ─── Font toggle ───
  const setFont = useCallback((id: string, font: "inter" | "serif") => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, font } : c)));
    requestAnimationFrame(() => setCards((prev) => [...prev]));
  }, []);

  // ─── Port click handler ───
  const handlePortClick = useCallback(
    (e: React.MouseEvent | React.TouchEvent, portKey: string) => {
      e.stopPropagation();
      const edgeIdx = PORT_TO_EDGE[portKey];
      if (edgeIdx === undefined) return; // decorative port

      // Click same port → cancel wiring
      if (wiringFrom === portKey) {
        setWiringFrom(null);
        return;
      }

      // Click connected port → disconnect
      if (connectedEdges.has(edgeIdx)) {
        setConnectedEdges((prev) => {
          const next = new Set(prev);
          next.delete(edgeIdx);
          return next;
        });
        setWiringFrom(null);
        return;
      }

      // Not wiring → start
      if (!wiringFrom) {
        setWiringFrom(portKey);
        return;
      }

      // Wiring → check if valid partner
      if (PORT_PARTNER[wiringFrom] === portKey) {
        setConnectedEdges((prev) => new Set([...prev, edgeIdx]));
        setJustConnected(edgeIdx);
        setTimeout(() => setJustConnected(null), 600);
        setWiringFrom(null);
        return;
      }

      // Wrong target → restart wiring from this port
      setWiringFrom(portKey);
    },
    [wiringFrom, connectedEdges]
  );

  // Cancel wiring on canvas click
  const handleCanvasClick = useCallback(() => {
    if (wiringFrom) setWiringFrom(null);
  }, [wiringFrom]);

  // ─── Port visual state ───
  function getPortState(portKey: string): "disconnected" | "wiring" | "target" | "connected" | "inactive" {
    const edgeIdx = PORT_TO_EDGE[portKey];
    if (edgeIdx === undefined) return "inactive"; // decorative
    if (connectedEdges.has(edgeIdx)) return "connected";
    if (wiringFrom === portKey) return "wiring";
    if (wiringFrom && PORT_PARTNER[wiringFrom] === portKey) return "target";
    return "disconnected";
  }

  function getPortStyle(state: string) {
    switch (state) {
      case "connected":
        return { borderColor: PORT_COLOR, background: PORT_COLOR, boxShadow: `0 0 6px ${PORT_COLOR}88` };
      case "wiring":
        return { borderColor: TEAL, background: TEAL, animation: "portPulse 1s ease-in-out infinite" };
      case "target":
        return { borderColor: TEAL, background: "transparent", animation: "targetBreathe 1.2s ease-in-out infinite" };
      case "disconnected":
        return { borderColor: "#6b7280", background: "transparent" };
      default: // inactive
        return { borderColor: "#374151", background: "transparent", opacity: 0.35 };
    }
  }

  // ─── Compute connected edge paths ───
  function computeEdgePath(defIdx: number) {
    const def = EDGE_DEFS[defIdx];
    const fromCard = cards.find((c) => c.id === def.from);
    const toCard = cards.find((c) => c.id === def.to);
    const fromEl = cardBodyRefs.current[def.from];
    const toEl = cardBodyRefs.current[def.to];
    if (!fromCard || !toCard || !fromEl || !toEl) return null;

    const fromW = fromEl.offsetWidth;
    const fromBodyH = fromEl.offsetHeight - HANDLE_H;
    const toBodyH = toEl.offsetHeight - HANDLE_H;

    const sx = fromCard.x + fromW;
    const sy = fromCard.y + HANDLE_H + (fromBodyH * (def.fromIdx + 1)) / 3;
    const tx = toCard.x;
    const ty = toCard.y + HANDLE_H + (toBodyH * (def.toIdx + 1)) / 3;

    const dist = Math.max(60, Math.abs(tx - sx) * 0.45);
    return `M ${sx} ${sy} C ${sx + dist} ${sy}, ${tx - dist} ${ty}, ${tx} ${ty}`;
  }

  // ─── Temp wiring edge ───
  function computeTempEdge() {
    if (!wiringFrom) return null;
    const from = getPortPosition(cards, cardBodyRefs.current, wiringFrom);
    if (!from) return null;

    const side = wiringFrom.split("-")[1]; // 'l' or 'r'
    const sign = side === "r" ? 1 : -1;
    const dist = Math.max(50, Math.abs(mousePos.x - from.x) * 0.35);
    return `M ${from.x} ${from.y} C ${from.x + sign * dist} ${from.y}, ${mousePos.x} ${mousePos.y}, ${mousePos.x} ${mousePos.y}`;
  }

  const tempEdge = computeTempEdge();

  return (
    <section className="relative min-h-screen flex flex-col items-center">
      <style>{HERO_STYLES}</style>

      {/* ── NEXUS PC header ── */}
      <p
        className="mt-6 md:mt-10 text-center text-gray-400 z-20 relative"
        style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 600,
          fontSize: "clamp(14px, 1.4vw, 20px)",
          letterSpacing: "6px",
          textTransform: "uppercase",
          opacity: 0,
          animation: "heroFadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) 0.15s forwards",
        }}
      >
        NEXUS PC
      </p>

      {/* ── Card + Edge canvas ── */}
      <div
        ref={canvasRef}
        className="flex-1 w-full relative"
        onClick={handleCanvasClick}
        style={{
          opacity: ready ? 1 : 0,
          transition: "opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1)",
          cursor: wiringFrom ? "crosshair" : undefined,
        }}
      >
        {/* SVG edges */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 5 }}
        >
          {/* Connected edges */}
          {EDGE_DEFS.map((_, idx) => {
            if (!connectedEdges.has(idx)) return null;
            const d = computeEdgePath(idx);
            if (!d) return null;
            const isFlash = justConnected === idx;
            return (
              <g key={idx}>
                <path d={d} fill="none" stroke={PORT_COLOR} strokeWidth={6} opacity={0.12} />
                <path
                  d={d}
                  fill="none"
                  stroke={PORT_COLOR}
                  strokeWidth={2}
                  opacity={0.65}
                  style={isFlash ? { animation: "edgeFlash 0.6s ease-out forwards" } : undefined}
                />
              </g>
            );
          })}

          {/* Temp wiring edge */}
          {tempEdge && (
            <path
              d={tempEdge}
              fill="none"
              stroke={TEAL}
              strokeWidth={2}
              opacity={0.55}
              strokeDasharray="8 5"
            />
          )}
        </svg>

        {/* ── Draggable word cards ── */}
        {cards.map((card) => {
          const ports = PORTS[card.id];
          const bodyEl = cardBodyRefs.current[card.id];
          const bodyH = bodyEl ? bodyEl.offsetHeight - HANDLE_H : 160;

          return (
            <div
              key={card.id}
              className="absolute select-none"
              style={{ left: card.x, top: card.y, zIndex: 10 }}
            >
              <div
                ref={(el) => { cardBodyRefs.current[card.id] = el; }}
                className="rounded-lg border border-gray-700 bg-[#1a1a2e] shadow-2xl relative overflow-visible"
              >
                {/* Drag handle */}
                <div
                  className="flex items-center justify-center h-[36px] border-b border-gray-700/60 bg-gray-800/40 rounded-t-lg cursor-grab active:cursor-grabbing"
                  onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); startDrag(card.id, e.clientX, e.clientY); }}
                  onTouchStart={(e) => { const t = e.touches[0]; startDrag(card.id, t.clientX, t.clientY); }}
                >
                  <GripHorizontal className="w-4 h-4 text-gray-500" />
                </div>

                {/* Typography */}
                <div className="px-4 md:px-6 py-3 md:py-5">
                  <p
                    className="text-white leading-none whitespace-nowrap text-center"
                    style={{
                      fontFamily:
                        card.font === "inter"
                          ? "'Inter', sans-serif"
                          : "'Instrument Serif', serif",
                      fontWeight: card.font === "inter" ? 700 : 400,
                      fontStyle: card.font === "serif" ? "italic" : "normal",
                      fontSize: "clamp(2.5rem, 7vw, 7rem)",
                      letterSpacing: "-0.03em",
                      lineHeight: 1,
                    }}
                  >
                    {card.word}
                  </p>
                </div>

                {/* Font toggle */}
                <div className="flex items-center justify-center gap-1.5 px-4 pb-3">
                  <button
                    onClick={(e) => { e.stopPropagation(); setFont(card.id, "inter"); }}
                    className={`px-2.5 py-0.5 rounded text-[9px] transition-all ${
                      card.font === "inter"
                        ? "bg-teal-900/50 text-teal-300 border border-teal-700/50"
                        : "text-gray-600 hover:text-gray-400"
                    }`}
                    style={{ fontFamily: "'Inter', sans-serif", fontWeight: 700 }}
                  >
                    Inter Bold
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setFont(card.id, "serif"); }}
                    className={`px-2.5 py-0.5 rounded text-[9px] transition-all ${
                      card.font === "serif"
                        ? "bg-teal-900/50 text-teal-300 border border-teal-700/50"
                        : "text-gray-600 hover:text-gray-400"
                    }`}
                    style={{ fontFamily: "'Instrument Serif', serif", fontStyle: "italic" }}
                  >
                    Serif Italic
                  </button>
                </div>

                {/* ── Left ports ── */}
                {ports.left.map((label, i) => {
                  const portKey = `${card.id}-l-${i}`;
                  const state = getPortState(portKey);
                  const isActive = state !== "inactive";
                  const portY = HANDLE_H + (bodyH * (i + 1)) / 3;
                  return (
                    <div
                      key={`l-${i}`}
                      className={`absolute ${isActive ? "cursor-pointer" : ""}`}
                      style={{ left: -6, top: portY - 6 }}
                      onClick={isActive ? (e) => handlePortClick(e, portKey) : undefined}
                    >
                      <div
                        className="w-3 h-3 rounded-full border-2 transition-colors duration-200"
                        style={getPortStyle(state)}
                      />
                      <span
                        className="absolute text-[8px] whitespace-nowrap pointer-events-none"
                        style={{
                          right: "100%",
                          paddingRight: 5,
                          top: 1,
                          color: isActive ? "#9ca3af" : "#374151",
                        }}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}

                {/* ── Right ports ── */}
                {ports.right.map((label, i) => {
                  const portKey = `${card.id}-r-${i}`;
                  const state = getPortState(portKey);
                  const isActive = state !== "inactive";
                  const portY = HANDLE_H + (bodyH * (i + 1)) / 3;
                  return (
                    <div
                      key={`r-${i}`}
                      className={`absolute ${isActive ? "cursor-pointer" : ""}`}
                      style={{ right: -6, top: portY - 6 }}
                      onClick={isActive ? (e) => handlePortClick(e, portKey) : undefined}
                    >
                      <div
                        className="w-3 h-3 rounded-full border-2 transition-colors duration-200"
                        style={getPortStyle(state)}
                      />
                      <span
                        className="absolute text-[8px] whitespace-nowrap pointer-events-none"
                        style={{
                          left: "100%",
                          paddingLeft: 5,
                          top: 1,
                          color: isActive ? "#9ca3af" : "#374151",
                        }}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Wiring hint */}
        {showHint && (
          <div
            className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[11px] text-gray-500 tracking-wide pointer-events-none"
            style={{
              opacity: 0,
              animation: "heroFadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            }}
          >
            <span className="animate-pulse">Click a port to start wiring</span>
          </div>
        )}

        {/* All-connected badge */}
        {connectedEdges.size === 3 && (
          <div
            className="absolute top-4 left-1/2 -translate-x-1/2 text-xs font-medium tracking-wide pointer-events-none"
            style={{
              color: PORT_COLOR,
              opacity: 0,
              animation: "heroFadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards",
            }}
          >
            All nodes connected
          </div>
        )}
      </div>

      {/* ── Start Build Now ── */}
      <div className="pb-10 md:pb-16 z-20 relative">
        <button
          onClick={() => navigate("/sandbox")}
          className="px-8 py-3 rounded-[10px] text-sm font-semibold text-white flex items-center gap-2 transition-all hover:brightness-110 active:scale-[0.98]"
          style={{
            fontFamily: "'Inter', sans-serif",
            backgroundColor: TEAL,
            border: "1px solid #00d3f2",
          }}
        >
          Start Build Now
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}

// ─── Landing Page ─────────────────────────────────────────────
export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-y-auto">
      {/* Grid background */}
      <div
        className="fixed inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,128,128,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(0,128,128,0.4) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10">
        <HeroSection />

        {/* ── Section 2: Tutorial ── */}
        <section className="px-6 md:px-16 py-20">
          <h2 className="text-2xl font-bold text-white mb-2 text-left">Tutorial</h2>
          <p className="text-sm text-gray-400 mb-8 text-left max-w-xl">
            Learn how to build your dream PC using the Nexus node-based configurator. Drag, connect, and validate components in real time.
          </p>
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
            {[
              "Getting Started with Nodes",
              "Adding Components",
              "Connecting Parts",
              "Checking Compatibility",
              "Exporting Your Build",
            ].map((title, i) => (
              <div
                key={i}
                className="shrink-0 w-64 rounded-lg border border-gray-800 bg-gray-900/60 overflow-hidden"
              >
                <div className="w-full h-36 bg-gray-800 flex items-center justify-center">
                  <span className="text-xs text-gray-600">Image Placeholder</span>
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Section 3: About ── */}
        <section className="px-6 md:px-16 py-20">
          <h2 className="text-2xl font-bold text-white mb-4">About Nexus PC</h2>
          <p className="text-sm text-gray-400 leading-relaxed max-w-3xl">
            an All in one site to build PC with big database relevant to entire world, with interactive and easy compability feature through node, and equipped with performance calculator, power estimation and price estimation (in USD)
          </p>
        </section>

        <div className="h-20" />
      </div>
    </div>
  );
}
