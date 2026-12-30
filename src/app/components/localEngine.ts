/**
 * Nexus PC — Local Calculation Engine
 *
 * Ports the server-side /calculate endpoint to run entirely in the browser.
 * No network calls needed — uses the static seed data directly.
 */
import {
  catalogComponents,
  compatibilityRules,
  performanceWeights,
  scoringBenchmarks,
  powerEstimationRules,
  templates,
  nodeConnectionMap,
} from "/supabase/functions/server/seed_data.tsx";
import type { CalculationResult, ComponentData, TemplateData } from "./store";

// ── Re-export seed data for the store ──
export function getStaticData() {
  return {
    components: catalogComponents as ComponentData[],
    templates: templates as TemplateData[],
    rules: compatibilityRules as any[],
    nodeMap: nodeConnectionMap as Record<string, any>,
  };
}

// ── Local calculate function (mirrors server /calculate endpoint) ──
export function calculateBuildLocal(componentIds: string[]): CalculationResult {
  if (componentIds.length === 0) {
    return {
      total_price_usd: 0,
      total_wattage: 0,
      estimated_voltage: 120,
      performance: { gaming: 0, workstation: 0, daily: 0 },
      big_score: 0,
      compatibility_issues: [],
    };
  }

  const allComponents = catalogComponents as any[];
  const rules = compatibilityRules as any[];
  const weights = performanceWeights as any;
  const benchmarks = scoringBenchmarks as any;
  const powerRules = powerEstimationRules as any;

  // Resolve component IDs to full objects
  const selectedComponents = componentIds
    .map((id: string) => allComponents.find((c: any) => c.id === id))
    .filter(Boolean);

  // ── Total Price ──
  const totalPrice = selectedComponents.reduce(
    (sum: number, c: any) => sum + (c.price_usd ?? 0),
    0,
  );

  // ── Total Wattage ──
  const tdpFields = powerRules?.component_tdp_fields ?? {};
  let totalWattage = 0;
  for (const comp of selectedComponents) {
    const field = tdpFields[comp.category];
    if (typeof field === "number") {
      totalWattage += field;
    } else if (typeof field === "string") {
      const keys = field.split(".");
      let val: any = comp;
      for (const k of keys) val = val?.[k];
      totalWattage += typeof val === "number" ? val : 0;
    }
  }
  totalWattage = Math.round(totalWattage * (powerRules?.overhead_multiplier ?? 1.15));

  // ── Voltage ──
  const voltage = powerRules?.voltage_standard ?? 120;

  // ── Performance Scores ──
  const getComponentScore = (comp: any, category: string): number => {
    const bench = benchmarks?.[category];
    if (!bench) return 0;
    let rawScore = 0;
    const s = comp.specs;
    switch (category) {
      case "cpu":
        rawScore = (s.cores ?? 0) * (s.boost_clock_ghz ?? 0);
        break;
      case "gpu":
        rawScore = ((s.vram_gb ?? 0) * (s.boost_clock_mhz ?? 0)) / 100;
        break;
      case "ram":
        rawScore = ((s.capacity_gb ?? 0) * (s.speed_mhz ?? 0)) / 1000;
        break;
      case "storage":
        rawScore = (s.read_speed_mbps ?? 0) / 100;
        break;
      case "cpu_cooler":
        rawScore = s.tdp_rating_watts ?? 0;
        break;
      default:
        return 0;
    }
    const normalized = Math.min(
      100,
      Math.max(0, ((rawScore - bench.min) / (bench.max - bench.min)) * 100),
    );
    return Math.round(normalized);
  };

  const categoryScores: Record<string, number> = {};
  const categoryMap: Record<string, string> = { cpu_cooler: "cooling" };
  for (const comp of selectedComponents) {
    const cat = comp.category;
    const scoreKey = categoryMap[cat] ?? cat;
    const score = getComponentScore(comp, cat);
    if (score > 0) {
      categoryScores[scoreKey] = Math.max(categoryScores[scoreKey] ?? 0, score);
    }
  }

  const performance: Record<string, number> = {};
  for (const profile of ["gaming", "workstation", "daily"]) {
    const w = weights?.[profile] ?? {};
    let total = 0;
    for (const [cat, weight] of Object.entries(w)) {
      if (cat === "description") continue;
      total += (categoryScores[cat] ?? 0) * (weight as number);
    }
    performance[profile] = Math.round(Math.min(100, Math.max(0, total)));
  }

  const bigScore = Math.round(
    (performance.gaming + performance.workstation + performance.daily) / 3,
  );

  // ── Compatibility Check ──
  const compatibilityIssues: any[] = [];
  const byCategory: Record<string, any[]> = {};
  for (const comp of selectedComponents) {
    if (!byCategory[comp.category]) byCategory[comp.category] = [];
    byCategory[comp.category].push(comp);
  }

  const getNestedValue = (obj: any, path: string): any => {
    return path.split(".").reduce((o, k) => o?.[k], obj);
  };

  for (const rule of rules) {
    if (rule.target === "_system") {
      const psu = byCategory["psu"]?.[0];
      const cpu = byCategory["cpu"]?.[0];
      const gpu = byCategory["gpu"]?.[0];
      if (psu && (cpu || gpu)) {
        const cpuTdp = cpu?.specs?.tdp_watts ?? 0;
        const gpuTdp = gpu?.specs?.tdp_watts ?? 0;
        const requiredWattage = (cpuTdp + gpuTdp) * 1.25;
        if (psu.specs.wattage < requiredWattage) {
          compatibilityIssues.push({
            rule_id: rule.id,
            severity: rule.severity,
            message: rule.message
              .replace("{source_value}", String(psu.specs.wattage))
              .replace("{target_value}", String(Math.round(requiredWattage))),
          });
        }
      }
      continue;
    }

    const sources = byCategory[rule.source] ?? [];
    const targets = byCategory[rule.target] ?? [];

    for (const src of sources) {
      for (const tgt of targets) {
        let srcVal: any;
        let tgtVal: any;

        if (rule.field_source === "_count") {
          srcVal = sources.length;
        } else {
          srcVal = getNestedValue(src, rule.field_source);
        }
        tgtVal = getNestedValue(tgt, rule.field_target);

        let pass = true;
        switch (rule.type) {
          case "exact_match":
            pass = srcVal === tgtVal;
            break;
          case "range_check":
            if (rule.operator === "<=") pass = srcVal <= tgtVal;
            else if (rule.operator === ">=") pass = srcVal >= tgtVal;
            break;
          case "array_contains":
            if (rule.operator === "contains")
              pass = Array.isArray(srcVal) && srcVal.includes(tgtVal);
            else if (rule.operator === "in")
              pass = Array.isArray(tgtVal) && tgtVal.includes(srcVal);
            break;
        }

        if (!pass) {
          compatibilityIssues.push({
            rule_id: rule.id,
            severity: rule.severity,
            source_component: src.id,
            target_component: tgt.id,
            message: rule.message
              .replace("{source_value}", String(srcVal))
              .replace("{target_value}", String(tgtVal)),
          });
        }
      }
    }
  }

  return {
    total_price_usd: totalPrice,
    total_wattage: totalWattage,
    estimated_voltage: voltage,
    performance: performance as { gaming: number; workstation: number; daily: number },
    big_score: bigScore,
    compatibility_issues: compatibilityIssues,
    resolved_components: selectedComponents.map((c: any) => ({
      id: c.id,
      category: c.category,
      name: c.name,
      brand: c.brand,
      price_usd: c.price_usd,
    })),
  };
}

