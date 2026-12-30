import { memo, useState, useMemo, useRef, useEffect } from "react";
import {
  Info, Zap, DollarSign, Download, BarChart3,
  ChevronRight, ChevronLeft, Gauge, Wifi, ChevronDown, ChevronUp,
  Layers, RotateCcw,
} from "lucide-react";
import type { CalculationResult } from "./store";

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

function PerformanceBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px]">
        <span className="text-white">{label}</span>
        <span className="text-white font-mono">{value}%</span>
      </div>
      <div className="w-full bg-[var(--nx-card-solid)] rounded-full h-2 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${value}%`, background: color }}
        />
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

function BuildSection({ build, defaultOpen }: { build: BuildResult; defaultOpen: boolean }) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const r = build.result;
  const catColor = CATEGORY_COLORS[build.category] || "#6b7280";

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
          {/* Big Score */}
          <div className="text-center pt-3">
            <div className="text-4xl font-black tabular-nums text-white">
              {r.big_score}
            </div>
            <div className="text-[9px] uppercase tracking-widest mt-0.5" style={{ color: "#5eead4" }}>Score</div>
          </div>

          {/* Performance bars */}
          <div className="space-y-2">
            <PerformanceBar label="Gaming" value={r.performance.gaming} color="linear-gradient(90deg, #f59e0b, #ef4444)" />
            <PerformanceBar label="Workstation" value={r.performance.workstation} color="linear-gradient(90deg, #6366f1, #8b5cf6)" />
            <PerformanceBar label="Daily Use" value={r.performance.daily} color="linear-gradient(90deg, #14b8a6, #06b6d4)" />
          </div>

          {/* Power */}
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-400 flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /> Power</span>
            <span className="font-bold text-amber-400 font-mono">{r.total_wattage}W</span>
          </div>

          {/* Price */}
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-400 flex items-center gap-1"><DollarSign className="w-3 h-3 text-emerald-400" /> Price</span>
            <span className="font-bold text-emerald-400 font-mono">${r.total_price_usd.toLocaleString()}</span>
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

  return (
    <>
      {/* Inject custom scrollbar styles */}
      <style>{DASHBOARD_SCROLLBAR_CSS}</style>

      {/* Tap-outside overlay to close on mobile */}
      {open && (
        <div
          className="absolute inset-0 z-10 md:hidden"
          onClick={onToggle}
        />
      )}

      {/* Toggle button — coral/orange pill with skeuomorphic styling */}
      <button
        onClick={onToggle}
        data-tutorial="dashboard-toggle"
        className={`absolute top-4 right-4 z-30 rounded-xl p-2.5 transition-all hover:brightness-110${isDashHaloed ? " nexus-halo" : ""}`}
        style={{
          background: "linear-gradient(180deg, #e8644a, #c44428)",
          // Let the CSS animation supply box-shadow when haloed
          boxShadow: isDashHaloed
            ? undefined
            : "0 4px 12px rgba(229,89,56,0.3), inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -1px 0 rgba(0,0,0,0.2)",
        }}
        title={open ? "Hide Dashboard (D)" : "Show Dashboard (D)"}
      >
        {open ? <ChevronRight className="w-4 h-4 text-white" /> : <ChevronLeft className="w-4 h-4 text-white" />}
      </button>

      {/* Sidebar — glassmorphic panel */}
      <div
        data-tutorial="dashboard-panel"
        className={`absolute top-0 right-0 h-full z-20 transition-transform duration-300 ease-in-out flex flex-col backdrop-blur-xl ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        style={{
          width: 300,
          background: "rgba(3, 55, 68, 0.4)",
          borderLeft: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "-4px 0 24px rgba(0,0,0,0.2)",
        }}
      >
        <div className="p-4 space-y-6 flex-1 overflow-y-auto nx-scrollbar">
          {/* Dashboard heading — vertically centered with the toggle button */}
          <div className="flex items-center gap-2 h-[36px]">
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