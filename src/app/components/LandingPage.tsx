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

// Port definitions per card: labels on left and right sides
const PORTS: Record<string, { left: string[]; right: string[] }> = {
  connect: { left: ["Your", "Power"], right: ["Your", "Power"] },
  your: { left: ["Connect", "Power"], right: ["Connect", "Power"] },
  power: { left: ["Connect", "Your"], right: ["Connect", "Your"] },
};

// Edge wiring: source right port → target left port
const EDGE_DEFS = [
  { from: "connect", fromIdx: 0, to: "your", toIdx: 0 }, // Connect→Your
  { from: "your", fromIdx: 1, to: "power", toIdx: 1 },   // Your→Power
  { from: "connect", fromIdx: 1, to: "power", toIdx: 0 }, // Connect→Power (long curve)
];

// ─── Port color (green = connected) ──────────────────────────
const PORT_COLOR = "#22c55e";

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
  const draggingRef = useRef<{
    id: string;
    mx: number;
    my: number;
    ox: number;
    oy: number;
  } | null>(null);

  // ─── Initialize card positions centered in canvas ───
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

      const gap = Math.max(16, Math.min(48, rect.width * 0.02));
      const totalW =
        (sizes.connect?.w || 400) +
        (sizes.your?.w || 280) +
        (sizes.power?.w || 340) +
        gap * 2;
      let startX = Math.max(8, (rect.width - totalW) / 2);

      const updates: Record<string, { x: number; y: number }> = {};
      for (const id of ["connect", "your", "power"]) {
        const s = sizes[id] || { w: 400, h: 200 };
        updates[id] = {
          x: startX,
          y: (rect.height - s.h) / 2,
        };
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

    // Wait for fonts to load before measuring
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(doLayout));
    } else {
      setTimeout(doLayout, 300);
    }
  }, []);

  // ─── Drag handlers ───
  const startDrag = useCallback(
    (id: string, clientX: number, clientY: number) => {
      const card = cardsRef.current.find((c) => c.id === id);
      if (!card) return;
      draggingRef.current = {
        id,
        mx: clientX,
        my: clientY,
        ox: card.x,
        oy: card.y,
      };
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
      if (e.touches.length > 0)
        onMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onEnd = () => {
      draggingRef.current = null;
    };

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

  // ─── Font toggle (+ extra render for edge recalc) ───
  const setFont = useCallback((id: string, font: "inter" | "serif") => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, font } : c))
    );
    // Force a second render after DOM reflow for correct edge measurements
    requestAnimationFrame(() => setCards((prev) => [...prev]));
  }, []);

  // ─── Compute edge paths ───
  function computeEdges() {
    const paths: { d: string; key: string }[] = [];

    for (const def of EDGE_DEFS) {
      const fromCard = cards.find((c) => c.id === def.from);
      const toCard = cards.find((c) => c.id === def.to);
      const fromEl = cardBodyRefs.current[def.from];
      const toEl = cardBodyRefs.current[def.to];
      if (!fromCard || !toCard || !fromEl || !toEl) continue;

      const fromW = fromEl.offsetWidth;
      const fromH = fromEl.offsetHeight;
      const toH = toEl.offsetHeight;

      const fromBodyH = fromH - HANDLE_H;
      const toBodyH = toH - HANDLE_H;

      // Source: right port
      const sx = fromCard.x + fromW;
      const sy = fromCard.y + HANDLE_H + (fromBodyH * (def.fromIdx + 1)) / 3;

      // Target: left port
      const tx = toCard.x;
      const ty = toCard.y + HANDLE_H + (toBodyH * (def.toIdx + 1)) / 3;

      const dist = Math.max(60, Math.abs(tx - sx) * 0.45);
      const d = `M ${sx} ${sy} C ${sx + dist} ${sy}, ${tx - dist} ${ty}, ${tx} ${ty}`;
      paths.push({ d, key: `${def.from}-${def.to}` });
    }

    return paths;
  }

  const edgePaths = computeEdges();

  return (
    <section className="relative min-h-screen flex flex-col items-center">
      {/* NEXUS PC header */}
      <p
        className="mt-16 md:mt-24 text-center text-white z-20 relative"
        style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 700,
          fontSize: "40px",
          letterSpacing: "-2.4px",
          lineHeight: "96px",
        }}
      >
        NEXUS PC
      </p>

      {/* Card + Edge canvas area */}
      <div
        ref={canvasRef}
        className="flex-1 w-full relative"
        style={{
          opacity: ready ? 1 : 0,
          transition: "opacity 0.6s ease-out",
        }}
      >
        {/* SVG edges layer */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 5 }}
        >
          <defs>
            <filter id="edgeGlow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {edgePaths.map(({ d, key }) => (
            <g key={key}>
              {/* Glow layer */}
              <path
                d={d}
                fill="none"
                stroke={PORT_COLOR}
                strokeWidth={5}
                opacity={0.12}
              />
              {/* Main edge */}
              <path
                d={d}
                fill="none"
                stroke={PORT_COLOR}
                strokeWidth={2}
                opacity={0.65}
              />
            </g>
          ))}
        </svg>

        {/* Draggable word cards */}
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
              {/* Card body */}
              <div
                ref={(el) => {
                  cardBodyRefs.current[card.id] = el;
                }}
                className="rounded-lg border border-gray-700 bg-[#1a1a2e] shadow-2xl relative overflow-visible"
              >
                {/* Drag handle */}
                <div
                  className="flex items-center justify-center h-[36px] border-b border-gray-700/60 bg-gray-800/40 rounded-t-lg cursor-grab active:cursor-grabbing"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    startDrag(card.id, e.clientX, e.clientY);
                  }}
                  onTouchStart={(e) => {
                    const t = e.touches[0];
                    startDrag(card.id, t.clientX, t.clientY);
                  }}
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
                      fontSize: "clamp(36px, 8vw, 128pt)",
                      letterSpacing: "-2.4px",
                      lineHeight: 1,
                    }}
                  >
                    {card.word}
                  </p>
                </div>

                {/* Font toggle */}
                <div className="flex items-center justify-center gap-1.5 px-4 pb-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFont(card.id, "inter");
                    }}
                    className={`px-2.5 py-0.5 rounded text-[9px] transition-all ${
                      card.font === "inter"
                        ? "bg-teal-900/50 text-teal-300 border border-teal-700/50"
                        : "text-gray-600 hover:text-gray-400"
                    }`}
                    style={{
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 700,
                    }}
                  >
                    Inter Bold
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFont(card.id, "serif");
                    }}
                    className={`px-2.5 py-0.5 rounded text-[9px] transition-all ${
                      card.font === "serif"
                        ? "bg-teal-900/50 text-teal-300 border border-teal-700/50"
                        : "text-gray-600 hover:text-gray-400"
                    }`}
                    style={{
                      fontFamily: "'Instrument Serif', serif",
                      fontStyle: "italic",
                    }}
                  >
                    Serif Italic
                  </button>
                </div>

                {/* ── Left ports ── */}
                {ports.left.map((label, i) => {
                  const portY =
                    HANDLE_H + (bodyH * (i + 1)) / 3;
                  return (
                    <div
                      key={`l-${i}`}
                      className="absolute"
                      style={{ left: -6, top: portY - 6 }}
                    >
                      <div
                        className="w-3 h-3 rounded-full border-2"
                        style={{
                          borderColor: PORT_COLOR,
                          background: PORT_COLOR,
                          boxShadow: `0 0 6px ${PORT_COLOR}88`,
                        }}
                      />
                      <span
                        className="absolute text-[8px] text-gray-500 whitespace-nowrap pointer-events-none"
                        style={{ right: "100%", paddingRight: 5, top: 1 }}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}

                {/* ── Right ports ── */}
                {ports.right.map((label, i) => {
                  const portY =
                    HANDLE_H + (bodyH * (i + 1)) / 3;
                  return (
                    <div
                      key={`r-${i}`}
                      className="absolute"
                      style={{ right: -6, top: portY - 6 }}
                    >
                      <div
                        className="w-3 h-3 rounded-full border-2"
                        style={{
                          borderColor: PORT_COLOR,
                          background: PORT_COLOR,
                          boxShadow: `0 0 6px ${PORT_COLOR}88`,
                        }}
                      />
                      <span
                        className="absolute text-[8px] text-gray-500 whitespace-nowrap pointer-events-none"
                        style={{ left: "100%", paddingLeft: 5, top: 1 }}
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
      </div>

      {/* Start Build Now button */}
      <div className="pb-12 md:pb-20 z-20 relative">
        <button
          onClick={() => navigate("/sandbox")}
          className="px-8 py-3 rounded-[10px] text-sm font-semibold text-white flex items-center gap-2 transition-all hover:brightness-110 active:scale-[0.98]"
          style={{
            fontFamily: "'Inter', sans-serif",
            backgroundColor: "#008080",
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
        {/* ═══ HERO SECTION ═══ */}
        <HeroSection />

        {/* ── Section 2: Tutorial ─────────────────────────── */}
        <section className="px-6 md:px-16 py-20">
          <h2 className="text-2xl font-bold text-white mb-2 text-left">Tutorial</h2>
          <p className="text-sm text-gray-400 mb-8 text-left max-w-xl">
            Learn how to build your dream PC using the Nexus node-based configurator. Drag, connect, and validate components in real time.
          </p>

          {/* Horizontally scrollable tutorial cards */}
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
                {/* Image placeholder */}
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

        {/* ── Section 3: About ────────────────────────────── */}
        <section className="px-6 md:px-16 py-20">
          <h2 className="text-2xl font-bold text-white mb-4">About Nexus PC</h2>
          <p className="text-sm text-gray-400 leading-relaxed max-w-3xl">
            an All in one site to build PC with big database relevant to entire world, with interactive and easy compability feature through node, and equipped with performance calculator, power estimation and price estimation (in USD)
          </p>
        </section>

        {/* Footer spacer */}
        <div className="h-20" />
      </div>
    </div>
  );
}
