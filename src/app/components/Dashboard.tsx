import { memo, useState, useMemo, useRef, useEffect } from "react";
import {
  Info, Zap, DollarSign, Download, BarChart3,
  ChevronRight, ChevronLeft, Gauge, Wifi, ChevronDown, ChevronUp,
  Layers, RotateCcw, X,
} from "lucide-react";
import type { CalculationResult } from "./store";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
} from "recharts";

/* ── Custom scrollbar CSS for the dashboard ── */
const DASHBOARD_SCROLLBAR_CSS = `
.nx-scrollbar {
  -webkit-overflow-scrolling: touch;
  overscroll-behavior: contain;
}
.nx-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.nx-scrollbar::-webkit-scrollbar-track {
  background: rgba(2, 45, 56, 0.5);
  border-radius: 3px;
}
.nx-scrollbar::-webkit-scrollbar-thumb {
  background: linear-gradient(180deg, rgba(0, 195, 232, 0.35), rgba(0, 128, 160, 0.25));
  border-radius: 3px;
  border: 1px solid rgba(0, 195, 232, 0.12);
}
.nx-scrollbar::-webkit-scrollbar-thumb:hover {
  background: linear-gradient(180deg, rgba(0, 195, 232, 0.55), rgba(0, 128, 160, 0.4));
}
.nx-scrollbar::-webkit-scrollbar-thumb:active {
  background: linear-gradient(180deg, rgba(0, 195, 232, 0.7), rgba(0, 128, 160, 0.55));
}
/* Firefox */
.nx-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 195, 232, 0.3) rgba(2, 45, 56, 0.5);
}
`;

export interface NetworkInfo {
  maxSpeedMbps: number;
  connectedBuilds: number;
  routerName: string | null;
}

export interface BuildResult {
  groupId: string;
  name: string;
  category: string;
  result: CalculationResult;
}

interface DashboardProps {
  open: boolean;
  onToggle: () => void;
  buildResults: BuildResult[];
  onExport: () => void;
  networkInfo?: NetworkInfo | null;
  onResetTutorial?: () => void;
  /** Current tutorial step — used to apply shimmer halos on dashboard toggle (4) and export (5) */
  tutorialStep?: number | null;
}

// ── Rich info popover ──
interface RichInfoPopoverProps {
  children: React.ReactNode;
}
function RichInfoPopover({ children }: RichInfoPopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);

  // Recalculate position when opening
  useEffect(() => {
    if (!open || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setPos({
      top: rect.bottom + 6,
      right: window.innerWidth - rect.right,
    });
  }, [open]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node) && btnRef.current && !btnRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="inline-flex items-center justify-center transition-colors hover:opacity-80 shrink-0"
        style={{ color: "var(--nx-text-dim)" }}
      >
        <Info className="w-3.5 h-3.5" />
      </button>

      {open && pos && (
        <div
          ref={ref}
          className="fixed z-[200] rounded-xl"
          style={{
            top: pos.top,
            right: pos.right,
            width: 276,
            background: "linear-gradient(180deg, #05404f, #022d38)",
            border: "1px solid var(--nx-border)",
            boxShadow: "0 12px 40px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.07)",
          }}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </>
  );
}

// ── Build info content ──
function BuildInfoContent() {
  return (
    <div className="p-3 space-y-3 text-[10px] leading-relaxed">
      <div>
        <div className="font-bold text-white mb-1">What is a Build?</div>
        <div style={{ color: "var(--nx-text-secondary)" }}>
          A connected cluster of PC components (motherboard, CPU, RAM, etc.) grouped by cables on the canvas. Each build is scored and priced independently.
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--nx-border)" }} className="pt-2 space-y-1.5">
        <div className="font-semibold text-white">What determines PC use case?</div>
        <div className="flex gap-1.5">
          <span className="font-bold" style={{ color: "#f59e0b" }}>Gaming</span>
          <span style={{ color: "var(--nx-text-secondary)" }}>— Raw GPU power, CPU single-thread speed, fast DDR5 RAM frequency</span>
        </div>
        <div className="flex gap-1.5">
          <span className="font-bold" style={{ color: "#8b5cf6" }}>Workstation</span>
          <span style={{ color: "var(--nx-text-secondary)" }}>— Multi-core CPU throughput, large RAM capacity, GPU compute</span>
        </div>
        <div className="flex gap-1.5">
          <span className="font-bold" style={{ color: "#14b8a6" }}>Daily Use</span>
          <span style={{ color: "var(--nx-text-secondary)" }}>— Power efficiency, balanced CPU/iGPU, quiet operation</span>
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--nx-border)" }} className="pt-2 space-y-1">
        <div className="font-semibold text-white">Power Calculation</div>
        <div style={{ color: "var(--nx-text-secondary)" }}>
          Sum of all component TDP values + ~15% system overhead (fans, chipset, storage controllers, VRM losses).
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--nx-border)" }} className="pt-2 space-y-1">
        <div className="font-semibold text-white">Price Estimate</div>
        <div style={{ color: "var(--nx-text-secondary)" }}>
          Sum of each component's market average retail price at catalog creation time. Bundle deals, promotions, or regional taxes are not included.
        </div>
      </div>
    </div>
  );
}

