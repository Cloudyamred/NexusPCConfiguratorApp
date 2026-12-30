/**
 * Nexus PC — Programmatic PDF export via jsPDF
 *
 * Generates a dark-themed, styled PDF build report matching the
 * Nexus PC design language (dark teal backgrounds, coral accents,
 * cyan highlights).
 *
 * Features:
 *   - Per-build radar charts (3-axis: Gaming/Work/Daily) using classified tiers
 *   - Component thumbnails loaded from Supabase Storage signed URLs
 *   - Cost breakdown donut per build
 *   - Comparison radar when > 2 builds
 */
import { jsPDF } from "jspdf";
import type { BuildResult, NetworkInfo } from "./Dashboard";
import type { ComponentData } from "./store";
import { getComponentImageUrl } from "./PCNode";

// ── Color palette (RGB tuples) ──
const C = {
  bg:         [10, 10, 15]    as const,
  cardBg:     [5, 64, 79]     as const,
  cardBg2:    [2, 45, 56]     as const,
  border:     [255, 255, 255] as const,
  coral:      [232, 100, 74]  as const,
  cyan:       [0, 195, 232]   as const,
  teal:       [0, 128, 128]   as const,
  white:      [255, 255, 255] as const,
  dimText:    [122, 155, 165] as const,
  faintText:  [80, 110, 120]  as const,
  amber:      [245, 158, 11]  as const,
  green:      [52, 211, 153]  as const,
  red:        [248, 113, 113] as const,
  purple:     [139, 92, 246]  as const,
  tealBright: [94, 234, 212]  as const,
  gaming:     [245, 158, 11]  as const,
  workstation:[139, 92, 246]  as const,
  daily:      [20, 184, 166]  as const,
};

type RGB = readonly [number, number, number];

// Comparison build colors (up to 8)
const COMPARISON_COLORS: RGB[] = [
  [0, 195, 232], [245, 158, 11], [168, 85, 247], [34, 197, 94],
  [239, 68, 68], [236, 72, 153], [6, 182, 212], [132, 204, 22],
];

// Category colors for donut
const COST_CAT_COLORS: Record<string, RGB> = {
  cpu: [245, 158, 11], motherboard: [59, 130, 246], gpu: [239, 68, 68],
  ram: [34, 197, 94], storage: [139, 92, 246], psu: [249, 115, 22],
  case: [6, 182, 212], cpu_cooler: [20, 184, 166], case_fan: [99, 102, 241],
  rgb: [236, 72, 153], monitor: [168, 85, 247], keyboard: [132, 204, 22],
  mouse: [100, 116, 139], router: [14, 165, 233],
};
const COST_CAT_LABELS: Record<string, string> = {
  cpu: "CPU", motherboard: "Mobo", gpu: "GPU", ram: "RAM", storage: "Storage",
  psu: "PSU", case: "Case", cpu_cooler: "Cooler", case_fan: "Fan", rgb: "RGB",
  monitor: "Monitor", keyboard: "KB", mouse: "Mouse", router: "Router",
};

// ── 5-tier classification (mirrors Dashboard.tsx) ──
function classifyGaming(raw: number): number {
  if (raw >= 80) return 100;
  if (raw >= 60) return 80;
  if (raw >= 40) return 60;
  if (raw >= 20) return 40;
  return 20;
}
function classifyDaily(totalWattage: number): number {
  if (totalWattage < 200) return 100;
  if (totalWattage < 600) return 80;
  if (totalWattage < 1000) return 60;
  if (totalWattage < 1400) return 40;
  return 20;
}
function classifyWork(_raw: number, totalPrice: number): number {
  if (totalPrice < 2000) return 100;
  if (totalPrice < 3000) return 80;
  if (totalPrice < 4000) return 60;
  if (totalPrice <= 5000) return 40;
  return 20;
}
function classifyPerformance(
  raw: { gaming: number; workstation: number; daily: number },
  totalWattage: number,
  totalPrice: number,
) {
  return {
    gaming: classifyGaming(raw.gaming),
    workstation: classifyWork(raw.workstation, totalPrice),
    daily: classifyDaily(totalWattage),
  };
}

// ── Helpers ──
function setColor(doc: jsPDF, c: RGB) {
  doc.setTextColor(c[0], c[1], c[2]);
}

