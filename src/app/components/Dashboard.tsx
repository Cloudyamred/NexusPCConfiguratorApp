import { memo } from "react";
import {
  Info, Zap, DollarSign, Download, BarChart3,
  ChevronRight, ChevronLeft, Gauge, Wifi,
} from "lucide-react";
import type { CalculationResult } from "./store";

export interface NetworkInfo {
  maxSpeedMbps: number;
  connectedBuilds: number;
  routerName: string | null;
}

interface DashboardProps {
  open: boolean;
  onToggle: () => void;
  calcResult: CalculationResult | null;
  onExport: () => void;
  networkInfo?: NetworkInfo | null;
}

function InfoTooltip({ text }: { text: string }) {
  return (
    <div className="group relative inline-flex">
      <Info className="w-3.5 h-3.5 text-gray-500 cursor-help" />
      <div className="hidden group-hover:block absolute left-6 top-0 z-50 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-[10px] text-gray-300 w-52 shadow-xl whitespace-normal">
        {text}
      </div>
    </div>
  );
}

function PerformanceBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px]">
        <span className="text-gray-400">{label}</span>
        <span className="text-white font-mono">{value}%</span>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  );
}

// Internet speed tier bars
const speedTiers = [
  { label: "4K Streaming", minMbps: 201, maxMbps: 1000, color: "#22c55e", icon: "4K" },
  { label: "Heavy Work", minMbps: 51, maxMbps: 200, color: "#f59e0b", icon: "HW" },
  { label: "Light Work", minMbps: 0, maxMbps: 50, color: "#3b82f6", icon: "LW" },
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
        <span className={active ? "text-gray-300" : "text-gray-600"}>{label}</span>
        <span className={`font-mono ${active ? "text-white" : "text-gray-600"}`}>
          {minMbps > 0 ? `${minMbps}-${maxMbps}` : `<${maxMbps}`} Mbps
        </span>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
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

export const Dashboard = memo(function Dashboard({ open, onToggle, calcResult, onExport, networkInfo }: DashboardProps) {
  const r = calcResult ?? {
    total_price_usd: 0,
    total_wattage: 0,
    estimated_voltage: 120,
    performance: { gaming: 0, workstation: 0, daily: 0 },
    big_score: 0,
    compatibility_issues: [],
  };

  const perBuildSpeed = networkInfo && networkInfo.connectedBuilds > 0
    ? Math.round(networkInfo.maxSpeedMbps / networkInfo.connectedBuilds)
    : 0;

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute top-4 right-4 z-30 bg-gray-800 border border-gray-700 rounded-lg p-2 hover:bg-gray-700 transition-colors"
        title={open ? "Hide Dashboard (D)" : "Show Dashboard (D)"}
      >
        {open ? <ChevronRight className="w-4 h-4 text-gray-400" /> : <ChevronLeft className="w-4 h-4 text-gray-400" />}
      </button>

      {/* Sidebar */}
      <div
        className={`absolute top-0 right-0 h-full bg-[#12121f] border-l border-gray-800 z-20 transition-transform duration-300 ease-in-out overflow-y-auto ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        style={{ width: 300 }}
      >
        <div className="p-4 space-y-5">
          <h2 className="text-sm font-bold text-white tracking-wider uppercase flex items-center gap-2">
            <Gauge className="w-4 h-4 text-teal-400" />
            Dashboard
          </h2>

          {/* Performance Calculator */}
          <div className="bg-gray-900/60 border border-gray-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-teal-400" />
              <span className="text-xs font-semibold text-white">Performance Calculator</span>
              <InfoTooltip text="Big score & Graph: the score based on performance compability" />
            </div>

            {/* Big Score */}
            <div className="text-center mb-4">
              <div
                className="text-5xl font-black tabular-nums"
                style={{ color: "#008080" }}
              >
                {r.big_score}
              </div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">Big Score</div>
            </div>

            {/* 3 bars */}
            <div className="space-y-3">
              <PerformanceBar label="Gaming" value={r.performance.gaming} color="linear-gradient(90deg, #f59e0b, #ef4444)" />
              <PerformanceBar label="Workstation" value={r.performance.workstation} color="linear-gradient(90deg, #6366f1, #8b5cf6)" />
              <PerformanceBar label="Daily Use" value={r.performance.daily} color="linear-gradient(90deg, #14b8a6, #06b6d4)" />
            </div>
          </div>

          {/* Power Calculator */}
          <div className="bg-gray-900/60 border border-gray-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-semibold text-white">Power Calculator</span>
              <InfoTooltip text="Est Watt, Est Voltage: the Power based on performance compability" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400">Estimated Watt</span>
                <span className="text-sm font-bold text-amber-400 font-mono">{r.total_wattage} W</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400">Estimated Voltage</span>
                <span className="text-sm font-bold text-purple-400 font-mono">{r.estimated_voltage} V</span>
              </div>
            </div>
          </div>

          {/* Price Estimation */}
          <div className="bg-gray-900/60 border border-gray-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-white">Price Estimation</span>
            </div>
            <div className="text-center">
              <div className="text-4xl font-black text-emerald-400 font-mono">
                ${r.total_price_usd.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">USD Total</div>
            </div>
          </div>

          {/* Internet Speed Estimation */}
          <div className="bg-gray-900/60 border border-gray-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-3">
              <Wifi className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-semibold text-white">Internet Speed</span>
              <InfoTooltip text="Estimated per-build bandwidth based on connected router and number of connected PC builds. Add a Router/WiFi node and connect it to case network ports." />
            </div>

            {networkInfo && networkInfo.maxSpeedMbps > 0 ? (
              <>
                <div className="text-center mb-3">
                  <div className="text-3xl font-black text-cyan-400 font-mono">
                    {perBuildSpeed.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">
                    Mbps / Build
                  </div>
                  <div className="text-[9px] text-gray-600 mt-0.5">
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
                <div className="text-xs text-gray-600">No router connected</div>
                <div className="text-[10px] text-gray-700 mt-1">
                  Add a Router/WiFi node and connect it via Case network ports
                </div>
              </div>
            )}
          </div>

          {/* Compatibility Issues */}
          {r.compatibility_issues.length > 0 && (
            <div className="bg-red-950/20 border border-red-900/40 rounded-lg p-3">
              <div className="text-xs font-semibold text-red-400 mb-2">
                Compatibility Issues ({r.compatibility_issues.length})
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {r.compatibility_issues.map((issue, i) => (
                  <div key={i} className="text-[10px] text-red-300 bg-red-950/30 rounded p-1.5">
                    <span className="text-red-500 font-bold">[{issue.severity}]</span> {issue.message}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Export */}
          <div className="bg-gray-900/60 border border-gray-800 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-3">
              <Download className="w-4 h-4 text-gray-400" />
              <span className="text-xs font-semibold text-white">Export</span>
            </div>
            <button
              onClick={onExport}
              className="w-full py-2 rounded text-xs font-semibold text-white transition-all hover:opacity-90"
              style={{ backgroundColor: "#008080" }}
            >
              Export Build (.txt)
            </button>
          </div>
        </div>
      </div>
    </>
  );
});