// ── Internet speed info content ──
function NetworkInfoContent() {
  return (
    <div className="p-3 space-y-3 text-[10px] leading-relaxed">
      <div>
        <div className="font-bold text-white mb-1">How is Speed Estimated?</div>
        <div style={{ color: "var(--nx-text-secondary)" }}>
          The router's rated max bandwidth is divided equally among all connected builds.
        </div>
        <div
          className="mt-2 px-2 py-1.5 rounded-lg text-[9px] font-mono"
          style={{ background: "rgba(0,128,128,0.12)", color: "var(--nx-accent-bright)", border: "1px solid rgba(0,128,128,0.2)" }}
        >
          1000 Mbps router ÷ 4 builds = 250 Mbps per build
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--nx-border)" }} className="pt-2 space-y-1.5">
        <div className="font-semibold text-white">Speed Tiers</div>
        <div className="flex gap-1.5 items-center">
          <span className="font-bold" style={{ color: "#22c55e" }}>200+ Mbps</span>
          <span style={{ color: "var(--nx-text-secondary)" }}>4K streaming, cloud gaming, fast uploads</span>
        </div>
        <div className="flex gap-1.5 items-center">
          <span className="font-bold" style={{ color: "#f59e0b" }}>50–200</span>
          <span style={{ color: "var(--nx-text-secondary)" }}>Video calls, large file transfers</span>
        </div>
        <div className="flex gap-1.5 items-center">
          <span className="font-bold" style={{ color: "#3b82f6" }}>&lt;50</span>
          <span style={{ color: "var(--nx-text-secondary)" }}>Browsing, email, HD streaming</span>
        </div>
      </div>
      <div style={{ borderTop: "1px solid var(--nx-border)" }} className="pt-2">
        <div style={{ color: "var(--nx-text-dim)" }}>
          Real-world speeds depend on your ISP plan, network congestion, and WiFi signal strength.
        </div>
      </div>
    </div>
  );
}

const speedTiers = [
  { label: "4K Streaming", minMbps: 201, maxMbps: 1000, color: "#22c55e" },
  { label: "Heavy Work", minMbps: 51, maxMbps: 200, color: "#f59e0b" },
  { label: "Light Work", minMbps: 0, maxMbps: 50, color: "#3b82f6" },
];

function SpeedTierBar({ label, minMbps, maxMbps, color, active, perBuildSpeed }: {
  label: string; minMbps: number; maxMbps: number; color: string; active: boolean; perBuildSpeed: number;
}) {
  const fillPercent = active
    ? Math.min(100, Math.max(0, ((perBuildSpeed - minMbps) / (maxMbps - minMbps)) * 100))
    : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px]">
        <span className={active ? "text-[var(--nx-text-secondary)]" : "text-[var(--nx-text-dim)]"}>{label}</span>
        <span className={`font-mono ${active ? "text-white" : "text-[var(--nx-text-dim)]"}`}>
          {minMbps > 0 ? `${minMbps}-${maxMbps}` : `<${maxMbps}`} Mbps
        </span>
      </div>
      <div className="w-full bg-[var(--nx-card-solid)] rounded-full h-2 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: active ? `${Math.max(fillPercent, 15)}%` : "0%",
            background: color,
            opacity: active ? 1 : 0.2,
          }}
        />
      </div>
    </div>
  );
}

// Category badge colors
const CATEGORY_COLORS: Record<string, string> = {
  Gaming: "#f59e0b",
  Workstation: "#8b5cf6",
  "Daily Use": "#14b8a6",
};