function drawRoundedRect(doc: jsPDF, x: number, y: number, w: number, h: number, r: number, fillColor: RGB) {
  doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
  doc.roundedRect(x, y, w, h, r, r, "F");
}

function drawProgressBar(doc: jsPDF, x: number, y: number, w: number, h: number, pct: number, color: RGB) {
  drawRoundedRect(doc, x, y, w, h, h / 2, C.cardBg2);
  const fillW = Math.max(2, (w * Math.min(pct, 100)) / 100);
  drawRoundedRect(doc, x, y, fillW, h, h / 2, color);
}

// ── Radar chart drawing (3-axis triangle) ──
// Axes: Gaming (top), Work (bottom-right), Daily (bottom-left)
const AXIS_ANGLES = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]; // -90°, 30°, 150°
const AXIS_LABELS = ["Gaming", "Work", "Daily"];
const AXIS_LABEL_COLORS: RGB[] = [C.gaming, C.workstation, C.daily];

function drawRadarChart(
  doc: jsPDF,
  cx: number,
  cy: number,
  radius: number,
  datasets: { values: [number, number, number]; color: RGB; fillAlpha?: number; strokeWidth?: number }[],
  opts?: { showLabels?: boolean; showGrid?: boolean; labelSize?: number; gridColor?: RGB; gridOpacity?: number },
) {
  const { showLabels = true, showGrid = true, labelSize = 6, gridColor = [0, 128, 128], gridOpacity = 0.35 } = opts || {};

  // Grid lines (concentric triangles at 20/40/60/80/100)
  if (showGrid) {
    const tiers = [20, 40, 60, 80, 100];
    doc.setGState(doc.GState({ "stroke-opacity": gridOpacity }));
    for (const t of tiers) {
      const r = (t / 100) * radius;
      doc.setDrawColor(gridColor[0], gridColor[1], gridColor[2]);
      doc.setLineWidth(0.15);

      // Draw triangle for this tier
      const pts = AXIS_ANGLES.map((a) => ({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }));
      for (let i = 0; i < 3; i++) {
        const next = (i + 1) % 3;
        doc.line(pts[i].x, pts[i].y, pts[next].x, pts[next].y);
      }
    }

    // Axis lines from center to each vertex
    for (const a of AXIS_ANGLES) {
      doc.setDrawColor(gridColor[0], gridColor[1], gridColor[2]);
      doc.setLineWidth(0.15);
      doc.line(cx, cy, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    }
    doc.setGState(doc.GState({ "stroke-opacity": 1 }));
  }

  // Data polygons
  for (const ds of datasets) {
    const pts = ds.values.map((v, i) => {
      const r = (v / 100) * radius;
      return { x: cx + Math.cos(AXIS_ANGLES[i]) * r, y: cy + Math.sin(AXIS_ANGLES[i]) * r };
    });

    // Filled polygon
    const fillAlpha = ds.fillAlpha ?? 0.2;
    doc.setFillColor(ds.color[0], ds.color[1], ds.color[2]);
    doc.setGState(doc.GState({ opacity: fillAlpha }));
    doc.triangle(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y, "F");
    doc.setGState(doc.GState({ opacity: 1 }));

    // Stroke outline
    doc.setDrawColor(ds.color[0], ds.color[1], ds.color[2]);
    doc.setLineWidth(ds.strokeWidth ?? 0.5);
    for (let i = 0; i < 3; i++) {
      const next = (i + 1) % 3;
      doc.line(pts[i].x, pts[i].y, pts[next].x, pts[next].y);
    }

    // Dots at each vertex
    for (const pt of pts) {
      doc.setFillColor(ds.color[0], ds.color[1], ds.color[2]);
      doc.circle(pt.x, pt.y, 0.8, "F");
    }
  }

  // Axis labels
  if (showLabels) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(labelSize);
    const labelR = radius + 5;
    for (let i = 0; i < 3; i++) {
      const lx = cx + Math.cos(AXIS_ANGLES[i]) * labelR;
      const ly = cy + Math.sin(AXIS_ANGLES[i]) * labelR;
      setColor(doc, AXIS_LABEL_COLORS[i]);
      const align = i === 0 ? "center" : i === 1 ? "left" : "right";
      doc.text(AXIS_LABELS[i], lx, ly + 1.5, { align });
    }
  }
}

