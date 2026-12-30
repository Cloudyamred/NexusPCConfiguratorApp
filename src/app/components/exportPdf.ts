/**
 * Nexus PC — Programmatic PDF export via jsPDF
 *
 * Generates a dark-themed, styled PDF build report matching the
 * Nexus PC design language (dark teal backgrounds, coral accents,
 * cyan highlights).
 */
import { jsPDF } from "jspdf";
import type { BuildResult, NetworkInfo } from "./Dashboard";
import type { ComponentData } from "./store";

// ── Color palette (RGB tuples) ──
const C = {
  bg:         [10, 10, 15]    as const,
  cardBg:     [5, 64, 79]     as const,
  cardBg2:    [2, 45, 56]     as const,
  border:     [255, 255, 255] as const,  // used at low alpha via line color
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

function setColor(doc: jsPDF, c: RGB) {
  doc.setTextColor(c[0], c[1], c[2]);
}

function drawRoundedRect(doc: jsPDF, x: number, y: number, w: number, h: number, r: number, fillColor: RGB) {
  doc.setFillColor(fillColor[0], fillColor[1], fillColor[2]);
  // jsPDF roundedRect: x, y, w, h, rx, ry, style
  doc.roundedRect(x, y, w, h, r, r, "F");
}

function drawProgressBar(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  percent: number,
  barColor: RGB,
) {
  // Track
  drawRoundedRect(doc, x, y, width, height, height / 2, C.cardBg2);
  // Fill
  const fillW = Math.max(2, (width * Math.min(percent, 100)) / 100);
  drawRoundedRect(doc, x, y, fillW, height, height / 2, barColor);
}

interface ExportPdfOptions {
  buildResults: BuildResult[];
  /** Map nodeId → componentId */
  nodeComponentMap: Record<string, string>;
  /** All available components for lookup */
  allComponents: ComponentData[];
  networkInfo?: NetworkInfo | null;
}

export function exportBuildPdf({ buildResults, nodeComponentMap, allComponents, networkInfo }: ExportPdfOptions) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();   // 210
  const pageH = doc.internal.pageSize.getHeight();   // 297
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = margin;

  const getComp = (id: string) => allComponents.find((c) => c.id === id);

  // ── Page background ──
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
  // Coral accent bar
  drawRoundedRect(doc, margin, y, contentW, 1.2, 0.6, C.coral);
  y += 5;

  // "NEXUS PC" title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  setColor(doc, C.white);
  doc.text("NEXUS PC", margin, y + 6);

  // "Build Report" subtitle
  doc.setFontSize(10);
  setColor(doc, C.dimText);
  doc.text("Build Report", margin + 48, y + 6);

  // Date — right aligned
  doc.setFontSize(8);
  setColor(doc, C.faintText);
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  doc.text(dateStr, pageW - margin, y + 6, { align: "right" });

  y += 12;

  // Thin separator
  drawRoundedRect(doc, margin, y, contentW, 0.3, 0.15, C.cardBg);
  y += 6;

  // ═══════════════════════════════════════════
  // SUMMARY STRIP (if multiple builds)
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
    // Avg Score
    doc.setFontSize(14);
    setColor(doc, C.cyan);
    doc.text(String(avgScore), margin + colW * 0.5, y + 12, { align: "center" });
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("AVG SCORE", margin + colW * 0.5, y + 15, { align: "center" });

    // Total Price
    doc.setFontSize(14);
    setColor(doc, C.green);
    doc.text(`$${totalPrice.toLocaleString()}`, margin + colW * 1.5, y + 12, { align: "center" });
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("TOTAL PRICE", margin + colW * 1.5, y + 15, { align: "center" });

    // Total Power
    doc.setFontSize(14);
    setColor(doc, C.amber);
    doc.text(`${totalWatt}W`, margin + colW * 2.5, y + 12, { align: "center" });
    doc.setFontSize(6);
    setColor(doc, C.faintText);
    doc.text("TOTAL POWER", margin + colW * 2.5, y + 15, { align: "center" });

    y += 22;
  }

  // ═══════════════════════════════════════════
  // PER-BUILD CARDS
  // ═══════════════════════════════════════════
  buildResults.forEach((build, bIdx) => {
    const r = build.result;
    checkPageBreak(70);

    // Card background
    const cardH = 62 + (r.compatibility_issues.length > 0 ? 6 + r.compatibility_issues.length * 5 : 0);
    checkPageBreak(cardH + 4);
    drawRoundedRect(doc, margin, y, contentW, cardH, 3, C.cardBg);

    // Category color accent bar on left
    const catColors: Record<string, RGB> = {
      Gaming: C.gaming,
      Workstation: C.workstation,
      "Daily Use": C.daily,
    };
    const accentColor = catColors[build.category] || C.teal;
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

    // Big score — right side
    doc.setFont("helvetica", "bold");
    doc.setFontSize(28);
    setColor(doc, C.white);
    doc.text(String(r.big_score), pageW - margin - 6, y + 12, { align: "right" });
    doc.setFontSize(6);
    setColor(doc, C.tealBright);
    doc.text("SCORE", pageW - margin - 6, y + 16, { align: "right" });

    // Separator
    let cy = y + 20;
    drawRoundedRect(doc, margin + 4, cy, contentW - 8, 0.2, 0.1, C.cardBg2);
    cy += 4;

    // Performance bars
    const bars = [
      { label: "Gaming", value: r.performance.gaming, color: C.gaming },
      { label: "Workstation", value: r.performance.workstation, color: C.workstation },
      { label: "Daily Use", value: r.performance.daily, color: C.daily },
    ];

    bars.forEach((bar) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      setColor(doc, C.white);
      doc.text(bar.label, margin + 6, cy + 2.5);

      doc.setFont("helvetica", "bold");
      setColor(doc, C.white);
      doc.text(`${bar.value}%`, margin + 36, cy + 2.5);

      drawProgressBar(doc, margin + 44, cy, contentW - 52, 3, bar.value, bar.color);
      cy += 6;
    });

    cy += 2;

    // Power + Price row
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    setColor(doc, C.dimText);
    doc.text("Power", margin + 6, cy + 3);
    doc.setFont("helvetica", "bold");
    setColor(doc, C.amber);
    doc.text(`${r.total_wattage}W`, margin + 24, cy + 3);

    setColor(doc, C.dimText);
    doc.setFont("helvetica", "normal");
    doc.text("Price", margin + 50, cy + 3);
    doc.setFont("helvetica", "bold");
    setColor(doc, C.green);
    doc.text(`$${r.total_price_usd.toLocaleString()}`, margin + 64, cy + 3);

    cy += 7;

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
        const severity = `[${iss.severity.toUpperCase()}]`;
        doc.text(`${severity} ${iss.message}`, margin + 7, cy + 2);
        cy += 5;
      });
    }

    y += cardH + 5;
  });

  // ═══════════════════════════════════════════
  // COMPONENT LIST
  // ═══════════════════════════════════════════
  checkPageBreak(20);

  // Section header
  drawRoundedRect(doc, margin, y, contentW, 0.8, 0.4, C.cyan);
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  setColor(doc, C.white);
  doc.text("Components", margin, y + 4);
  y += 9;

  // Gather unique components
  const compIds = [...new Set(Object.values(nodeComponentMap).filter(Boolean))];
  const selectedComps = compIds.map((id) => getComp(id)).filter(Boolean) as ComponentData[];

  // Group by category
  const byCategory: Record<string, ComponentData[]> = {};
  selectedComps.forEach((comp) => {
    const cat = comp.category.charAt(0).toUpperCase() + comp.category.slice(1);
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(comp);
  });

  const catOrder = ["Motherboard", "Cpu", "Gpu", "Ram", "Storage", "Psu", "Case", "Cooler", "Monitor", "Router", "Fan", "Rgb_strip", "Keyboard", "Mouse"];

  catOrder.forEach((cat) => {
    const comps = byCategory[cat];
    if (!comps || comps.length === 0) return;

    checkPageBreak(8 + comps.length * 6);

    // Category header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    setColor(doc, C.cyan);
    doc.text(cat.replace(/_/g, " ").toUpperCase(), margin + 2, y + 3);
    y += 5;

    comps.forEach((comp) => {
      checkPageBreak(7);
      drawRoundedRect(doc, margin + 2, y, contentW - 4, 5.5, 1.5, C.cardBg2);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      setColor(doc, C.white);
      doc.text(comp.name, margin + 5, y + 3.8);

      doc.setFont("helvetica", "bold");
      setColor(doc, C.green);
      doc.text(`$${comp.price_usd}`, pageW - margin - 5, y + 3.8, { align: "right" });

      y += 7;
    });

    y += 2;
  });

  // Also print any categories not in the predefined order
  Object.keys(byCategory).forEach((cat) => {
    if (catOrder.includes(cat)) return;
    const comps = byCategory[cat];
    if (!comps || comps.length === 0) return;

    checkPageBreak(8 + comps.length * 6);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    setColor(doc, C.cyan);
    doc.text(cat.replace(/_/g, " ").toUpperCase(), margin + 2, y + 3);
    y += 5;

    comps.forEach((comp) => {
      checkPageBreak(7);
      drawRoundedRect(doc, margin + 2, y, contentW - 4, 5.5, 1.5, C.cardBg2);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
      setColor(doc, C.white);
      doc.text(comp.name, margin + 5, y + 3.8);

      doc.setFont("helvetica", "bold");
      setColor(doc, C.green);
      doc.text(`$${comp.price_usd}`, pageW - margin - 5, y + 3.8, { align: "right" });

      y += 7;
    });

    y += 2;
  });

  // ═══════════════════════════════════════════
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
        pageW - margin - 4,
        y + 8,
        { align: "right" },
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
    // Bottom accent bar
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