// Distinct colors for up to 8 builds in the comparison radar
const COMPARISON_COLORS = [
  "#00c3e8", "#f59e0b", "#a855f7", "#22c55e", "#ef4444", "#ec4899", "#06b6d4", "#84cc16",
];

// ── 5-tier class system for radar axes (20/40/60/80/100) ──
// Gaming: pure raw performance score
function classifyGaming(rawScore: number): number {
  if (rawScore >= 80) return 100;
  if (rawScore >= 60) return 80;
  if (rawScore >= 40) return 60;
  if (rawScore >= 20) return 40;
  return 20;
}
// Daily: power efficiency — lower wattage = better
function classifyDaily(totalWattage: number): number {
  if (totalWattage < 200) return 100;
  if (totalWattage < 600) return 80;
  if (totalWattage < 1000) return 60;
  if (totalWattage < 1400) return 40;
  return 20;
}
// Work: price-to-performance — lower total price = better value
function classifyWork(rawWorkScore: number, totalPrice: number): number {
  if (totalPrice < 2000) return 100;
  if (totalPrice < 3000) return 80;
  if (totalPrice < 4000) return 60;
  if (totalPrice <= 5000) return 40;
  return 20;
}
// Combine all three into a classified performance object
function classifyPerformance(
  rawPerf: { gaming: number; workstation: number; daily: number },
  totalWattage: number,
  totalPrice: number,
): { gaming: number; workstation: number; daily: number } {
  return {
    gaming: classifyGaming(rawPerf.gaming),
    workstation: classifyWork(rawPerf.workstation, totalPrice),
    daily: classifyDaily(totalWattage),
  };
}

// ── Animated Score Ring (SVG) ──
function ScoreRing({ score, size = 100 }: { score: number; size?: number }) {
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(100, Math.max(0, score));
  const offset = circumference - (pct / 100) * circumference;
  const center = size / 2;

  // Color based on score
  const color = score >= 70 ? "#22c55e" : score >= 40 ? "#f59e0b" : "#ef4444";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Track */}
        <circle
          cx={center} cy={center} r={radius}
          fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={strokeWidth}
        />
        {/* Active arc */}
        <circle
          cx={center} cy={center} r={radius}
          fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease-out, stroke 0.5s ease" }}
        />
        {/* Glow overlay */}
        <circle
          cx={center} cy={center} r={radius}
          fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease-out", filter: `blur(4px)`, opacity: 0.4 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-black tabular-nums text-white">{score}</span>
        <span className="text-[8px] uppercase tracking-widest" style={{ color: "#5eead4" }}>Score</span>
      </div>
    </div>
  );
}

// ── Mini Radar Chart ──
const RADAR_FILL_COLORS: Record<string, string> = {
  Gaming: "rgba(245,158,11,0.35)",
  Workstation: "rgba(139,92,246,0.35)",
  "Daily Use": "rgba(20,184,166,0.35)",
};
const RADAR_STROKE_COLORS: Record<string, string> = {
  Gaming: "#f59e0b",
  Workstation: "#8b5cf6",
  "Daily Use": "#14b8a6",
};