// ── Score ring drawing ──
function drawScoreRing(doc: jsPDF, cx: number, cy: number, radius: number, score: number) {
  const color: RGB = score >= 70 ? C.green : score >= 40 ? C.amber : C.red;

  // Track circle
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(2);
  doc.setGState(doc.GState({ opacity: 0.08 }));
  doc.circle(cx, cy, radius, "S");
  doc.setGState(doc.GState({ opacity: 1 }));

  // Active arc — approximate with a thick stroked arc
  // jsPDF doesn't have native arc stroke, so we'll draw a full circle if score >= 95, else line segments
  const pct = Math.min(100, Math.max(0, score));
  const segments = Math.max(1, Math.round(pct * 0.5));
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + (pct / 100) * 2 * Math.PI;

  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(2);
  for (let i = 0; i < segments; i++) {
    const a1 = startAngle + ((endAngle - startAngle) * i) / segments;
    const a2 = startAngle + ((endAngle - startAngle) * (i + 1)) / segments;
    doc.line(
      cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius,
      cx + Math.cos(a2) * radius, cy + Math.sin(a2) * radius,
    );
  }

  // Score number
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  setColor(doc, C.white);
  doc.text(String(score), cx, cy + 2, { align: "center" });

  doc.setFontSize(5);
  setColor(doc, C.tealBright);
  doc.text("SCORE", cx, cy + 6, { align: "center" });
}

// ── Donut chart drawing ──
function drawDonutChart(
  doc: jsPDF,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  slices: { value: number; color: RGB }[],
) {
  const total = slices.reduce((s, sl) => s + sl.value, 0);
  if (total === 0) return;

  let currentAngle = -Math.PI / 2;
  for (const sl of slices) {
    const sliceAngle = (sl.value / total) * 2 * Math.PI;
    const segments = Math.max(4, Math.round(sliceAngle * 20));

    doc.setFillColor(sl.color[0], sl.color[1], sl.color[2]);

    // Draw arc as many thin triangles
    for (let i = 0; i < segments; i++) {
      const a1 = currentAngle + (sliceAngle * i) / segments;
      const a2 = currentAngle + (sliceAngle * (i + 1)) / segments;

      // Outer points
      const ox1 = cx + Math.cos(a1) * outerR;
      const oy1 = cy + Math.sin(a1) * outerR;
      const ox2 = cx + Math.cos(a2) * outerR;
      const oy2 = cy + Math.sin(a2) * outerR;
      // Inner points
      const ix1 = cx + Math.cos(a1) * innerR;
      const iy1 = cy + Math.sin(a1) * innerR;
      const ix2 = cx + Math.cos(a2) * innerR;
      const iy2 = cy + Math.sin(a2) * innerR;

      // Two triangles to form a quad
      doc.triangle(ox1, oy1, ox2, oy2, ix1, iy1, "F");
      doc.triangle(ox2, oy2, ix2, iy2, ix1, iy1, "F");
    }

    currentAngle += sliceAngle;
  }
}