// ── Local build persistence via localStorage ──
const BUILDS_STORAGE_KEY = "nexus-pc-builds";

interface BuildPayload {
  id: string;
  name: string;
  nodes: any[];
  edges: any[];
  componentMap: Record<string, string>;
  groupMeta: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

function getAllBuildsFromStorage(): Record<string, BuildPayload> {
  try {
    const raw = localStorage.getItem(BUILDS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAllBuildsToStorage(builds: Record<string, BuildPayload>) {
  localStorage.setItem(BUILDS_STORAGE_KEY, JSON.stringify(builds));
}

function nanoid(len = 10): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < len; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

export function saveBuildLocal(payload: {
  nodes: any[];
  edges: any[];
  componentMap: Record<string, string>;
  groupMeta: Record<string, any>;
  name?: string;
}) {
  const id = nanoid(10);
  const builds = getAllBuildsFromStorage();
  builds[id] = {
    id,
    name: payload.name || "Untitled Build",
    nodes: payload.nodes,
    edges: payload.edges,
    componentMap: payload.componentMap || {},
    groupMeta: payload.groupMeta || {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  saveAllBuildsToStorage(builds);
  return { status: "ok" as const, data: { id } };
}

export function loadBuildLocal(id: string) {
  const builds = getAllBuildsFromStorage();
  const build = builds[id];
  if (!build) {
    return { status: "error" as const, message: `Build '${id}' not found.` };
  }
  return { status: "ok" as const, data: build };
}

export function listBuildsLocal() {
  const builds = getAllBuildsFromStorage();
  const list = Object.values(builds)
    .map((b) => ({
      id: b.id,
      name: b.name,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      nodeCount: Array.isArray(b.nodes) ? b.nodes.length : 0,
    }))
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  return { status: "ok" as const, count: list.length, data: list };
}

export function deleteBuildLocal(id: string) {
  const builds = getAllBuildsFromStorage();
  delete builds[id];
  saveAllBuildsToStorage(builds);
  return { status: "ok" as const, message: `Build '${id}' deleted.` };
}