function PerformanceRadar({ performance, buildCategory }: { performance: { gaming: number; workstation: number; daily: number }; buildCategory: string }) {
  const data = [
    { axis: "Gaming", value: performance.gaming },
    { axis: "Work", value: performance.workstation },
    { axis: "Daily", value: performance.daily },
  ];
  const strokeColor = RADAR_STROKE_COLORS[buildCategory] || "#00c3e8";
  const fillColor = RADAR_FILL_COLORS[buildCategory] || "rgba(0,195,232,0.25)";

  return (
    <div style={{ width: "100%", height: 190 }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
          <PolarGrid stroke="rgba(255,255,255,0.18)" />
          <PolarAngleAxis
            dataKey="axis"
            tick={{ fill: "#ffffff", fontSize: 11, fontWeight: 700 }}
          />
          <Radar
            dataKey="value"
            stroke={strokeColor}
            fill={fillColor}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Comparison Card — overlapped multi-build radar + table ──
function ComparisonCard({ builds }: { builds: BuildResult[] }) {
  const [expanded, setExpanded] = useState(true);

  // Build merged radar data: each axis has one key per build (using classified values)
  const radarData = useMemo(() => {
    const classifiedBuilds = builds.map((b) =>
      classifyPerformance(b.result.performance, b.result.total_wattage, b.result.total_price_usd)
    );
    const axes = [
      { axis: "Gaming", key: "gaming" as const },
      { axis: "Work", key: "workstation" as const },
      { axis: "Daily", key: "daily" as const },
    ];
    return axes.map(({ axis, key }) => {
      const point: Record<string, any> = { axis };
      classifiedBuilds.forEach((cb, i) => {
        point[`build_${i}`] = cb[key];
      });
      return point;
    });
  }, [builds]);

  return (
    <div
      className="overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #05404f, #022d38)",
        border: "1px solid var(--nx-border)",
        borderRadius: 10,
        boxShadow: "0 4px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(0,0,0,0.2)",
      }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2.5 transition-colors"
        style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(0,0,0,0.1))" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(0,0,0,0.1))"; }}
      >
        <BarChart3 className="w-3.5 h-3.5" style={{ color: "var(--nx-accent-bright)" }} />
        <span className="text-[10px] font-semibold text-white uppercase tracking-wider flex-1 text-left">
          Comparison ({builds.length} builds)
        </span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-[var(--nx-text-faint)]" /> : <ChevronDown className="w-3.5 h-3.5 text-[var(--nx-text-faint)]" />}
      </button>

      {expanded && (
        <div className="px-3 pb-3" style={{ borderTop: "1px solid var(--nx-border)" }}>
          {/* Overlapped Radar */}
          <div style={{ width: "100%", height: 210 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.18)" />
                <PolarAngleAxis
                  dataKey="axis"
                  tick={{ fill: "#ffffff", fontSize: 11, fontWeight: 700 }}
                />
                {builds.map((b, i) => {
                  const color = COMPARISON_COLORS[i % COMPARISON_COLORS.length];
                  return (
                    <Radar
                      key={b.groupId}
                      name={b.name}
                      dataKey={`build_${i}`}
                      stroke={color}
                      fill={color}
                      fillOpacity={0.08}
                      strokeWidth={2}
                    />
                  );
                })}
                <Tooltip
                  contentStyle={{
                    background: "rgba(3,55,68,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    fontSize: 10,
                    color: "#fff",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                  }}
                  formatter={(value: number, name: string) => {
                    const idx = parseInt(name.replace("build_", ""), 10);
                    const label = builds[idx]?.name || name;
                    return [`${value}%`, label];
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Legend dots */}
          <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3 justify-center">
            {builds.map((b, i) => (
              <div key={b.groupId} className="flex items-center gap-1 text-[9px]">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ background: COMPARISON_COLORS[i % COMPARISON_COLORS.length] }} />
                <span className="text-white truncate" style={{ maxWidth: 80 }}>{b.name}</span>
              </div>
            ))}
          </div>

          {/* Comparison table */}
          <div
            className="rounded-lg overflow-hidden"
            style={{ border: "1px solid var(--nx-border)" }}
          >
            {/* Table header */}
            <div
              className="grid grid-cols-[1fr_70px_80px] gap-1 px-2 py-1.5 text-[9px] font-semibold uppercase tracking-wider"
              style={{ background: "rgba(0,0,0,0.25)", color: "var(--nx-text-faint)" }}
            >
              <span>Build</span>
              <span className="text-right">Power</span>
              <span className="text-right">Price</span>
            </div>
            {/* Table rows */}
            {builds.map((b, i) => (
              <div
                key={b.groupId}
                className="grid grid-cols-[1fr_70px_80px] gap-1 px-2 py-1.5 text-[10px] items-center"
                style={{
                  borderTop: "1px solid var(--nx-border)",
                  background: i % 2 === 0 ? "rgba(0,0,0,0.08)" : "transparent",
                }}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: COMPARISON_COLORS[i % COMPARISON_COLORS.length] }} />
                  <span className="text-white truncate">{b.name}</span>
                </div>
                <span className="text-right font-mono text-amber-400">{b.result.total_wattage}W</span>
                <span className="text-right font-mono text-emerald-400">${b.result.total_price_usd.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Cost Breakdown Donut ──
const COST_CATEGORY_COLORS: Record<string, string> = {
  cpu: "#f59e0b",
  motherboard: "#3b82f6",
  gpu: "#ef4444",
  ram: "#22c55e",
  storage: "#8b5cf6",
  psu: "#f97316",
  case: "#06b6d4",
  cpu_cooler: "#14b8a6",
  case_fan: "#6366f1",
  rgb: "#ec4899",
  monitor: "#a855f7",
  keyboard: "#84cc16",
  mouse: "#64748b",
  router: "#0ea5e9",
};

const COST_CATEGORY_LABELS: Record<string, string> = {
  cpu: "CPU", motherboard: "Mobo", gpu: "GPU", ram: "RAM", storage: "Storage",
  psu: "PSU", case: "Case", cpu_cooler: "Cooler", case_fan: "Fan", rgb: "RGB",
  monitor: "Monitor", keyboard: "KB", mouse: "Mouse", router: "Router",
};

function CostDonut({ result }: { result: CalculationResult }) {
  const comps = result.resolved_components;
  if (!comps || comps.length === 0) return null;

  // Aggregate by category
  const byCat: Record<string, number> = {};
  comps.forEach((c) => {
    byCat[c.category] = (byCat[c.category] || 0) + c.price_usd;
  });

  const data = Object.entries(byCat)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, value]) => ({
      name: COST_CATEGORY_LABELS[cat] || cat,
      value,
      color: COST_CATEGORY_COLORS[cat] || "#6b7280",
    }));

  if (data.length === 0) return null;

  return (
    <div>
      <div className="text-[10px] font-semibold text-white mb-1 flex items-center gap-1">
        <DollarSign className="w-3 h-3 text-emerald-400" /> Cost Breakdown
      </div>
      <div className="flex items-center gap-2">
        <div style={{ width: 90, height: 90 }} className="shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%" cy="50%"
                innerRadius={25}
                outerRadius={40}
                paddingAngle={2}
                strokeWidth={0}
              >
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "rgba(3,55,68,0.95)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  fontSize: 11,
                  color: "#fff",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                }}
                formatter={(value: number) => [`$${value}`, ""]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex-1 space-y-0.5 overflow-hidden">
          {data.slice(0, 5).map((d) => (
            <div key={d.name} className="flex items-center gap-1.5 text-[9px]">
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
              <span className="text-white truncate flex-1">{d.name}</span>
              <span className="text-emerald-400 font-mono shrink-0">${d.value}</span>
            </div>
          ))}
          {data.length > 5 && (
            <div className="text-[8px]" style={{ color: "var(--nx-text-dim)" }}>
              +{data.length - 5} more
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BuildSection({ build, defaultOpen }: { build: BuildResult; defaultOpen: boolean }) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const r = build.result;
  const catColor = CATEGORY_COLORS[build.category] || "#6b7280";
  const classified = useMemo(
    () => classifyPerformance(r.performance, r.total_wattage, r.total_price_usd),
    [r.performance, r.total_wattage, r.total_price_usd],
  );

  return (
    <div
      className="overflow-hidden"
      style={{
        background: "linear-gradient(180deg, #05404f, #022d38)",
        border: "1px solid var(--nx-border)",
        borderRadius: 10,
        boxShadow: "0 4px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(0,0,0,0.2)",
      }}
    >
      {/* Build header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2 transition-colors"
        style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(0,0,0,0.1))" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(0,0,0,0.1))"; }}
      >
        <div className="w-1.5 h-8 rounded-full" style={{ background: catColor }} />
        <div className="flex-1 text-left">
          <div className="text-xs font-semibold text-white flex items-center gap-1.5">
            {build.name}
          </div>
          <div className="text-[10px] text-[var(--nx-text-faint)] flex items-center gap-2">
            {build.category && (
              <span style={{ color: catColor }}>{build.category}</span>
            )}
            <span><span className="text-amber-400">Power:</span> {r.total_wattage}W</span>
            <span>&middot;</span>
            <span className="text-emerald-400">${r.total_price_usd.toLocaleString()}</span>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-3.5 h-3.5 text-[var(--nx-text-faint)]" /> : <ChevronDown className="w-3.5 h-3.5 text-[var(--nx-text-faint)]" />}
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-3" style={{ borderTop: "1px solid var(--nx-border)", boxShadow: "inset 0 2px 6px rgba(0,0,0,0.15)" }}>
          {/* Animated Score Ring */}
          <div className="flex justify-center pt-3">
            <ScoreRing score={r.big_score} size={100} />
          </div>

          {/* Radar chart — Gaming / Workstation / Daily */}
          <PerformanceRadar performance={classified} buildCategory={build.category} />

          {/* Performance value labels */}
          <div className="grid grid-cols-3 gap-1 text-center text-[9px] -mt-2">
            <div>
              <div className="font-bold font-mono text-white">{classified.gaming}</div>
              <div style={{ color: "#f59e0b" }}>Gaming</div>
            </div>
            <div>
              <div className="font-bold font-mono text-white">{classified.workstation}</div>
              <div style={{ color: "#8b5cf6" }}>Work</div>
            </div>
            <div>
              <div className="font-bold font-mono text-white">{classified.daily}</div>
              <div style={{ color: "#14b8a6" }}>Daily</div>
            </div>
          </div>

          {/* Cost Breakdown Donut */}
          <CostDonut result={r} />

          {/* Power + Price row */}
          <div className="flex gap-2">
            <div className="flex-1 flex justify-between items-center text-xs">
              <span className="text-gray-400 flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /> Power</span>
              <span className="font-bold text-amber-400 font-mono">{r.total_wattage}W</span>
            </div>
            <div className="w-px" style={{ background: "var(--nx-border)" }} />
            <div className="flex-1 flex justify-between items-center text-xs">
              <span className="text-gray-400 flex items-center gap-1"><DollarSign className="w-3 h-3 text-emerald-400" /> Price</span>
              <span className="font-bold text-emerald-400 font-mono">${r.total_price_usd.toLocaleString()}</span>
            </div>
          </div>

          {/* Compatibility Issues */}
          {r.compatibility_issues.length > 0 && (
            <div className="bg-red-950/20 border border-red-900/40 rounded p-2">
              <div className="text-[10px] font-semibold text-red-400 mb-1">
                Issues ({r.compatibility_issues.length})
              </div>
              <div className="space-y-1 max-h-28 overflow-y-auto">
                {r.compatibility_issues.map((issue, i) => (
                  <div key={i} className="text-[9px] text-red-300 bg-red-950/30 rounded p-1">
                    <span className="text-red-500 font-bold">[{issue.severity}]</span> {issue.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const Dashboard = memo(function Dashboard({ open, onToggle, buildResults, onExport, networkInfo, onResetTutorial, tutorialStep }: DashboardProps) {
  // Combined totals across all builds
  const totals = useMemo(() => {
    if (buildResults.length === 0) {
      return {
        totalPrice: 0,
        totalWattage: 0,
        avgScore: 0,
        totalIssues: 0,
      };
    }
    const totalPrice = buildResults.reduce((sum, b) => sum + b.result.total_price_usd, 0);
    const totalWattage = buildResults.reduce((sum, b) => sum + b.result.total_wattage, 0);
    const avgScore = Math.round(buildResults.reduce((sum, b) => sum + b.result.big_score, 0) / buildResults.length);
    const totalIssues = buildResults.reduce((sum, b) => sum + b.result.compatibility_issues.length, 0);
    return { totalPrice, totalWattage, avgScore, totalIssues };
  }, [buildResults]);

  const perBuildSpeed = networkInfo && networkInfo.connectedBuilds > 0
    ? Math.round(networkInfo.maxSpeedMbps / networkInfo.connectedBuilds)
    : 0;

  const isDashHaloed = tutorialStep === 4;
  const isExportHaloed = tutorialStep === 5;

  // ── Swipe-right-to-close on mobile ──
  const sidebarRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const el = sidebarRef.current;
    if (!el || !open) return;

    function onTouchStart(e: TouchEvent) {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      swipeStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    }

    function onTouchEnd(e: TouchEvent) {
      if (!swipeStartRef.current || e.changedTouches.length !== 1) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - swipeStartRef.current.x;
      const dy = touch.clientY - swipeStartRef.current.y;
      const dt = Date.now() - swipeStartRef.current.time;
      swipeStartRef.current = null;

      // Swipe right: dx > 60px, mostly horizontal, within 400ms
      if (dx > 60 && Math.abs(dy) < Math.abs(dx) * 0.7 && dt < 400) {
        onToggle();
      }
    }

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [open, onToggle]);

  return (
    <>
      {/* Inject custom scrollbar styles */}
      <style>{DASHBOARD_SCROLLBAR_CSS}</style>

      {/* Toggle button — coral/orange pill with skeuomorphic styling — hidden on mobile when dashboard is open */}
      <button
        onClick={onToggle}
        data-tutorial="dashboard-toggle"
        className={`absolute top-4 right-4 z-30 rounded-xl p-1.5 md:p-2.5 transition-all hover:brightness-110${isDashHaloed ? " nexus-halo" : ""}${open ? " hidden md:block" : ""}`}
        style={{
          background: "linear-gradient(180deg, #e8644a, #c44428)",
          // Let the CSS animation supply box-shadow when haloed
          boxShadow: isDashHaloed
            ? undefined
            : "0 4px 12px rgba(229,89,56,0.3), inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -1px 0 rgba(0,0,0,0.2)",
        }}
        title={open ? "Hide Dashboard (D)" : "Show Dashboard (D)"}
      >
        {open ? <ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4 text-white" /> : <ChevronLeft className="w-3.5 h-3.5 md:w-4 md:h-4 text-white" />}
      </button>

      {/* Sidebar — glassmorphic panel: fullscreen on mobile, 300px sidebar on desktop */}
      <div
        ref={sidebarRef}
        data-tutorial="dashboard-panel"
        className={`absolute top-0 right-0 h-full z-20 transition-transform duration-300 ease-in-out flex flex-col backdrop-blur-xl ${
          open ? "translate-x-0" : "translate-x-full"
        } w-full md:w-[300px]`}
        style={{
          background: "rgba(3, 55, 68, 0.92)",
          borderLeft: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "-4px 0 24px rgba(0,0,0,0.2)",
          touchAction: "pan-y",
        }}
      >
        {/* Mobile close header — only visible on small screens */}
        <div
          className="flex md:hidden items-center justify-between px-4 py-3 shrink-0"
          style={{
            borderBottom: "1px solid var(--nx-border)",
            background: "rgba(2, 45, 56, 0.6)",
          }}
        >
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4" style={{ color: "var(--nx-accent-bright)" }} />
            <span className="text-sm font-bold tracking-[0.7px] uppercase" style={{ color: "var(--nx-text)" }}>
              Dashboard
            </span>
          </div>
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg transition-colors"
            style={{ background: "rgba(255,255,255,0.06)" }}
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        <div className="p-4 space-y-6 flex-1 overflow-y-auto nx-scrollbar" style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}>
          {/* Dashboard heading — desktop only (mobile has the header above) */}
          <div className="hidden md:flex items-center gap-2 h-[36px]">
            <Gauge className="w-4 h-4" style={{ color: "var(--nx-accent-bright)" }} />
            <span className="text-sm font-bold tracking-[0.7px] uppercase" style={{ color: "var(--nx-text)" }}>
              Dashboard
            </span>
          </div>

          {/* Combined Summary (show when multiple builds) */}
          {buildResults.length > 1 && (
            <div className="border rounded-[10px] p-3" style={{ background: "var(--nx-card)", borderColor: "var(--nx-border)" }}>
              <div className="flex items-center gap-2 mb-2">
                <Layers className="w-3.5 h-3.5" style={{ color: "var(--nx-accent-bright)" }} />
                <span className="text-[10px] font-semibold text-white uppercase tracking-wider flex-1">
                  All Builds ({buildResults.length})
                </span>
                {/* Rich info popover for All Builds */}
                <RichInfoPopover>
                  <BuildInfoContent />
                </RichInfoPopover>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center">
                  <div className="text-lg font-black font-mono" style={{ color: "var(--nx-accent-bright)" }}>{totals.avgScore}</div>
                  <div className="text-[8px] text-[var(--nx-text-faint)] uppercase">Avg Score</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-black text-emerald-400 font-mono">${totals.totalPrice.toLocaleString()}</div>
                  <div className="text-[8px] text-[var(--nx-text-faint)] uppercase">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-black text-amber-400 font-mono">{totals.totalWattage}W</div>
                  <div className="text-[8px] text-[var(--nx-text-faint)] uppercase">Power</div>
                </div>
              </div>
              {totals.totalIssues > 0 && (
                <div className="mt-2 text-center text-[10px] text-red-400">
                  {totals.totalIssues} compatibility issue{totals.totalIssues !== 1 ? "s" : ""} across all builds
                </div>
              )}
            </div>
          )}

          {/* Comparison Card — overlapped radar + power/price table (2+ builds) */}
          {buildResults.length > 1 && (
            <ComparisonCard builds={buildResults} />
          )}

          {/* Per-build sections */}
          {buildResults.length > 0 ? (
            <div className="space-y-2">
              {buildResults.map((build, i) => (
                <BuildSection
                  key={build.groupId}
                  build={build}
                  defaultOpen={buildResults.length === 1 || i === 0}
                />
              ))}
            </div>
          ) : (
            <div className="border rounded-[10px] p-4 text-center" style={{ background: "var(--nx-card)", borderColor: "var(--nx-border)" }}>
              <BarChart3 className="w-8 h-8 mx-auto mb-2" style={{ color: "var(--nx-border-subtle)" }} />
              <div className="text-xs" style={{ color: "var(--nx-text-dim)" }}>No builds on canvas</div>
              <div className="text-[10px] mt-1" style={{ color: "var(--nx-text-faint)" }}>
                Add components and connect them to see performance & power stats
              </div>
            </div>
          )}

          {/* Internet Speed Estimation */}
          <div className="border rounded-[10px] p-3" style={{ background: "var(--nx-card)", borderColor: "var(--nx-border)" }}>
            <div className="flex items-center gap-2 mb-3">
              <Wifi className="w-4 h-4" style={{ color: "var(--nx-accent-cyan)" }} />
              <span className="text-xs font-semibold text-white flex-1">Internet Speed</span>
              {/* Rich info popover for Internet Speed */}
              <RichInfoPopover>
                <NetworkInfoContent />
              </RichInfoPopover>
            </div>

            {networkInfo && networkInfo.maxSpeedMbps > 0 ? (
              <>
                <div className="text-center mb-3">
                  <div className="text-3xl font-black font-mono" style={{ color: "var(--nx-accent-cyan)" }}>
                    {perBuildSpeed.toLocaleString()}
                  </div>
                  <div className="text-[10px] uppercase tracking-widest mt-1" style={{ color: "var(--nx-text-faint)" }}>
                    Mbps / Build
                  </div>
                  <div className="text-[9px] mt-0.5" style={{ color: "var(--nx-text-dim)" }}>
                    {networkInfo.routerName} &middot; {networkInfo.connectedBuilds} build{networkInfo.connectedBuilds !== 1 ? "s" : ""} connected
                  </div>
                </div>

                <div className="space-y-2">
                  {speedTiers.map((tier) => (
                    <SpeedTierBar
                      key={tier.label}
                      label={tier.label}
                      minMbps={tier.minMbps}
                      maxMbps={tier.maxMbps}
                      color={tier.color}
                      active={perBuildSpeed >= tier.minMbps}
                      perBuildSpeed={perBuildSpeed}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-3">
                <div className="text-xs" style={{ color: "var(--nx-text-dim)" }}>No router connected</div>
                <div className="text-[10px] mt-1" style={{ color: "var(--nx-text-ghost)" }}>
                  Add a Router/WiFi node and connect it via group network ports
                </div>
              </div>
            )}
          </div>

          {/* Save Build — single button, no header */}
          <button
            onClick={onExport}
            data-tutorial="export-button"
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-semibold text-white transition-all hover:brightness-110${isExportHaloed ? " nexus-halo-outline" : ""}`}
            style={{
              background: "linear-gradient(180deg, #e8644a, #c44428)",
              boxShadow: "0 3px 10px rgba(229,89,56,0.25), inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -1px 0 rgba(0,0,0,0.2)",
            }}
          >
            <Download className="w-4 h-4" />
            Save Build
          </button>
        </div>

        {/* Footer */}
        <div
          className="shrink-0 flex items-center justify-between px-4 py-3 mb-16 md:mb-0"
          style={{
            borderTop: "1px solid var(--nx-border)",
            background: "rgba(2, 45, 56, 0.85)",
          }}
        >
          {/* Left: Reset tutorial */}
          {onResetTutorial && (
            <button
              onClick={onResetTutorial}
              className="flex items-center gap-1 text-[10px] transition-colors hover:opacity-80"
              style={{ color: "var(--nx-text-dim)" }}
              title="Restart tutorial"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Tutorial</span>
            </button>
          )}
          {!onResetTutorial && <div />}

          {/* Right: Credits */}
          <div className="flex items-center gap-1.5 text-[10px]" style={{ color: "var(--nx-text-dim)" }}>
            <span>Renaldy Dermawan</span>
            <span style={{ color: "var(--nx-border-subtle)" }}>&middot;</span>
            <a
              href="https://on.contra.com/GqrWLt"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:opacity-80"
              style={{ color: "var(--nx-accent-bright)" }}
            >
              #FigmaMakeathon
            </a>
          </div>
        </div>
      </div>
    </>
  );
});