// ── Image pre-loading ──
async function loadImageAsBase64(url: string): Promise<string | null> {
  try {
    const resp = await fetch(url, { mode: "cors" });
    if (!resp.ok) return null;
    const blob = await resp.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// ── Main export function (async for image loading) ──
interface ExportPdfOptions {
  buildResults: BuildResult[];
  nodeComponentMap: Record<string, string>;
  allComponents: ComponentData[];
  networkInfo?: NetworkInfo | null;
}

export async function exportBuildPdf({ buildResults, nodeComponentMap, allComponents, networkInfo }: ExportPdfOptions) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();   // 210
  const pageH = doc.internal.pageSize.getHeight();   // 297
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = margin;

  const getComp = (id: string) => allComponents.find((c) => c.id === id);

  // ── Pre-load component images ──
  const compIds = [...new Set(Object.values(nodeComponentMap).filter(Boolean))];
  const selectedComps = compIds.map((id) => getComp(id)).filter(Boolean) as ComponentData[];
  const imageCache: Record<string, string> = {};

  // Collect unique image URLs
  const urlSet = new Map<string, string[]>(); // url → comp ids
  for (const comp of selectedComps) {
    const url = getComponentImageUrl(comp.category, comp);
    if (url) {
      if (!urlSet.has(url)) urlSet.set(url, []);
      urlSet.get(url)!.push(comp.id);
    }
  }

  // Load in parallel (max 10 concurrent)
  const entries = [...urlSet.entries()];
  for (let i = 0; i < entries.length; i += 10) {
    const batch = entries.slice(i, i + 10);
    const results = await Promise.all(batch.map(([url]) => loadImageAsBase64(url)));
    batch.forEach(([url, ids], idx) => {
      const b64 = results[idx];
      if (b64) ids.forEach((id) => { imageCache[id] = b64; });
    });
  }

  // ── Page helpers ──
  function drawPageBg() {
    doc.setFillColor(C.bg[0], C.bg[1], C.bg[2]);
    doc.rect(0, 0, pageW, pageH, "F");
  }

  function checkPageBreak(needed: number) {
    if (y + needed > pageH - 16) {
      doc.addPage();
      drawPageBg();
      y = margin;
    }
  }

  drawPageBg();

  // ═══════════════════════════════════════════
  // HEADER
  // ═══════════════════════════════════════════
  drawRoundedRect(doc, margin, y, contentW, 1.2, 0.6, C.coral);
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  setColor(doc, C.white);
  doc.text("NEXUS PC", margin, y + 6);

  doc.setFontSize(10);
  setColor(doc, C.dimText);
  doc.text("Build Report", margin + 48, y + 6);

  doc.setFontSize(8);
  setColor(doc, C.faintText);
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
  doc.text(dateStr, pageW - margin, y + 6, { align: "right" });
  y += 12;

  drawRoundedRect(doc, margin, y, contentW, 0.3, 0.15, C.cardBg);
  y += 6;

  // ═══════════════════════════════════════════
  // SUMMARY STRIP (multiple builds)
  // ═══════════════════════════════════════════
  if (buildResults.length > 1) {
    const totalPrice = buildResults.reduce((s, b) => s + b.result.total_price_usd, 0);
    const totalWatt = buildResults.reduce((s, b) => s + b.result.total_wattage, 0);
    const avgScore = Math.round(buildResults.reduce((s, b) => s + b.result.big_score, 0) / buildResults.length);

    drawRoundedRect(doc, margin, y, contentW, 16, 3, C.cardBg);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    setColor(doc, C.dimText);
    doc.text(`${buildResults.length} BUILDS`, margin + 4, y + 5);

    const colW = contentW / 3;
    doc.setFontSize(14);
    setColor(doc, C.cyan);
    doc.text(String(avgScore), margin + colW * 0.5, y + 12, { align: "center" });
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("AVG SCORE", margin + colW * 0.5, y + 15, { align: "center" });

    doc.setFontSize(14);
    setColor(doc, C.green);
    doc.text(`$${totalPrice.toLocaleString()}`, margin + colW * 1.5, y + 12, { align: "center" });
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("TOTAL PRICE", margin + colW * 1.5, y + 15, { align: "center" });

    doc.setFontSize(14);
    setColor(doc, C.amber);
    doc.text(`${totalWatt}W`, margin + colW * 2.5, y + 12, { align: "center" });
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("TOTAL POWER", margin + colW * 2.5, y + 15, { align: "center" });

    y += 22;
  }

  // ═══════════════════════════════════════════
  // PER-BUILD CARDS (with radar + score ring + cost donut)
  // ═══════════════════════════════════════════

  // Helper: draw a small lightning bolt icon
  function drawBoltIcon(bx: number, by: number, size: number, color: RGB) {
    doc.setFillColor(color[0], color[1], color[2]);
    // Simple lightning bolt as a polygon path
    const s = size;
    doc.triangle(bx + s * 0.55, by, bx + s * 0.15, by + s * 0.55, bx + s * 0.45, by + s * 0.45, "F");
    doc.triangle(bx + s * 0.45, by + s * 0.45, bx + s * 0.15, by + s * 0.55, bx + s * 0.35, by + s * 0.55, "F");
    doc.triangle(bx + s * 0.35, by + s * 0.55, bx + s * 0.85, by + s * 0.05, bx + s * 0.55, by + s * 0.45, "F");
  }

  // Helper: draw a dollar circle icon
  function drawDollarIcon(dcx: number, dcy: number, dr: number, color: RGB) {
    doc.setDrawColor(color[0], color[1], color[2]);
    doc.setLineWidth(0.4);
    doc.circle(dcx, dcy, dr, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(dr * 3);
    setColor(doc, color);
    doc.text("$", dcx, dcy + dr * 0.5, { align: "center" });
  }

  buildResults.forEach((build, _bIdx) => {
    const r = build.result;
    const classified = classifyPerformance(r.performance, r.total_wattage, r.total_price_usd);
    const resolvedComps = r.resolved_components || [];

    // Build cost-by-category data
    const byCat: Record<string, number> = {};
    resolvedComps.forEach((c) => { byCat[c.category] = (byCat[c.category] || 0) + c.price_usd; });
    const donutSlices = Object.entries(byCat)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, value]) => ({ cat, value, color: COST_CAT_COLORS[cat] || [107, 114, 128] as RGB }));

    // Calculate card height
    const issueH = r.compatibility_issues.length > 0 ? 8 + r.compatibility_issues.length * 5 : 0;
    const methodologyH = 32;
    const cardH = 82 + methodologyH + issueH;

    checkPageBreak(cardH + 6);
    drawRoundedRect(doc, margin, y, contentW, cardH, 3, C.cardBg);

    const catColors: Record<string, RGB> = {
      Gaming: C.gaming, Workstation: C.workstation, "Daily Use": C.daily,
    };
    const accentColor = catColors[build.category] || C.teal;

    // Category accent bar
    drawRoundedRect(doc, margin + 1, y + 4, 1.5, 12, 0.75, accentColor);

    // Build name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    setColor(doc, C.white);
    doc.text(build.name, margin + 6, y + 8);

    // Category badge
    if (build.category) {
      doc.setFontSize(7);
      setColor(doc, accentColor);
      doc.text(build.category, margin + 6, y + 13);
    }

    // ────────────────────────────────────────
    // CHARTS ROW — 3 equal columns
    // ────────────────────────────────────────
    const chartRowTop = y + 17;
    const colW = (contentW - 12) / 3;
    const chartCenterY = chartRowTop + 14;
    const ringR = 11;

    // ── Col 1: Score ring + classified values to its right ──
    const col1X = margin + 6;
    const ringCx = col1X + ringR;
    const ringCy = chartCenterY;
    drawScoreRing(doc, ringCx, ringCy, ringR, r.big_score);

    // Classified values stacked to the right of the ring
    const valLabelX = ringCx + ringR + 4;
    const vals = [
      { label: "Gaming", value: classified.gaming, color: C.gaming },
      { label: "Work", value: classified.workstation, color: C.workstation },
      { label: "Daily", value: classified.daily, color: C.daily },
    ];
    vals.forEach((v, i) => {
      const vy = ringCy - 7 + i * 8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      setColor(doc, C.white);
      doc.text(String(v.value), valLabelX, vy + 2);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(5);
      setColor(doc, v.color);
      doc.text(v.label, valLabelX + 10, vy + 2);
    });

    // ── Col 2: Cost donut (same size as score ring) + legend to right ──
    const col2X = margin + 6 + colW;
    const donutCx = col2X + ringR;
    const donutCy = chartCenterY;

    if (donutSlices.length > 0) {
      drawDonutChart(doc, donutCx, donutCy, ringR, ringR * 0.55, donutSlices);
      // Total price in center
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6);
      setColor(doc, C.green);
      doc.text(`$${r.total_price_usd.toLocaleString()}`, donutCx, donutCy + 1.5, { align: "center" });

      // Legend stacked to the right of donut
      const legendX = donutCx + ringR + 3;
      const topCats = donutSlices.slice(0, 5);
      topCats.forEach((sl, i) => {
        const ly = donutCy - 8 + i * 4.5;
        doc.setFillColor(sl.color[0], sl.color[1], sl.color[2]);
        doc.circle(legendX, ly, 0.8, "F");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(4.5);
        setColor(doc, C.dimText);
        doc.text(`${COST_CAT_LABELS[sl.cat] || sl.cat} $${sl.value}`, legendX + 2, ly + 0.8);
      });
    }

    // ── Col 3: Radar chart (subtle teal grid, bright yellow triangle) ──
    const col3X = margin + 6 + colW * 2;
    const radarCx = col3X + colW / 2;
    const radarCy = chartCenterY;
    const radarR = ringR + 4;
    const radarYellow: RGB = [255, 220, 30];
    drawRadarChart(doc, radarCx, radarCy, radarR, [
      {
        values: [classified.gaming, classified.workstation, classified.daily],
        color: radarYellow,
        fillAlpha: 0.18,
        strokeWidth: 1,
      },
    ], {
      labelSize: 5,
      gridColor: [0, 128, 128],
      gridOpacity: 0.35,
    });

    // ────────────────────────────────────────
    // POWER + PRICE ROW — big, with icons
    // ────────────────────────────────────────
    let cy = chartRowTop + 32;
    drawRoundedRect(doc, margin + 4, cy, contentW - 8, 0.3, 0.15, C.cardBg2);
    cy += 4;

    const midX = margin + contentW / 2;

    // Lightning bolt + Power
    drawBoltIcon(margin + 10, cy - 0.5, 5, C.amber);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    setColor(doc, C.dimText);
    doc.text("Power", margin + 17, cy + 3);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    setColor(doc, C.amber);
    doc.text(`${r.total_wattage}W`, margin + 34, cy + 4);

    // Dollar circle + Price
    drawDollarIcon(midX + 8, cy + 1.5, 2.5, C.green);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    setColor(doc, C.dimText);
    doc.text("Price", midX + 14, cy + 3);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    setColor(doc, C.green);
    doc.text(`$${r.total_price_usd.toLocaleString()}`, midX + 30, cy + 4);

    cy += 10;

    // ────────────────────────────────────────
    // METHODOLOGY EXPLANATION (replaces component list)
    // ────────────────────────────────────────
    drawRoundedRect(doc, margin + 4, cy, contentW - 8, 0.2, 0.1, C.cardBg2);
    cy += 3;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    setColor(doc, C.cyan);
    doc.text("HOW THIS BUILD IS SCORED", margin + 6, cy + 3);
    cy += 5;

    const methodLines: { icon: string; label: string; color: RGB; text: string }[] = [
      {
        icon: "~", label: "Power",
        color: C.amber,
        text: "Sum of all component TDP values + ~15% system overhead (fans, chipset, storage controllers, VRM losses).",
      },
      {
        icon: "*", label: "Score",
        color: C.tealBright,
        text: "Weighted composite of Gaming, Workstation, and Daily Use performance tiers (0-100 scale).",
      },
      {
        icon: ">", label: "Radar",
        color: radarYellow,
        text: "Gaming: raw GPU+CPU benchmark scores. Work: price bracket efficiency (<$2k=100, >$5k=20). Daily: power efficiency (<200W=100, >1400W=20).",
      },
      {
        icon: "$", label: "Donut",
        color: C.green,
        text: "Cost breakdown by category. Each slice = category total spend from market average retail prices.",
      },
    ];

    methodLines.forEach((ml) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(5.5);
      setColor(doc, ml.color);
      doc.text(`${ml.icon} ${ml.label}`, margin + 7, cy + 2.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(5);
      setColor(doc, C.faintText);
      const maxLineW = contentW - 42;
      const lines = doc.splitTextToSize(ml.text, maxLineW);
      doc.text(lines.slice(0, 2), margin + 28, cy + 2.5);
      cy += Math.max(6, lines.slice(0, 2).length * 3.5);
    });

    cy += 1;

    // Compatibility issues
    if (r.compatibility_issues.length > 0) {
      drawRoundedRect(doc, margin + 4, cy, contentW - 8, 4 + r.compatibility_issues.length * 5, 2, [40, 10, 10]);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6);
      setColor(doc, C.red);
      doc.text(`${r.compatibility_issues.length} ISSUE${r.compatibility_issues.length !== 1 ? "S" : ""}`, margin + 7, cy + 3);
      cy += 5;

      r.compatibility_issues.forEach((iss) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(5.5);
        setColor(doc, [252, 165, 165]);
        doc.text(`[${iss.severity.toUpperCase()}] ${iss.message}`, margin + 7, cy + 2);
        cy += 5;
      });
    }

    y += cardH + 6;
  });

  // ═══════════════════════════════════════════
  // COMPARISON RADAR (when > 2 builds)
  // ═══════════════════════════════════════════
  if (buildResults.length > 2) {
    checkPageBreak(80);

    drawRoundedRect(doc, margin, y, contentW, 0.8, 0.4, C.cyan);
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    setColor(doc, C.white);
    doc.text("Build Comparison", margin, y + 4);
    y += 10;

    const compCardH = 65;
    drawRoundedRect(doc, margin, y, contentW, compCardH, 3, C.cardBg);

    // Comparison radar — all builds overlaid
    const compRadarCx = margin + contentW / 2;
    const compRadarCy = y + 28;
    const compRadarR = 22;

    const datasets = buildResults.map((build, i) => {
      const cl = classifyPerformance(build.result.performance, build.result.total_wattage, build.result.total_price_usd);
      return {
        values: [cl.gaming, cl.workstation, cl.daily] as [number, number, number],
        color: COMPARISON_COLORS[i % COMPARISON_COLORS.length],
        fillAlpha: 0.08,
      };
    });

    drawRadarChart(doc, compRadarCx, compRadarCy, compRadarR, datasets, { labelSize: 6 });

    // Legend
    let legendY = y + compCardH - 8;
    const legendStartX = margin + 8;
    buildResults.forEach((b, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const lx = legendStartX + col * 44;
      const ly = legendY + row * 5;
      const color = COMPARISON_COLORS[i % COMPARISON_COLORS.length];
      doc.setFillColor(color[0], color[1], color[2]);
      doc.circle(lx, ly, 1, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(5.5);
      setColor(doc, C.white);
      const label = b.name.length > 14 ? b.name.slice(0, 12) + "…" : b.name;
      doc.text(label, lx + 2.5, ly + 1);
    });

    y += compCardH + 6;

    // Comparison table
    checkPageBreak(8 + buildResults.length * 7);
    drawRoundedRect(doc, margin, y, contentW, 6 + buildResults.length * 6.5, 3, C.cardBg);

    // Table header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("BUILD", margin + 6, y + 4);
    doc.text("SCORE", margin + 90, y + 4, { align: "center" });
    doc.text("POWER", margin + 115, y + 4, { align: "center" });
    doc.text("PRICE", pageW - margin - 6, y + 4, { align: "right" });

    let ty = y + 7;
    buildResults.forEach((b, i) => {
      const color = COMPARISON_COLORS[i % COMPARISON_COLORS.length];

      // Color dot
      doc.setFillColor(color[0], color[1], color[2]);
      doc.circle(margin + 7, ty + 1.5, 1, "F");

      // Name
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      setColor(doc, C.white);
      const label = b.name.length > 28 ? b.name.slice(0, 26) + "…" : b.name;
      doc.text(label, margin + 11, ty + 3);

      // Score
      doc.setFont("helvetica", "bold");
      setColor(doc, C.cyan);
      doc.text(String(b.result.big_score), margin + 90, ty + 3, { align: "center" });

      // Power
      setColor(doc, C.amber);
      doc.text(`${b.result.total_wattage}W`, margin + 115, ty + 3, { align: "center" });

      // Price
      setColor(doc, C.green);
      doc.text(`$${b.result.total_price_usd.toLocaleString()}`, pageW - margin - 6, ty + 3, { align: "right" });

      ty += 6.5;
    });

    y = ty + 4;
  }

  // ═══════════════════════════════════════════
  // FULL COMPONENT LIST (all builds combined, with thumbnails)
  // ═══════════════════════════════════════════
  checkPageBreak(20);
  drawRoundedRect(doc, margin, y, contentW, 0.8, 0.4, C.cyan);
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  setColor(doc, C.white);
  doc.text("All Components", margin, y + 4);
  y += 9;

  // Group by category
  const byCategory: Record<string, ComponentData[]> = {};
  selectedComps.forEach((comp) => {
    const cat = comp.category;
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(comp);
  });

  const catOrder = [
    "motherboard", "cpu", "gpu", "ram", "storage", "psu", "case",
    "cpu_cooler", "case_fan", "rgb", "monitor", "router", "keyboard", "mouse",
  ];

  const renderCategory = (cat: string) => {
    const comps = byCategory[cat];
    if (!comps || comps.length === 0) return;

    checkPageBreak(10 + comps.length * 10);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    setColor(doc, C.cyan);
    doc.text((COST_CAT_LABELS[cat] || cat).toUpperCase(), margin + 2, y + 3);
    y += 5;

    comps.forEach((comp) => {
      checkPageBreak(12);
      const rowH = 9;
      drawRoundedRect(doc, margin + 2, y, contentW - 4, rowH, 1.5, C.cardBg2);

      // Thumbnail
      const b64 = imageCache[comp.id];
      const thumbSize = 7;
      const thumbX = margin + 4;
      const thumbY = y + 1;

      if (b64) {
        try {
          doc.addImage(b64, "JPEG", thumbX, thumbY, thumbSize, thumbSize);
        } catch {
          const catColor = COST_CAT_COLORS[cat] || [100, 116, 139] as RGB;
          drawRoundedRect(doc, thumbX, thumbY, thumbSize, thumbSize, 1, catColor);
        }
      } else {
        const catColor = COST_CAT_COLORS[cat] || [100, 116, 139] as RGB;
        doc.setGState(doc.GState({ opacity: 0.3 }));
        drawRoundedRect(doc, thumbX, thumbY, thumbSize, thumbSize, 1, catColor);
        doc.setGState(doc.GState({ opacity: 1 }));
      }

      // Name
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.5);
      setColor(doc, C.white);
      const name = comp.name.length > 48 ? comp.name.slice(0, 46) + "…" : comp.name;
      doc.text(name, margin + 14, y + 4);

      // Brand
      if (comp.brand) {
        doc.setFontSize(5);
        setColor(doc, C.faintText);
        doc.text(comp.brand, margin + 14, y + 7);
      }

      // Price
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      setColor(doc, C.green);
      doc.text(`$${comp.price_usd}`, pageW - margin - 5, y + 5, { align: "right" });

      y += rowH + 1;
    });

    y += 2;
  };

  catOrder.forEach(renderCategory);
  // Any remaining categories
  Object.keys(byCategory).forEach((cat) => {
    if (!catOrder.includes(cat)) renderCategory(cat);
  });

  // ��══════════════════════════════════════════
  // NETWORK INFO
  // ═══════════════════════════════════════════
  if (networkInfo && networkInfo.maxSpeedMbps > 0) {
    checkPageBreak(22);
    drawRoundedRect(doc, margin, y, contentW, 0.8, 0.4, C.cyan);
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    setColor(doc, C.white);
    doc.text("Network", margin, y + 4);
    y += 9;

    drawRoundedRect(doc, margin, y, contentW, 12, 3, C.cardBg);
    const perBuild = Math.round(networkInfo.maxSpeedMbps / Math.max(networkInfo.connectedBuilds, 1));

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    setColor(doc, C.cyan);
    doc.text(`${perBuild} Mbps`, margin + 6, y + 8);

    doc.setFontSize(7);
    setColor(doc, C.dimText);
    doc.text("per build", margin + 44, y + 8);

    if (networkInfo.routerName) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6);
      setColor(doc, C.faintText);
      doc.text(
        `${networkInfo.routerName}  ·  ${networkInfo.connectedBuilds} build${networkInfo.connectedBuilds !== 1 ? "s" : ""} connected`,
        pageW - margin - 4, y + 8, { align: "right" },
      );
    }
    y += 17;
  }

  // ═══════════════════════════════════════════
  // FOOTER
  // ═══════════════════════════════════════════
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawRoundedRect(doc, margin, pageH - 10, contentW, 0.4, 0.2, C.cardBg);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("Nexus PC  ·  Renaldy Dermawan  ·  #FigmaMakeathon", margin, pageH - 6);
    doc.text(`Page ${i} of ${totalPages}`, pageW - margin, pageH - 6, { align: "right" });
  }

  // ── Save ──
  doc.save("nexus-pc-build.pdf");
}