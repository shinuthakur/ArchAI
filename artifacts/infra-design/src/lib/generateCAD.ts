import jsPDF from "jspdf";

interface Room {
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  height?: number;
  color?: string;
}

interface InfraElement {
  description: string;
}

export interface PlotScan {
  plotShape?: string;
  estimatedWidth?: number | null;
  estimatedLength?: number | null;
  confidence?: string;
  roadFacing?: string;
  numberOfRoadSides?: number;
  surroundings?: { north?: string; south?: string; east?: string; west?: string };
  existingStructures?: string;
  vegetation?: string;
  topography?: string;
  soilVisible?: string;
  imageType?: string;
  vastuObservation?: string;
  keyObservations?: string[];
  recommendedEntrance?: string;
  plotSuitability?: string;
  warnings?: string[];
  aiSuggestion?: string;
}

export interface CADReportOptions {
  template: {
    name: string;
    style: string;
    plotWidth: number;
    plotLength: number;
    description?: string;
    rooms: Room[];
  };
  soilData?: {
    label: string;
    foundation: string;
    depth: string;
    bearing: string;
    warnings: string[];
    costImpact: string;
    description: string;
  } | null;
  geoData?: {
    region: string;
    state?: string;
    climate: string;
    latitude?: number;
    longitude?: number;
  } | null;
  recommendations?: {
    structural: string[];
    electrical: InfraElement[];
    plumbing: InfraElement[];
  };
  analysisData?: {
    spaceScore?: number;
    vastuScore?: number;
    lightScore?: number;
    sustainabilityScore?: number;
    structuralScore?: number;
    plotSummary?: string;
    insights?: string[];
    proTips?: string[];
    vastuNotes?: string;
    materialRec?: string;
    foundationNote?: string;
    sustainabilityTips?: string[];
    structuralReport?: {
      recommendedSystem?: string;
      columnGrid?: string;
      beamSizes?: string;
      slabThickness?: string;
      foundationDetail?: string;
      seismicDesign?: string;
      steelGrade?: string;
      warnings?: string[];
      engineerNote?: string;
    };
    mepReport?: {
      electrical?: { connectedLoad?: string; serviceEntrance?: string; circuits?: string[]; solarPotential?: string; earthingType?: string };
      plumbing?: { waterDemand?: string; storageTank?: string; groundSump?: string; drainagePipe?: string; sanitationType?: string };
      hvac?: { coolingLoad?: string; passiveStrategies?: string[]; ventilationNote?: string };
    };
    codeCompliance?: {
      coverageAllowed?: string;
      estimatedCoverage?: string;
      farFsi?: string;
      setbacks?: string;
      heightLimit?: string;
      parkingRequired?: string;
      rainwaterHarvesting?: string;
      reraNote?: string;
    };
    boqSummary?: {
      plotAreaSqFt?: number;
      builtUpAreaSqFt?: number;
      estimatedCostRange?: string;
      majorItems?: { item: string; quantity: string; rate: string; amount: string }[];
    };
  } | null;
  plotScan?: PlotScan | null;
}

// ── colour palette ─────────────────────────────────────────────────────────────
const C = {
  primary:  [63, 81, 181]  as [number,number,number],
  dark:     [17, 24, 39]   as [number,number,number],
  gray:     [100, 116, 139] as [number,number,number],
  light:    [241, 245, 249] as [number,number,number],
  red:      [220, 38, 38]  as [number,number,number],
  green:    [22, 163, 74]  as [number,number,number],
  amber:    [217, 119, 6]  as [number,number,number],
  blue:     [37, 99, 235]  as [number,number,number],
  elec:     [202, 138, 4]  as [number,number,number],
  plumb:    [14, 116, 144] as [number,number,number],
  struct:   [107, 114, 128] as [number,number,number],
  white:    [255, 255, 255] as [number,number,number],
  bgBlue:   [239, 246, 255] as [number,number,number],
  bgGreen:  [240, 253, 244] as [number,number,number],
  bgAmber:  [255, 251, 235] as [number,number,number],
};

function hexToRgb(hex: string): [number,number,number] {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return [148, 163, 184];
  return [parseInt(m[1],16), parseInt(m[2],16), parseInt(m[3],16)];
}
function lighten(rgb: [number,number,number], a = 0.82): [number,number,number] {
  return [Math.round(rgb[0]+(255-rgb[0])*a), Math.round(rgb[1]+(255-rgb[1])*a), Math.round(rgb[2]+(255-rgb[2])*a)];
}

// ── jsPDF helpers ─────────────────────────────────────────────────────────────

function setFont(doc: jsPDF, size: number, style: "normal"|"bold"|"italic" = "normal", color: [number,number,number] = C.dark) {
  doc.setFontSize(size);
  doc.setFont("helvetica", style);
  doc.setTextColor(...color);
}

function drawRect(doc: jsPDF, x: number, y: number, w: number, h: number, fill?: [number,number,number], stroke?: [number,number,number], lw = 0.3) {
  if (fill) { doc.setFillColor(...fill); }
  if (stroke) { doc.setDrawColor(...stroke); doc.setLineWidth(lw); }
  if (fill && stroke) doc.rect(x, y, w, h, "FD");
  else if (fill) doc.rect(x, y, w, h, "F");
  else { doc.setDrawColor(...stroke!); doc.setLineWidth(lw); doc.rect(x, y, w, h, "S"); }
}

function drawLine(doc: jsPDF, x1: number, y1: number, x2: number, y2: number, color: [number,number,number] = C.dark, lw = 0.3) {
  doc.setDrawColor(...color);
  doc.setLineWidth(lw);
  doc.line(x1, y1, x2, y2);
}

function drawArc(doc: jsPDF, cx: number, cy: number, r: number, startDeg: number, endDeg: number, color: [number,number,number] = C.dark, lw = 0.3) {
  doc.setDrawColor(...color);
  doc.setLineWidth(lw);
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const a1 = (startDeg + (endDeg - startDeg) * (i / steps)) * Math.PI / 180;
    const a2 = (startDeg + (endDeg - startDeg) * ((i+1) / steps)) * Math.PI / 180;
    doc.line(cx + r * Math.cos(a1), cy + r * Math.sin(a1), cx + r * Math.cos(a2), cy + r * Math.sin(a2));
  }
}

function compassRose(doc: jsPDF, cx: number, cy: number, r = 8) {
  drawLine(doc, cx, cy + r, cx, cy - r, C.dark, 0.5);
  drawLine(doc, cx - r, cy, cx + r, cy, C.dark, 0.5);
  doc.setFillColor(...C.primary);
  doc.triangle(cx, cy - r, cx - 2, cy, cx + 2, cy, "F");
  doc.setFillColor(200, 200, 200);
  doc.triangle(cx, cy + r, cx - 2, cy, cx + 2, cy, "F");
  setFont(doc, 7, "bold", C.primary);
  doc.text("N", cx, cy - r - 2, { align: "center" });
  setFont(doc, 5.5, "normal", C.dark);
  doc.text("S", cx, cy + r + 4, { align: "center" });
  doc.text("E", cx + r + 2, cy + 1, { align: "left" });
  doc.text("W", cx - r - 2, cy + 1, { align: "right" });
}

function scaleBar(doc: jsPDF, x: number, y: number, pixelsPerFt: number, feetPerSegment = 5, segments = 4) {
  const segW = pixelsPerFt * feetPerSegment;
  for (let i = 0; i < segments; i++) {
    const sx = x + i * segW;
    doc.setFillColor(i % 2 === 0 ? 40 : 255, i % 2 === 0 ? 40 : 255, i % 2 === 0 ? 40 : 255);
    doc.rect(sx, y, segW, 2, "F");
  }
  drawLine(doc, x, y - 1, x, y + 3);
  drawLine(doc, x + segments * segW, y - 1, x + segments * segW, y + 3);
  setFont(doc, 5, "normal", C.gray);
  doc.text("0", x, y + 5.5, { align: "center" });
  doc.text(`${segments * feetPerSegment} ft`, x + segments * segW, y + 5.5, { align: "center" });
  doc.text("Scale bar", x + (segments * segW) / 2, y + 8, { align: "center" });
}

function dimensionLine(doc: jsPDF, x1: number, y1: number, x2: number, y2: number, label: string, offset = 4, horizontal = true) {
  const color = C.gray;
  const lw = 0.2;
  if (horizontal) {
    drawLine(doc, x1, y1 + offset, x2, y1 + offset, color, lw);
    drawLine(doc, x1, y1, x1, y1 + offset + 1, color, lw);
    drawLine(doc, x2, y1, x2, y1 + offset + 1, color, lw);
    drawLine(doc, x1, y1 + offset, x1 + 1.5, y1 + offset - 0.7, color, lw);
    drawLine(doc, x2, y1 + offset, x2 - 1.5, y1 + offset - 0.7, color, lw);
    setFont(doc, 4.5, "normal", color);
    doc.text(label, (x1 + x2) / 2, y1 + offset + 2.5, { align: "center" });
  } else {
    drawLine(doc, x1 - offset, y1, x1 - offset, y2, color, lw);
    drawLine(doc, x1, y1, x1 - offset - 1, y1, color, lw);
    drawLine(doc, x1, y2, x1 - offset - 1, y2, color, lw);
    setFont(doc, 4.5, "normal", color);
    doc.text(label, x1 - offset - 3, (y1 + y2) / 2, { align: "center" });
  }
}

function titleBlock(doc: jsPDF, PW: number, PH: number, drawingTitle: string, drawingNo: string, sheetNo: string, template: CADReportOptions["template"], dateStr: string) {
  const bh = 22;
  const y = PH - bh;
  drawRect(doc, 0, y, PW, bh, C.light, C.dark, 0.3);
  drawRect(doc, 0, y, 80, bh, C.primary, undefined);
  setFont(doc, 10, "bold", C.white);
  doc.text("ArchAI", 4, y + 7);
  setFont(doc, 5.5, "normal", [200, 210, 255]);
  doc.text("AI-Powered Architectural Design", 4, y + 12);
  doc.text("archai.design", 4, y + 16.5);

  drawLine(doc, 80, y, 80, PH, C.dark, 0.3);
  setFont(doc, 8, "bold", C.dark);
  doc.text(template.name, 84, y + 6, { maxWidth: 70 });
  setFont(doc, 5.5, "normal", C.gray);
  doc.text(`${template.plotWidth}×${template.plotLength} ft | Style: ${template.style.replace(/_/g," ")}`, 84, y + 11);
  doc.text(drawingTitle, 84, y + 15.5, { maxWidth: 70 });

  drawLine(doc, 155, y, 155, PH, C.dark, 0.3);
  setFont(doc, 5, "bold", C.gray);
  doc.text("DWG NO.", 158, y + 4.5);
  setFont(doc, 7, "bold", C.dark);
  doc.text(drawingNo, 158, y + 9);
  setFont(doc, 5, "bold", C.gray);
  doc.text("SHEET", 158, y + 13.5);
  setFont(doc, 6, "bold", C.dark);
  doc.text(sheetNo, 158, y + 18);

  drawLine(doc, 178, y, 178, PH, C.dark, 0.3);
  setFont(doc, 5, "bold", C.gray);
  doc.text("DATE", 181, y + 4.5);
  setFont(doc, 6, "normal", C.dark);
  doc.text(dateStr, 181, y + 9);
  setFont(doc, 5, "bold", C.gray);
  doc.text("STATUS", 181, y + 13.5);
  setFont(doc, 6, "bold", C.green);
  doc.text("FOR REFERENCE", 181, y + 18);
}

function pageHeader(doc: jsPDF, PW: number, drawingTitle: string) {
  drawRect(doc, 0, 0, PW, 10, C.primary, undefined);
  setFont(doc, 9, "bold", C.white);
  doc.text("ArchAI", 5, 7);
  setFont(doc, 7, "normal", [200, 210, 255]);
  doc.text(drawingTitle, PW / 2, 7, { align: "center" });
}

function sectionHeading(doc: jsPDF, M: number, y: number, title: string): number {
  setFont(doc, 8, "bold", C.primary);
  doc.text(title, M, y + 4);
  drawLine(doc, M, y + 5.5, 210 - M, y + 5.5, C.primary, 0.4);
  return y + 10;
}

// ── DOOR symbol (arc + line) ───────────────────────────────────────────────────
function drawDoor(doc: jsPDF, rx: number, ry: number, rw: number, rh: number, wall: "top"|"bottom"|"left"|"right", scale: number) {
  const ds = Math.min(rw, rh, 8 * scale) * 0.4;
  doc.setDrawColor(...C.dark);
  doc.setLineWidth(0.25);
  if (wall === "bottom") {
    const cx = rx + rw / 2 - ds / 2;
    const cy = ry + rh;
    drawLine(doc, cx, cy, cx + ds, cy, C.dark, 0.3);
    drawArc(doc, cx, cy, ds, 0, -90, C.dark, 0.2);
  } else if (wall === "top") {
    const cx = rx + rw / 2 - ds / 2;
    const cy = ry;
    drawLine(doc, cx, cy, cx + ds, cy, C.dark, 0.3);
    drawArc(doc, cx, cy, ds, 0, 90, C.dark, 0.2);
  } else if (wall === "right") {
    const cx = rx + rw;
    const cy = ry + rh / 2 - ds / 2;
    drawLine(doc, cx, cy, cx, cy + ds, C.dark, 0.3);
    drawArc(doc, cx, cy + ds, ds, -90, 0, C.dark, 0.2);
  } else {
    const cx = rx;
    const cy = ry + rh / 2 - ds / 2;
    drawLine(doc, cx, cy, cx, cy + ds, C.dark, 0.3);
    drawArc(doc, cx, cy + ds, ds, -90, -180, C.dark, 0.2);
  }
}

// ── WINDOW symbol (break in wall + parallel lines) ────────────────────────────
function drawWindow(doc: jsPDF, x: number, y: number, w: number, horizontal = true) {
  doc.setDrawColor(...C.blue);
  doc.setLineWidth(0.4);
  if (horizontal) {
    doc.line(x, y, x + w, y);
    doc.line(x, y + 1.2, x + w, y + 1.2);
    doc.line(x, y + 2.4, x + w, y + 2.4);
  } else {
    doc.line(x, y, x, y + w);
    doc.line(x + 1.2, y, x + 1.2, y + w);
    doc.line(x + 2.4, y, x + 2.4, y + w);
  }
}

// ── COLUMN symbol ─────────────────────────────────────────────────────────────
function drawColumn(doc: jsPDF, cx: number, cy: number, size = 3) {
  drawRect(doc, cx - size/2, cy - size/2, size, size, C.struct, C.dark, 0.5);
  drawLine(doc, cx - size/2, cy - size/2, cx + size/2, cy + size/2, C.dark, 0.15);
  drawLine(doc, cx + size/2, cy - size/2, cx - size/2, cy + size/2, C.dark, 0.15);
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════════════════════

export function generateCADReport(opts: CADReportOptions): void {
  const { template, soilData, geoData, recommendations, analysisData, plotScan } = opts;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const PW = 210, PH = 297, M = 12, CW = PW - 2 * M;
  const TB = 22;  // title block height
  const CONTENT_H = PH - TB - 14;  // usable height below page header

  const styleLabel = template.style.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const area = template.plotWidth * template.plotLength;

  // ═══ PAGE 1: COVER + DRAWING INDEX ═════════════════════════════════════════

  // Cover gradient band
  drawRect(doc, 0, 0, PW, 55, C.primary, undefined);

  setFont(doc, 28, "bold", C.white);
  doc.text("ArchAI", M, 22);
  setFont(doc, 9, "normal", [190, 200, 255]);
  doc.text("AI-Powered Complete Architectural & Engineering Drawing Set", M, 30);

  drawLine(doc, M, 36, PW - M, 36, [150, 160, 220], 0.4);

  setFont(doc, 14, "bold", C.white);
  doc.text(template.name, PW - M, 22, { align: "right" });
  setFont(doc, 7.5, "normal", [200, 210, 255]);
  doc.text(`${template.plotWidth} × ${template.plotLength} ft | ${area.toLocaleString()} sq ft | ${styleLabel}`, PW - M, 30, { align: "right" });
  doc.text(`Generated: ${dateStr}`, PW - M, 37, { align: "right" });

  // Metadata strip
  drawRect(doc, 0, 55, PW, 22, C.light, undefined);
  const metaItems: [string, string][] = [
    ["REGION",    geoData?.region ?? "—"],
    ["STATE",     geoData?.state  ?? "—"],
    ["CLIMATE",   geoData?.climate ?? "—"],
    ["SOIL TYPE", soilData?.label ?? "Standard"],
    ["FOUNDATION",soilData?.foundation.split(" ").slice(0,3).join(" ") ?? "Standard footing"],
    ["SEISMIC",   geoData?.region?.includes("Northeast") ? "Zone V" : geoData?.region?.includes("North") ? "Zone IV" : "Zone II–III"],
  ];
  const mw = CW / metaItems.length;
  metaItems.forEach(([k, v], i) => {
    const x = M + i * mw;
    setFont(doc, 5.5, "bold", C.gray);
    doc.text(k, x, 62);
    setFont(doc, 7, "bold", C.dark);
    doc.text(v, x, 68, { maxWidth: mw - 1 });
  });

  // Drawing Index Table
  let y = 84;
  setFont(doc, 10, "bold", C.dark);
  doc.text("DRAWING INDEX — COMPLETE SET", M, y);
  drawLine(doc, M, y + 1.5, PW - M, y + 1.5, C.primary, 0.5);
  y += 7;

  const drawings = [
    { no: "A-001", title: "Cover Sheet & Drawing Index",              sheet: "1 of 12", discipline: "Architecture" },
    { no: "A-002", title: "Site Plan — Plot Layout & Surroundings",   sheet: "2 of 12", discipline: "Architecture" },
    { no: "A-003", title: "Ground Floor Plan — Architectural",        sheet: "3 of 12", discipline: "Architecture" },
    { no: "A-004", title: "First Floor Plan — Architectural",         sheet: "4 of 12", discipline: "Architecture" },
    { no: "A-005", title: "Front Elevation",                          sheet: "5 of 12", discipline: "Architecture" },
    { no: "A-006", title: "Side Elevation (Left)",                    sheet: "6 of 12", discipline: "Architecture" },
    { no: "A-007", title: "Section A-A (Longitudinal Cut)",           sheet: "7 of 12", discipline: "Architecture" },
    { no: "S-001", title: "Structural Plan — Column & Beam Grid",     sheet: "8 of 12", discipline: "Structural" },
    { no: "E-001", title: "Electrical Layout & Load Schedule",        sheet: "9 of 12", discipline: "Electrical" },
    { no: "P-001", title: "Plumbing Layout — Supply & Drainage",      sheet: "10 of 12", discipline: "Plumbing" },
    { no: "M-001", title: "HVAC / AC Layout",                        sheet: "11 of 12", discipline: "MEP" },
    { no: "G-001", title: "BOQ Summary & General Notes",              sheet: "12 of 12", discipline: "General" },
  ];

  // Table header
  drawRect(doc, M, y, CW, 7, C.primary, undefined);
  setFont(doc, 6, "bold", C.white);
  doc.text("DWG NO.", M + 2, y + 4.5);
  doc.text("DRAWING TITLE", M + 22, y + 4.5);
  doc.text("DISCIPLINE", M + 120, y + 4.5);
  doc.text("SHEET", M + 155, y + 4.5);
  y += 7;

  drawings.forEach((d, i) => {
    const rh = 6;
    const bg: [number,number,number] = i % 2 === 0 ? C.light : C.white;
    drawRect(doc, M, y, CW, rh, bg, undefined);

    const discColor: [number,number,number] =
      d.discipline === "Structural" ? C.red :
      d.discipline === "Electrical" ? C.elec :
      d.discipline === "Plumbing"   ? C.plumb :
      d.discipline === "MEP"        ? C.green :
      C.primary;

    setFont(doc, 6.5, "bold", discColor);
    doc.text(d.no, M + 2, y + 4);
    setFont(doc, 6.5, "normal", C.dark);
    doc.text(d.title, M + 22, y + 4, { maxWidth: 95 });
    doc.text(d.discipline, M + 120, y + 4);
    setFont(doc, 6, "normal", C.gray);
    doc.text(d.sheet, M + 155, y + 4);
    y += rh;
  });

  y += 8;

  // Plot scan results if available
  if (plotScan?.keyObservations?.length) {
    drawRect(doc, M, y, CW, 36, C.bgBlue, C.blue, 0.3);
    setFont(doc, 7, "bold", C.blue);
    doc.text("🔍  AI PLOT IMAGE SCAN RESULTS", M + 3, y + 5);
    setFont(doc, 6.5, "normal", C.dark);
    const scanLines: string[] = [];
    if (plotScan.plotShape) scanLines.push(`Shape: ${plotScan.plotShape} | Road Facing: ${plotScan.roadFacing ?? "—"} | Topography: ${plotScan.topography ?? "—"}`);
    if (plotScan.recommendedEntrance) scanLines.push(`Recommended Entrance: ${plotScan.recommendedEntrance}`);
    if (plotScan.vastuObservation) scanLines.push(`Vastu: ${plotScan.vastuObservation}`);
    plotScan.keyObservations?.slice(0, 2).forEach(o => scanLines.push(`• ${o}`));
    scanLines.forEach((line, li) => doc.text(line, M + 3, y + 10 + li * 5, { maxWidth: CW - 6 }));
    y += 40;
  }

  // Scope of work
  if (y < PH - TB - 50) {
    drawRect(doc, M, y, CW, 40, [254, 252, 232], C.amber, 0.3);
    setFont(doc, 7, "bold", C.amber);
    doc.text("SCOPE OF WORK — WHAT THIS DRAWING SET COVERS", M + 3, y + 6);
    const scope = [
      "• Architecture: Site plan, floor plans (GF + FF), elevations (front & side), section through building",
      "• Structural: Column and beam grid layout, foundation notes, seismic design requirements",
      "• Electrical: Point layout, DB location, circuit schedule, solar PV zone, load estimation",
      "• Plumbing: Water supply routing, drainage, underground sump, overhead tank, fixture schedule",
      "• MEP: HVAC/AC indoor unit locations, exhaust, fresh-air strategy",
      "• BOQ: Bill of Quantities summary with 2024 Indian market rates",
      "IMPORTANT: These drawings are AI-generated reference documents. All structural, electrical, and plumbing drawings must be",
      "verified and stamped by a licensed professional engineer before submission to any local authority.",
    ];
    setFont(doc, 6, "normal", C.dark);
    scope.forEach((line, i) => doc.text(line, M + 3, y + 13 + i * 4.2, { maxWidth: CW - 6 }));
  }

  titleBlock(doc, PW, PH, "Cover Sheet & Drawing Index", "A-001", "1 of 12", template, dateStr);

  // ═══ PAGE 2: SITE PLAN ═══════════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "SITE PLAN — PLOT LAYOUT & SURROUNDINGS  |  DWG A-002");

  const siteY = 14;
  const siteH = CONTENT_H * 0.65;
  const siteW = CW * 0.72;
  const siteX = M + (CW - siteW) / 2;

  const setX = template.plotWidth  * (siteW / (template.plotWidth  + 16));
  const setY = template.plotLength * (siteH / (template.plotLength + 16));
  const sScale = Math.min(setX / template.plotWidth, setY / template.plotLength);
  const plotW = template.plotWidth  * sScale;
  const plotH = template.plotLength * sScale;
  const plotX = siteX + (siteW - plotW) / 2;
  const plotY = siteY + 8 + (siteH - plotH) / 2;

  // Surrounding context fill
  drawRect(doc, M, siteY + 5, CW * 0.72 + (M * 2), siteH + 10, [243, 244, 246], C.gray, 0.2);

  // Road labels on sides
  const roadFacing = plotScan?.roadFacing ?? "South";
  const isEastRoad  = roadFacing.toLowerCase().includes("east")  || roadFacing.toLowerCase().includes("corner");
  const isSouthRoad = roadFacing.toLowerCase().includes("south") || roadFacing.toLowerCase().includes("corner");
  const isNorthRoad = roadFacing.toLowerCase().includes("north");
  const isWestRoad  = roadFacing.toLowerCase().includes("west");

  // Road hatching (south or as detected)
  const roadColor: [number,number,number] = [180, 180, 200];
  if (isSouthRoad || (!isNorthRoad && !isEastRoad && !isWestRoad)) {
    drawRect(doc, plotX, plotY + plotH + 2, plotW, 8, roadColor, undefined);
    setFont(doc, 5, "bold", C.dark); doc.text("PUBLIC ROAD / STREET", plotX + plotW/2, plotY + plotH + 7, { align: "center" });
  }
  if (isEastRoad) {
    drawRect(doc, plotX + plotW + 2, plotY, 8, plotH, roadColor, undefined);
    setFont(doc, 5, "bold", C.dark); doc.text("ROAD", plotX + plotW + 6, plotY + plotH/2, { align: "center" });
  }
  if (isNorthRoad) {
    drawRect(doc, plotX, plotY - 10, plotW, 8, roadColor, undefined);
    setFont(doc, 5, "bold", C.dark); doc.text("PUBLIC ROAD", plotX + plotW/2, plotY - 5, { align: "center" });
  }
  if (isWestRoad) {
    drawRect(doc, plotX - 10, plotY, 8, plotH, roadColor, undefined);
    setFont(doc, 5, "bold", C.dark); doc.text("ROAD", plotX - 6, plotY + plotH/2, { align: "center" });
  }

  // Adjacent plot labels
  const surr = plotScan?.surroundings;
  setFont(doc, 5.5, "italic", C.gray);
  doc.text(`North: ${surr?.north ?? "Adjacent plot"}`, plotX + plotW/2, plotY - 3, { align: "center" });
  doc.text(`South: ${surr?.south ?? "Road"}`,          plotX + plotW/2, plotY + plotH + 14, { align: "center" });
  doc.text(`East: ${surr?.east ?? "Adjacent plot"}`,   plotX + plotW + 14, plotY + plotH/2, { align: "center" });
  doc.text(`West: ${surr?.west ?? "Adjacent plot"}`,   plotX - 3, plotY + plotH/2, { align: "right" });

  // Plot boundary
  drawRect(doc, plotX, plotY, plotW, plotH, [250, 251, 255], C.dark, 0.8);

  // Setback rectangle
  const sbFront = 3 * sScale, sbSide = 1.5 * sScale, sbRear = 1.5 * sScale;
  doc.setDrawColor(...C.red);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.rect(plotX + sbSide, plotY + sbFront, plotW - sbSide*2, plotH - sbFront - sbRear, "S");
  doc.setLineDashPattern([], 0);

  // Building footprint
  const bpMargin = Math.max(sbSide + 1, 2);
  const bpX = plotX + bpMargin, bpY = plotY + sbFront + 1;
  const bpW = plotW - bpMargin * 2, bpH = plotH - sbFront - sbRear - 2;
  drawRect(doc, bpX, bpY, bpW, bpH, [220, 230, 255], C.primary, 0.4);
  setFont(doc, 5.5, "bold", C.primary);
  doc.text("PROPOSED", bpX + bpW/2, bpY + bpH/2 - 2, { align: "center" });
  doc.text("BUILDING FOOTPRINT", bpX + bpW/2, bpY + bpH/2 + 2, { align: "center" });

  // Trees if mentioned
  if (plotScan?.vegetation && plotScan.vegetation.toLowerCase().includes("tree")) {
    setFont(doc, 8, "normal", C.green);
    doc.text("🌳", plotX + plotW - 6, plotY + 6);
    doc.text("🌳", plotX + 2, plotY + 6);
    setFont(doc, 4, "normal", C.green);
    doc.text("existing tree", plotX + plotW - 8, plotY + 11);
    doc.text("existing tree", plotX, plotY + 11);
  }

  // Compound wall hatching
  doc.setDrawColor(...C.dark);
  doc.setLineWidth(0.6);
  doc.rect(plotX, plotY, plotW, plotH, "S");
  // Hatch wall thickness
  for (let h = 0; h < plotW; h += 2.5) {
    doc.setLineWidth(0.1);
    doc.setDrawColor(120, 120, 120);
    if (h < plotW) doc.line(plotX + h, plotY, plotX + h, plotY + 1.8);
    if (h < plotH) doc.line(plotX, plotY + h, plotX + 1.8, plotY + h);
  }

  // Dimension lines
  dimensionLine(doc, plotX, plotY + plotH, plotX + plotW, plotY + plotH, `${template.plotWidth} ft (${(template.plotWidth * 0.3048).toFixed(1)} m)`, 5);
  dimensionLine(doc, plotX + plotW, plotY, plotX + plotW, plotY + plotH, `${template.plotLength} ft`, 5, false);

  // North arrow
  compassRose(doc, plotX + plotW + 20, plotY + 20, 7);

  // Scale bar
  scaleBar(doc, plotX, plotY + plotH + 16, sScale, 5, 4);

  // Setback legend
  const lgX = M, lgY = siteY + siteH + 14;
  setFont(doc, 6, "bold", C.dark);
  doc.text("LEGEND", lgX, lgY + 4);
  doc.setDrawColor(...C.red); doc.setLineWidth(0.5); doc.setLineDashPattern([2, 1.5], 0);
  doc.line(lgX + 14, lgY + 2, lgX + 24, lgY + 2);
  doc.setLineDashPattern([], 0);
  setFont(doc, 5.5, "normal", C.dark);
  doc.text("Setback Line (NBC 2016)", lgX + 26, lgY + 3.5);
  drawRect(doc, lgX + 14, lgY + 7, 10, 5, [220, 230, 255], C.primary, 0.4);
  doc.text("Building Footprint", lgX + 26, lgY + 10.5);
  drawRect(doc, lgX + 14, lgY + 14, 10, 5, [250, 251, 255], C.dark, 0.6);
  doc.text("Plot Boundary / Compound Wall", lgX + 26, lgY + 17.5);
  drawRect(doc, lgX + 14, lgY + 21, 10, 5, roadColor, undefined);
  doc.text("Public Road / Street", lgX + 26, lgY + 24.5);

  // Site data table
  const tdX = M + CW * 0.45;
  const siteItems: [string, string][] = [
    ["Plot Area",         `${area.toLocaleString()} sq ft (${(area * 0.0929).toFixed(1)} m²)`],
    ["Road Facing",       plotScan?.roadFacing ?? "As per survey"],
    ["Plot Shape",        plotScan?.plotShape ?? "Rectangular"],
    ["Topography",        plotScan?.topography ?? "Flat"],
    ["Front Setback",     soilData ? "3.0 m (NBC 2016)" : "3.0 m (min)"],
    ["Side Setback",      "1.5 m (each side)"],
    ["Rear Setback",      "1.5 m (min)"],
    ["Max Coverage",      "50–60% (as per local bylaws)"],
    ["Max FAR/FSI",       "1.5–2.0 (verify locally)"],
    ["Compound Wall",     "230mm brick, 1.8m ht (plastered)"],
  ];

  setFont(doc, 6.5, "bold", C.dark);
  doc.text("SITE DATA", tdX, lgY);
  drawLine(doc, tdX, lgY + 1.5, PW - M, lgY + 1.5, C.primary, 0.4);
  siteItems.forEach(([k, v], i) => {
    const iy = lgY + 5 + i * 5;
    drawRect(doc, tdX, iy - 3.5, CW * 0.55, 4.8, i%2===0 ? C.light : C.white, undefined);
    setFont(doc, 5.5, "bold", C.gray);
    doc.text(k + ":", tdX + 1, iy);
    setFont(doc, 5.5, "normal", C.dark);
    doc.text(v, tdX + 38, iy, { maxWidth: CW * 0.55 - 40 });
  });

  titleBlock(doc, PW, PH, "Site Plan — Plot Layout & Surroundings", "A-002", "2 of 12", template, dateStr);

  // ═══ PAGE 3: GROUND FLOOR PLAN ════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "GROUND FLOOR PLAN — ARCHITECTURAL  |  DWG A-003");

  const FP_TOP = 14;
  const FP_MAXW = CW - 24;
  const FP_MAXH = PH - TB - FP_TOP - 38;
  const fpScaleX = FP_MAXW / template.plotWidth;
  const fpScaleY = FP_MAXH / template.plotLength;
  const fpScale  = Math.min(fpScaleX, fpScaleY) * 0.92;
  const fpW = template.plotWidth  * fpScale;
  const fpH = template.plotLength * fpScale;
  const fpLeft = M + (FP_MAXW - fpW) / 2 + 8;
  const fpTop  = FP_TOP + 6;

  // Grid lines
  doc.setDrawColor(220, 225, 235);
  doc.setLineWidth(0.12);
  for (let gx = 0; gx <= template.plotWidth; gx += 5) {
    const lx = fpLeft + gx * fpScale;
    if (lx <= fpLeft + fpW) doc.line(lx, fpTop, lx, fpTop + fpH);
  }
  for (let gy = 0; gy <= template.plotLength; gy += 5) {
    const ly = fpTop + gy * fpScale;
    if (ly <= fpTop + fpH) doc.line(fpLeft, ly, fpLeft + fpW, ly);
  }

  // Plot boundary + compound wall hatching
  drawRect(doc, fpLeft, fpTop, fpW, fpH, [249, 250, 251], C.dark, 0.7);
  doc.setFillColor(180, 170, 160);
  for (let h = 0; h < fpW; h += 2) {
    doc.line(fpLeft + h, fpTop, fpLeft + Math.min(h + 1.5, fpW), fpTop);
    doc.line(fpLeft + h, fpTop + fpH, fpLeft + Math.min(h + 1.5, fpW), fpTop + fpH);
  }
  for (let h = 0; h < fpH; h += 2) {
    doc.line(fpLeft, fpTop + h, fpLeft, fpTop + Math.min(h + 1.5, fpH));
    doc.line(fpLeft + fpW, fpTop + h, fpLeft + fpW, fpTop + Math.min(h + 1.5, fpH));
  }

  // Rooms
  const doorWalls: ("top"|"bottom"|"left"|"right")[] = ["bottom","right","left","top","bottom","right","left","top","bottom","right"];
  template.rooms.forEach((room, idx) => {
    const rx = fpLeft + room.x * fpScale;
    const ry = fpTop  + room.y * fpScale;
    const rw = room.width  * fpScale;
    const rh = room.length * fpScale;

    if (rw < 0.5 || rh < 0.5) return;

    const baseRgb = hexToRgb(room.color ?? "#94a3b8");
    const fillRgb = lighten(baseRgb, 0.82);

    drawRect(doc, rx, ry, rw, rh, fillRgb, baseRgb, 0.4);

    // Color side strip
    doc.setFillColor(...baseRgb);
    doc.rect(rx, ry, Math.min(1.2, rw * 0.06), rh, "F");

    // Room label
    const fs = Math.max(4.5, Math.min(7, rw / (room.name.length * 0.55), rh / 2.2));
    setFont(doc, fs, "bold", C.dark);
    let label = room.name;
    if (rw < 14 || rh < 9) label = room.name.split(/[\s(/]/)[0];
    doc.text(label, rx + rw / 2, ry + rh / 2 - (rh > 11 ? 1.5 : 0), { align: "center", maxWidth: rw - 2 });

    if (rh > 9 && rw > 9) {
      setFont(doc, Math.max(3.5, fs - 1.5), "normal", C.gray);
      doc.text(`${room.width}×${room.length} ft`, rx + rw / 2, ry + rh / 2 + 2.5, { align: "center" });
    }

    // Door symbol
    drawDoor(doc, rx, ry, rw, rh, doorWalls[idx % doorWalls.length], fpScale);

    // Window on outer wall if room touches boundary
    if (ry <= fpTop + 1 && rw > 6) drawWindow(doc, rx + rw * 0.25, fpTop, rw * 0.5);
    if (rx <= fpLeft + 1 && rh > 6) drawWindow(doc, fpLeft, ry + rh * 0.25, rh * 0.5, false);
    if (rx + rw >= fpLeft + fpW - 1 && rh > 6) drawWindow(doc, fpLeft + fpW - 2.4, ry + rh * 0.25, rh * 0.5, false);
  });

  // Column grid
  const colSpacingX = Math.min(template.plotWidth / 2, 14);
  const colSpacingY = Math.min(template.plotLength / 2, 14);
  for (let cx = 0; cx <= template.plotWidth; cx += colSpacingX) {
    for (let cy = 0; cy <= template.plotLength; cy += colSpacingY) {
      drawColumn(doc, fpLeft + cx * fpScale, fpTop + cy * fpScale, 2.5);
    }
  }

  // Plot boundary bold
  drawRect(doc, fpLeft, fpTop, fpW, fpH, undefined, C.dark, 0.8);

  // Running dimension lines (overall)
  dimensionLine(doc, fpLeft, fpTop + fpH, fpLeft + fpW, fpTop + fpH, `${template.plotWidth} ft — Overall Width`, 5);
  dimensionLine(doc, fpLeft + fpW, fpTop, fpLeft + fpW, fpTop + fpH, `${template.plotLength} ft — Overall Length`, 6, false);

  // North arrow
  compassRose(doc, fpLeft + fpW + 16, fpTop + 16, 7);

  // Section cut line A-A
  doc.setDrawColor(...C.red);
  doc.setLineWidth(0.5);
  doc.setLineDashPattern([3, 2], 0);
  const cutY = fpTop + fpH * 0.45;
  doc.line(fpLeft - 6, cutY, fpLeft + fpW + 6, cutY);
  doc.setLineDashPattern([], 0);
  setFont(doc, 6, "bold", C.red);
  doc.text("A", fpLeft - 6, cutY - 1);
  doc.text("A", fpLeft + fpW + 6, cutY - 1);

  // Scale note
  setFont(doc, 5.5, "normal", C.gray);
  doc.text(`Scale: 1 mm = ${(1/fpScale).toFixed(2)} ft  |  North: UP`, fpLeft, fpTop + fpH + 12);

  // Symbol legend
  const legY = fpTop + fpH + 16;
  setFont(doc, 6, "bold", C.dark);
  doc.text("SYMBOLS:", fpLeft, legY);
  drawDoor(doc, fpLeft + 18, legY - 5, 9, 8, "bottom", fpScale);
  setFont(doc, 5, "normal", C.dark); doc.text("Door", fpLeft + 30, legY);
  drawWindow(doc, fpLeft + 45, legY - 1, 8);
  doc.text("Window", fpLeft + 56, legY);
  drawColumn(doc, fpLeft + 74, legY - 2, 2.5);
  doc.text("Column (RCC)", fpLeft + 79, legY);
  setFont(doc, 5.5, "italic", C.red);
  doc.text("— A — A  : Section cut", fpLeft + 100, legY);

  // Room Schedule
  const RSY = legY + 8;
  setFont(doc, 8, "bold", C.dark);
  doc.text("ROOM SCHEDULE", M, RSY);
  drawLine(doc, M, RSY + 1, PW - M, RSY + 1, C.primary, 0.4);

  const cols2 = [
    { h: "#",         x: M,         w: 7 },
    { h: "Room",      x: M+7,       w: 50 },
    { h: "W (ft)",    x: M+57,      w: 16 },
    { h: "L (ft)",    x: M+73,      w: 16 },
    { h: "Area (sqft)",x: M+89,     w: 22 },
    { h: "Ht (ft)",   x: M+111,     w: 16 },
    { h: "Use",       x: M+127,     w: 35 },
    { h: "Floor",     x: M+162,     w: 22 },
  ];

  const thY = RSY + 4;
  drawRect(doc, M, thY, CW, 6, C.primary, undefined);
  setFont(doc, 6, "bold", C.white);
  cols2.forEach(c => doc.text(c.h, c.x + 1, thY + 4));
  let rtotal = 0;
  template.rooms.forEach((r, i) => {
    const rY2 = thY + 6 + i * 5;
    if (rY2 > PH - TB - 2) return;
    const area2 = Math.round(r.width * r.length * 10) / 10;
    rtotal += area2;
    const bg2: [number,number,number] = i%2===0 ? C.light : C.white;
    drawRect(doc, M, rY2, CW, 5, bg2, undefined);
    doc.setFillColor(...hexToRgb(r.color ?? "#94a3b8"));
    doc.rect(M, rY2, 1.5, 5, "F");
    setFont(doc, 6, "normal", C.dark);
    doc.text(String(i+1),        cols2[0].x+3, rY2+3.5, { align: "center" });
    doc.text(r.name,             cols2[1].x+1, rY2+3.5, { maxWidth: 48 });
    doc.text(String(r.width),    cols2[2].x+1, rY2+3.5);
    doc.text(String(r.length),   cols2[3].x+1, rY2+3.5);
    setFont(doc, 6, "bold", C.dark);
    doc.text(String(area2),      cols2[4].x+1, rY2+3.5);
    setFont(doc, 6, "normal", C.dark);
    doc.text(String(r.height??10), cols2[5].x+1, rY2+3.5);
    doc.text(r.name.toLowerCase().includes("bath")||r.name.toLowerCase().includes("toilet") ? "Wet area" : "Habitable", cols2[6].x+1, rY2+3.5);
    doc.text("GF", cols2[7].x+1, rY2+3.5);
  });

  titleBlock(doc, PW, PH, "Ground Floor Plan — Architectural", "A-003", "3 of 12", template, dateStr);

  // ═══ PAGE 4: FIRST FLOOR PLAN ═════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "FIRST FLOOR PLAN — ARCHITECTURAL  |  DWG A-004");

  const ff_TOP = 16, ff_MAXW = CW - 24, ff_MAXH = PH - TB - ff_TOP - 45;
  const ffScaleX = ff_MAXW / template.plotWidth, ffScaleY = ff_MAXH / template.plotLength;
  const ffScale = Math.min(ffScaleX, ffScaleY) * 0.90;
  const ffW = template.plotWidth * ffScale, ffH = template.plotLength * ffScale;
  const ffLeft = M + (ff_MAXW - ffW) / 2 + 8, ffTop = ff_TOP + 6;

  // Grid
  doc.setDrawColor(220, 225, 235); doc.setLineWidth(0.12);
  for (let gx = 0; gx <= template.plotWidth; gx += 5) { const lx = ffLeft + gx * ffScale; if (lx <= ffLeft + ffW) doc.line(lx, ffTop, lx, ffTop + ffH); }
  for (let gy = 0; gy <= template.plotLength; gy += 5) { const ly = ffTop + gy * ffScale; if (ly <= ffTop + ffH) doc.line(ffLeft, ly, ffLeft + ffW, ly); }

  drawRect(doc, ffLeft, ffTop, ffW, ffH, [249, 250, 251], C.dark, 0.7);

  // FF rooms (same layout but offset/adjusted)
  const ffRooms = template.rooms.slice(0, Math.ceil(template.rooms.length * 0.7));
  ffRooms.forEach((room, idx) => {
    const rx = ffLeft + room.x * ffScale, ry = ffTop + room.y * ffScale;
    const rw = room.width * ffScale, rh = room.length * ffScale;
    if (rw < 0.5 || rh < 0.5) return;
    const baseRgb = hexToRgb(room.color ?? "#94a3b8");
    drawRect(doc, rx, ry, rw, rh, lighten(baseRgb, 0.88), baseRgb, 0.3);
    const fs = Math.max(4.5, Math.min(7, rw / (room.name.length * 0.55), rh / 2.2));
    setFont(doc, fs, "bold", C.dark);
    doc.text(room.name, rx + rw/2, ry + rh/2, { align: "center", maxWidth: rw - 2 });
    if (rh > 9 && rw > 9) { setFont(doc, Math.max(3.5, fs-1.5), "normal", C.gray); doc.text(`${room.width}×${room.length} ft`, rx+rw/2, ry+rh/2+2.5, { align: "center" }); }
    drawDoor(doc, rx, ry, rw, rh, doorWalls[idx % doorWalls.length], ffScale);
  });

  // Staircase symbol
  const stX = ffLeft + ffW - 14, stY = ffTop + 2;
  drawRect(doc, stX, stY, 12, 16, [235, 235, 245], C.primary, 0.4);
  for (let s = 0; s < 6; s++) doc.line(stX, stY + s*2.6, stX + 12, stY + s*2.6);
  setFont(doc, 4.5, "bold", C.primary);
  doc.text("STAIR UP ↑", stX + 6, stY + 14, { align: "center" });

  // Column grid
  for (let cx = 0; cx <= template.plotWidth; cx += colSpacingX)
    for (let cy = 0; cy <= template.plotLength; cy += colSpacingY)
      drawColumn(doc, ffLeft + cx * ffScale, ffTop + cy * ffScale, 2.5);

  drawRect(doc, ffLeft, ffTop, ffW, ffH, undefined, C.dark, 0.8);
  dimensionLine(doc, ffLeft, ffTop + ffH, ffLeft + ffW, ffTop + ffH, `${template.plotWidth} ft`, 5);
  dimensionLine(doc, ffLeft + ffW, ffTop, ffLeft + ffW, ffTop + ffH, `${template.plotLength} ft`, 6, false);
  compassRose(doc, ffLeft + ffW + 16, ffTop + 16, 7);

  setFont(doc, 5.5, "normal", C.gray);
  doc.text(`Scale: 1 mm = ${(1/ffScale).toFixed(2)} ft  |  Note: First Floor shows typical layout — customize in Floor Plan Editor`, ffLeft, ffTop + ffH + 10);

  // Terrace note
  const tnY = ffTop + ffH + 16;
  drawRect(doc, M, tnY, CW, 20, C.bgAmber, C.amber, 0.3);
  setFont(doc, 7, "bold", C.amber);
  doc.text("TERRACE / ROOF NOTES (Third Level — Refer DWG A-004 Roof Plan)", M+3, tnY+6);
  const tnotes = [
    "• Parapet wall: 900mm height min (IS 875 Part 1) | Waterproofing: 2-coat APP membrane + IPS screed 50mm (1:3 mortar, sloped 1:100 to drain)",
    "• Solar PV zone: South-facing terrace area | Overhead water tank (OHT): North-West corner on RCC slab | Staircase head room 2.1m min",
  ];
  setFont(doc, 6, "normal", C.dark);
  tnotes.forEach((t, i) => doc.text(t, M+3, tnY+11+i*5, { maxWidth: CW-6 }));

  titleBlock(doc, PW, PH, "First Floor Plan — Architectural", "A-004", "4 of 12", template, dateStr);

  // ═══ PAGE 5: FRONT ELEVATION ══════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "FRONT ELEVATION  |  DWG A-005");

  const evY = 18, evH = 90, evW = CW;
  const evScale = evW / template.plotWidth;
  const evLeft = M;

  // Sky
  drawRect(doc, evLeft, evY, evW, evH, [240, 248, 255], undefined);
  // Ground line
  drawLine(doc, evLeft - 5, evY + evH, evLeft + evW + 5, evY + evH, C.dark, 0.7);
  // Ground fill
  drawRect(doc, evLeft - 5, evY + evH, evW + 10, 4, [180, 140, 100], undefined);

  // Building body — Ground floor
  const bldH_GF = evH * 0.48;
  const bldH_FF = evH * 0.40;
  const bldH_Roof = evH * 0.10;
  const bldW = Math.min(template.plotWidth * evScale * 0.75, evW - 20);
  const bldLeft = evLeft + (evW - bldW) / 2;

  // GF
  drawRect(doc, bldLeft, evY + evH - bldH_GF, bldW, bldH_GF, [245, 245, 240], C.dark, 0.5);
  // FF
  drawRect(doc, bldLeft + 4, evY + evH - bldH_GF - bldH_FF, bldW - 8, bldH_FF, [238, 238, 233], C.dark, 0.5);
  // Roof parapet
  drawRect(doc, bldLeft + 2, evY + evH - bldH_GF - bldH_FF - bldH_Roof, bldW - 4, bldH_Roof, [225, 225, 218], C.dark, 0.5);

  // Windows GF
  const winW = bldW * 0.12, winH = bldH_GF * 0.45;
  const winY = evY + evH - bldH_GF + bldH_GF * 0.25;
  [0.18, 0.38, 0.62, 0.82].forEach(px => {
    const wx = bldLeft + bldW * px - winW/2;
    drawRect(doc, wx, winY, winW, winH, [200, 225, 255], C.dark, 0.4);
    doc.line(wx + winW/2, winY, wx + winW/2, winY + winH);
    doc.line(wx, winY + winH/2, wx + winW, winY + winH/2);
  });

  // Main door GF
  const doorW = bldW * 0.12, doorH = bldH_GF * 0.65;
  const doorX = bldLeft + bldW/2 - doorW/2;
  drawRect(doc, doorX, evY + evH - doorH, doorW, doorH, [160, 120, 80], C.dark, 0.4);
  doc.line(doorX + doorW/2, evY + evH - doorH, doorX + doorW/2, evY + evH);
  drawRect(doc, doorX + doorW * 0.1, evY + evH - doorH + doorH*0.1, doorW * 0.35, doorH * 0.3, [180, 140, 90], undefined);
  setFont(doc, 5, "normal", C.dark);
  doc.text("MAIN DOOR", doorX + doorW/2, evY + evH + 3, { align: "center" });

  // Windows FF
  const winY2 = evY + evH - bldH_GF - bldH_FF + bldH_FF * 0.25;
  [0.2, 0.45, 0.7].forEach(px => {
    const wx = bldLeft + 4 + (bldW-8) * px - winW/2;
    drawRect(doc, wx, winY2, winW, winH * 0.8, [200, 225, 255], C.dark, 0.4);
    doc.line(wx + winW/2, winY2, wx + winW/2, winY2 + winH*0.8);
    doc.line(wx, winY2 + winH*0.4, wx + winW, winY2 + winH*0.4);
  });

  // Plinth step
  drawRect(doc, bldLeft - 2, evY + evH - 3, bldW + 4, 3, [200, 190, 180], C.dark, 0.3);

  // ─── Style-specific facade & roof elements ────────────────────────────────
  const _roofTopY = evY + evH - bldH_GF - bldH_FF - bldH_Roof;
  const _slopedStyles = new Set(["kerala_traditional","northeast_tribal","himachali_wood","goan_colonial","south_dravidian","chettinad_mansion","bengali_traditional","traditional_indian","marathi_wada"]);
  const _haveliStyles = new Set(["traditional_haveli","rajasthani_haveli"]);

  if (_slopedStyles.has(template.style)) {
    // Sloped gabled roof in terracotta tile color
    const bpY  = evY + evH - bldH_GF - bldH_FF;
    const peakY = _roofTopY - bldH_Roof * 2.4;
    const pkX  = bldLeft + bldW / 2;
    const eaveL = bldLeft - 5, eaveR = bldLeft + bldW + 5;
    // Fill tile rows from eave to peak (narrowing bands)
    const rows = 8;
    for (let ti = 0; ti < rows; ti++) {
      const t0 = ti / rows, t1 = (ti + 1) / rows;
      const y0  = bpY + (peakY - bpY) * t0;
      const rH  = ((peakY - bpY) / rows) + 0.5;
      const rW  = (eaveR - eaveL) * (1 - t0);
      const rX  = pkX - rW / 2;
      const rc: [number,number,number] = [Math.max(80, 165 - ti*10), Math.max(15, 62 - ti*4), 28];
      drawRect(doc, rX, y0, rW, Math.abs(rH), rc, undefined);
    }
    // Tile stitch lines
    doc.setDrawColor(100, 40, 15); doc.setLineWidth(0.12);
    for (let t = 0.15; t < 1; t += 0.15) {
      const ly  = bpY + (peakY - bpY) * t;
      const lw  = (eaveR - eaveL) * (1 - t);
      doc.line(pkX - lw / 2, ly, pkX + lw / 2, ly);
    }
    // Roof outline
    doc.setDrawColor(...C.dark as [number,number,number]); doc.setLineWidth(0.6);
    doc.line(eaveL, bpY, pkX, peakY);
    doc.line(eaveR, bpY, pkX, peakY);
    doc.line(eaveL, bpY, eaveR, bpY);
    // Chimney / ridge annotation
    setFont(doc, 4.5, "italic", [130, 55, 20] as [number,number,number]);
    doc.text("Sloped Tile Roof", pkX, peakY - 2, { align: "center" });
  } else if (_haveliStyles.has(template.style)) {
    // Crenellated battlement parapet
    const crenH = bldH_Roof * 0.9, crenW = 4.5, crenGap = 3.5;
    const crenN = Math.floor(bldW / (crenW + crenGap));
    const crenStart = bldLeft + (bldW - crenN * (crenW + crenGap)) / 2;
    doc.setFillColor(215, 188, 140); doc.setDrawColor(...C.dark as [number,number,number]); doc.setLineWidth(0.3);
    for (let c = 0; c < crenN; c++) {
      doc.rect(crenStart + c * (crenW + crenGap), _roofTopY - crenH, crenW, crenH, "FD");
    }
    // Arch over main door
    doc.setDrawColor(125, 85, 38); doc.setLineWidth(0.55);
    doc.ellipse(doorX + doorW / 2, evY + evH - doorH - 0.5, doorW * 0.52, doorW * 0.32, "S");
    // Side pilasters
    doc.setLineWidth(0.7);
    doc.line(doorX - 2.5, evY + evH, doorX - 2.5, evY + evH - doorH - 3);
    doc.line(doorX + doorW + 2.5, evY + evH, doorX + doorW + 2.5, evY + evH - doorH - 3);
    setFont(doc, 4.5, "italic", [140, 100, 40] as [number,number,number]);
    doc.text("Haveli Facade — Ornate Parapet & Arched Entry", bldLeft + bldW/2, _roofTopY - crenH - 2, { align: "center" });
  } else if (template.style === "modern_minimalist" || template.style === "luxury_villa") {
    // Full-height glazing + metal spandrel band
    const glX = bldLeft + bldW * 0.22, glW = bldW * 0.56;
    drawRect(doc, glX, evY + evH - bldH_GF * 0.9, glW, bldH_GF * 0.9, [185, 225, 255], C.dark, 0.3);
    doc.setDrawColor(110, 160, 210); doc.setLineWidth(0.18);
    for (let gl = 1; gl < 5; gl++) {
      const gx = glX + glW * gl / 5;
      doc.line(gx, evY + evH - bldH_GF * 0.9, gx, evY + evH);
    }
    drawRect(doc, bldLeft + 3, evY + evH - bldH_GF - 1.5, bldW - 6, 3, [140, 148, 162], undefined);
    setFont(doc, 4.5, "italic", C.gray);
    doc.text("Contemporary: Full-Height Glazing + Metal Spandrel", bldLeft + bldW/2, _roofTopY - 2, { align: "center" });
  } else if (template.style === "compact_urban") {
    // Terrace balustrade railing on flat roof
    const railY = _roofTopY - bldH_Roof * 0.7;
    doc.setDrawColor(80, 92, 112); doc.setLineWidth(0.35);
    doc.line(bldLeft, railY, bldLeft + bldW, railY);
    const railN = 14;
    for (let r = 0; r <= railN; r++) {
      doc.line(bldLeft + bldW * r / railN, railY, bldLeft + bldW * r / railN, _roofTopY + bldH_Roof);
    }
    setFont(doc, 4.5, "italic", C.gray);
    doc.text("Flat Roof — Terrace Balustrade Railing", bldLeft + bldW/2, railY - 2, { align: "center" });
  }
  // ─────────────────────────────────────────────────────────────────────────────

  // Height dimensions
  const hdX = bldLeft + bldW + 4;
  dimensionLine(doc, hdX, evY + evH, hdX, evY + evH - bldH_GF, "10 ft (3.0m) GF", 5, false);
  dimensionLine(doc, hdX + 8, evY + evH - bldH_GF, hdX + 8, evY + evH - bldH_GF - bldH_FF, "9.5 ft (2.9m) FF", 5, false);
  dimensionLine(doc, hdX, evY + evH, hdX, evY + evH - bldH_GF - bldH_FF - bldH_Roof, "Total Ht: 24 ft", 14, false);

  // Width dimension
  dimensionLine(doc, bldLeft, evY + evH + 6, bldLeft + bldW, evY + evH + 6, `${template.plotWidth} ft overall width`, 5);

  // GL annotation
  setFont(doc, 5.5, "bold", C.dark);
  doc.text("GL ±0.000", evLeft - 2, evY + evH + 1);
  doc.text("F.F.L. +0.450", evLeft - 2, evY + evH - bldH_GF - 0.5);

  // Sill and lintel heights
  setFont(doc, 5, "italic", C.gray);
  doc.text("Sill ht: 2'-6\"", bldLeft + bldW * 0.18 - 2, winY + winH + 2.5);
  doc.text("Lintel ht: 7'-0\"", bldLeft + bldW * 0.38 - 2, winY - 2);

  // Material callouts
  const matCallX = evLeft + 2;
  const matCalls: [number, string][] = [
    [evY + evH - bldH_GF/2, "Textured Exterior Plaster\n+ Exterior Grade Paint"],
    [evY + evH - bldH_GF - bldH_FF/2, "Smooth Plaster + Premium\nExterior Emulsion"],
    [evY + evH - bldH_GF - bldH_FF - bldH_Roof/2, "Parapet Wall\n(900mm ht)"],
  ];
  matCalls.forEach(([my, label]) => {
    doc.setDrawColor(...C.gray);
    doc.setLineWidth(0.2);
    doc.line(matCallX + 8, my, bldLeft, my);
    setFont(doc, 4.5, "italic", C.gray);
    const ls = label.split("\n");
    ls.forEach((l, li) => doc.text(l, matCallX, my - (ls.length-1)*2 + li*3.5));
  });

  // Notes
  const fnY2 = evY + evH + 16;
  setFont(doc, 7, "bold", C.dark);
  doc.text("ELEVATION NOTES", M, fnY2);
  drawLine(doc, M, fnY2+1, PW-M, fnY2+1, C.primary, 0.4);
  const enotes = [
    "• External wall finish: 2-coat cement render (1:6) + textured exterior-grade acrylic paint (Weathershield / Apex or equivalent)",
    "• Window: uPVC frame with 5mm float glass (double-glazed for north-facing) — U-value <2.0 W/m²K | Grille: MS powder-coated",
    "• Door: Solid core hardwood or WPC door with 2-coat PU finish | Door frame: Teak/hardwood 100×65mm section",
    "• Plinth: 450mm above natural ground level (NBC requirement) | Plinth band: 150mm wide RCC beam (plinth protection)",
    "• Parapet: 230mm brick, 900mm height, reinforced with RCC rafter at 1.2m spacing, coped with stone/ceramic coping",
  ];
  setFont(doc, 6, "normal", C.dark);
  enotes.forEach((n, i) => doc.text(n, M, fnY2+7+i*4.8, { maxWidth: CW }));

  titleBlock(doc, PW, PH, "Front Elevation", "A-005", "5 of 12", template, dateStr);

  // ═══ PAGE 6: SIDE ELEVATION ════════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "SIDE ELEVATION (LEFT) & REAR ELEVATION  |  DWG A-006");

  const se_evY = 18, se_evH = 80;
  const sideW = template.plotLength * (CW * 0.42 / template.plotLength);
  const sideBldW = Math.min(template.plotLength * sideW / template.plotLength, CW * 0.4);
  const seLeft = M;
  const se_bldH_GF = se_evH * 0.48, se_bldH_FF = se_evH * 0.40;

  // Left elevation
  setFont(doc, 7, "bold", C.dark);
  doc.text("LEFT SIDE ELEVATION", seLeft, se_evY - 2);
  drawLine(doc, seLeft, se_evY + se_evH, seLeft + sideBldW + 10, se_evY + se_evH, C.dark, 0.7);
  drawRect(doc, seLeft + 5, se_evY + se_evH, sideBldW + 5, 3, [180, 140, 100], undefined);
  drawRect(doc, seLeft + 3, se_evY + se_evH - se_bldH_GF, sideBldW, se_bldH_GF, [245, 245, 240], C.dark, 0.5);
  drawRect(doc, seLeft + 7, se_evY + se_evH - se_bldH_GF - se_bldH_FF, sideBldW - 8, se_bldH_FF, [238, 238, 233], C.dark, 0.5);
  drawRect(doc, seLeft + 5, se_evY + se_evH - se_bldH_GF - se_bldH_FF - se_evH*0.1, sideBldW - 4, se_evH*0.1, [225,225,218], C.dark, 0.5);
  const sWin = sideBldW * 0.25;
  drawRect(doc, seLeft + 8, se_evY + se_evH - se_bldH_GF + se_bldH_GF*0.25, sWin, se_bldH_GF*0.4, [200,225,255], C.dark, 0.4);
  drawRect(doc, seLeft + sideBldW - sWin - 4, se_evY + se_evH - se_bldH_GF + se_bldH_GF*0.25, sWin, se_bldH_GF*0.4, [200,225,255], C.dark, 0.4);
  dimensionLine(doc, seLeft, se_evY + se_evH, seLeft + sideBldW, se_evY + se_evH, `${template.plotLength} ft`, 5);
  dimensionLine(doc, seLeft + sideBldW + 4, se_evY + se_evH, seLeft + sideBldW + 4, se_evY + se_evH - se_bldH_GF - se_bldH_FF - se_evH*0.1, `${(template.plotLength >= 50 ? 22 : 19)} ft ht`, 5, false);

  // Right elevation
  const reLeft = M + CW * 0.5;
  setFont(doc, 7, "bold", C.dark);
  doc.text("REAR ELEVATION", reLeft, se_evY - 2);
  const reW = Math.min(template.plotWidth * (CW*0.42/template.plotWidth), CW*0.42);
  drawLine(doc, reLeft, se_evY + se_evH, reLeft + reW + 10, se_evY + se_evH, C.dark, 0.7);
  drawRect(doc, reLeft + 5, se_evY + se_evH, reW + 5, 3, [180,140,100], undefined);
  drawRect(doc, reLeft + 3, se_evY + se_evH - se_bldH_GF, reW, se_bldH_GF, [245,245,240], C.dark, 0.5);
  drawRect(doc, reLeft + 7, se_evY + se_evH - se_bldH_GF - se_bldH_FF, reW - 8, se_bldH_FF, [238,238,233], C.dark, 0.5);
  drawRect(doc, reLeft + 5, se_evY + se_evH - se_bldH_GF - se_bldH_FF - se_evH*0.1, reW - 4, se_evH*0.1, [225,225,218], C.dark, 0.5);
  [0.15, 0.45, 0.75].forEach(px => {
    const rwx = reLeft + reW * px;
    drawRect(doc, rwx, se_evY + se_evH - se_bldH_GF + se_bldH_GF*0.25, reW*0.14, se_bldH_GF*0.4, [200,225,255], C.dark, 0.4);
  });
  drawRect(doc, reLeft + reW*0.42, se_evY + se_evH - se_bldH_GF*0.7, reW*0.16, se_bldH_GF*0.65, [160,120,80], C.dark, 0.4);

  // Section A-A
  const secY = se_evY + se_evH + 22;
  setFont(doc, 8, "bold", C.dark);
  doc.text("SECTION A-A — LONGITUDINAL BUILDING SECTION", M, secY);
  drawLine(doc, M, secY+1.5, PW-M, secY+1.5, C.red, 0.5);

  const sec_H = 70;
  const sec_Scale = CW / template.plotWidth;
  const sec_Left = M, sec_Top = secY + 6;
  const GF_H = sec_H * 0.38, FF_H = sec_H * 0.36, SLAB_H = 2, ROOF_H = sec_H * 0.08;
  const FDN_H = sec_H * 0.16;

  // Ground level
  drawLine(doc, sec_Left - 5, sec_Top + sec_H, sec_Left + CW + 5, sec_Top + sec_H, C.dark, 0.6);
  doc.setFillColor(150, 120, 80);
  doc.rect(sec_Left, sec_Top + sec_H, CW, 3, "F");

  // Foundation
  const col_Count = Math.ceil(template.plotWidth / colSpacingX);
  const col_Spc = CW / (col_Count - 1 || 1);
  for (let ci = 0; ci < col_Count; ci++) {
    const cx = sec_Left + ci * col_Spc;
    // Foundation pad
    drawRect(doc, cx - 5, sec_Top + sec_H, 10, FDN_H * 0.6, [180, 160, 140], C.dark, 0.3);
    // Foundation column
    drawRect(doc, cx - 2, sec_Top + sec_H - FDN_H * 0.4, 4, FDN_H * 0.4, [150, 140, 130], C.dark, 0.3);
    // Hatch foundation
    doc.setDrawColor(120, 100, 80); doc.setLineWidth(0.1);
    for (let h = 0; h < 6; h++) doc.line(cx - 4, sec_Top + sec_H + h * 2, cx + 4, sec_Top + sec_H + h * 2);
  }

  // GF slab + columns
  drawRect(doc, sec_Left, sec_Top + sec_H - GF_H - SLAB_H, CW, SLAB_H, C.struct, undefined);
  for (let ci = 0; ci < col_Count; ci++) {
    const cx = sec_Left + ci * col_Spc;
    drawRect(doc, cx - 2.5, sec_Top + sec_H - GF_H, 5, GF_H, [140, 140, 150], C.dark, 0.3);
  }
  // FF slab
  drawRect(doc, sec_Left, sec_Top + sec_H - GF_H - SLAB_H - FF_H - SLAB_H, CW, SLAB_H, C.struct, undefined);
  for (let ci = 0; ci < col_Count; ci++) {
    const cx = sec_Left + ci * col_Spc;
    drawRect(doc, cx - 2.5, sec_Top + sec_H - GF_H - SLAB_H - FF_H, 5, FF_H, [140, 140, 150], C.dark, 0.3);
  }
  // Roof slab
  drawRect(doc, sec_Left, sec_Top + sec_H - GF_H - SLAB_H*2 - FF_H - ROOF_H, CW, SLAB_H, C.struct, undefined);
  // Parapet
  drawRect(doc, sec_Left, sec_Top + sec_H - GF_H - SLAB_H*2 - FF_H - ROOF_H - 8, 4, 8, [200,200,210], C.dark, 0.3);
  drawRect(doc, sec_Left + CW - 4, sec_Top + sec_H - GF_H - SLAB_H*2 - FF_H - ROOF_H - 8, 4, 8, [200,200,210], C.dark, 0.3);

  // Height annotations
  const hacX = sec_Left + CW + 3;
  setFont(doc, 5, "normal", C.dark);
  doc.text("Parapet 900mm", hacX, sec_Top + sec_H - GF_H - SLAB_H*2 - FF_H - ROOF_H - 4);
  doc.text("Roof Slab 125mm", hacX, sec_Top + sec_H - GF_H - SLAB_H*2 - FF_H + 2);
  doc.text("FF Ht: 2.9m", hacX, sec_Top + sec_H - GF_H - SLAB_H - FF_H/2);
  doc.text("FF Slab 125mm", hacX, sec_Top + sec_H - GF_H + 2);
  doc.text("GF Ht: 3.0m", hacX, sec_Top + sec_H - GF_H/2);
  doc.text("Plinth +450mm", hacX, sec_Top + sec_H - 3);
  doc.text("FGL ±0.000", hacX, sec_Top + sec_H + 1);
  doc.text("Foundation depth:", hacX, sec_Top + sec_H + FDN_H*0.3);
  doc.text(soilData?.depth ?? "1.5m–2.0m", hacX, sec_Top + sec_H + FDN_H*0.3 + 4);

  // GL label
  setFont(doc, 6, "bold", C.red);
  doc.text("GL ±0.000", sec_Left - 2, sec_Top + sec_H + 1);

  // Section label
  setFont(doc, 5.5, "bold", C.red);
  doc.text("SECTION A-A", sec_Left + CW/2, sec_Top - 1, { align: "center" });

  titleBlock(doc, PW, PH, "Side Elevation & Section A-A", "A-006", "6 of 12", template, dateStr);

  // ═══ PAGE 7: SECTION A-A (dedicated + larger) ════════════════════════════════

  // Skipping duplicate — combining into page 6 above

  // ═══ PAGE 8: STRUCTURAL PLAN ══════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "STRUCTURAL PLAN — COLUMN & BEAM GRID  |  DWG S-001");

  const sp_TOP = 16, sp_H = 130, sp_W = CW - 20;
  const spScaleX = sp_W / template.plotWidth, spScaleY = sp_H / template.plotLength;
  const spScale = Math.min(spScaleX, spScaleY) * 0.9;
  const spW = template.plotWidth * spScale, spH = template.plotLength * spScale;
  const spLeft = M + (sp_W - spW) / 2 + 8, spTop = sp_TOP + 4;

  // Background grid with structural grid reference
  drawRect(doc, spLeft, spTop, spW, spH, [248, 249, 252], C.dark, 0.6);

  // Grid reference lines (column grid)
  const colCountX = Math.ceil(template.plotWidth  / colSpacingX) + 1;
  const colCountY = Math.ceil(template.plotLength / colSpacingY) + 1;

  const gridLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const gridNums    = ["1","2","3","4","5","6","7","8","9","10","11","12"];

  doc.setLineDashPattern([2, 2], 0);
  doc.setDrawColor(180, 180, 200);
  doc.setLineWidth(0.2);

  for (let gx = 0; gx < colCountX; gx++) {
    const lx = spLeft + gx * (spW / (colCountX - 1 || 1));
    doc.line(lx, spTop, lx, spTop + spH);
    setFont(doc, 5.5, "bold", C.primary);
    doc.text(gridLetters[gx] ?? String(gx+1), lx, spTop - 2, { align: "center" });
    doc.text(gridLetters[gx] ?? String(gx+1), lx, spTop + spH + 4, { align: "center" });
  }
  for (let gy = 0; gy < colCountY; gy++) {
    const ly = spTop + gy * (spH / (colCountY - 1 || 1));
    doc.line(spLeft, ly, spLeft + spW, ly);
    setFont(doc, 5.5, "bold", C.primary);
    doc.text(gridNums[gy] ?? String(gy+1), spLeft - 4, ly + 1, { align: "right" });
    doc.text(gridNums[gy] ?? String(gy+1), spLeft + spW + 4, ly + 1, { align: "left" });
  }
  doc.setLineDashPattern([], 0);

  // Beams (horizontal and vertical lines, bold)
  doc.setDrawColor(...C.struct);
  doc.setLineWidth(1.2);
  for (let gx = 0; gx < colCountX; gx++) {
    const lx = spLeft + gx * (spW / (colCountX - 1 || 1));
    doc.line(lx, spTop, lx, spTop + spH);
  }
  for (let gy = 0; gy < colCountY; gy++) {
    const ly = spTop + gy * (spH / (colCountY - 1 || 1));
    doc.line(spLeft, ly, spLeft + spW, ly);
  }

  // Columns at intersections
  for (let gx = 0; gx < colCountX; gx++) {
    for (let gy = 0; gy < colCountY; gy++) {
      const lx = spLeft + gx * (spW / (colCountX - 1 || 1));
      const ly = spTop  + gy * (spH / (colCountY - 1 || 1));
      drawColumn(doc, lx, ly, 3.5);
      // Grid reference label near each column
      const ref = `${gridLetters[gx] ?? gx+1}${gridNums[gy] ?? gy+1}`;
      setFont(doc, 3.5, "normal", C.gray);
      doc.text(ref, lx + 2.5, ly - 2);
    }
  }

  // Column size label
  const colSize = analysisData?.structuralReport?.columnGrid ?? `${template.plotWidth >= 50 ? "300×400" : "230×300"} mm columns @ ${colSpacingX}ft spacing`;
  setFont(doc, 5, "bold", C.dark);
  doc.text(`Column size: ${colSize}`, spLeft, spTop + spH + 8, { maxWidth: spW });

  dimensionLine(doc, spLeft, spTop + spH, spLeft + spW, spTop + spH, `${template.plotWidth} ft overall`, 5);
  dimensionLine(doc, spLeft + spW, spTop, spLeft + spW, spTop + spH, `${template.plotLength} ft`, 6, false);
  compassRose(doc, spLeft + spW + 16, spTop + 12, 7);

  // Structural notes table
  let sy = spTop + spH + 20;
  sy = sectionHeading(doc, M, sy, "STRUCTURAL SPECIFICATIONS (IS 456:2000 | IS 1893:2016 | IS 875)");
  const sr = analysisData?.structuralReport;
  const structSpecs: [string, string][] = [
    ["Structural System",   sr?.recommendedSystem  ?? "RCC Frame Structure — M20 concrete, Fe415 TMT"],
    ["Column Grid",         sr?.columnGrid          ?? `${Math.round(colSpacingX * 0.3048 * 10) / 10}m × ${Math.round(colSpacingY * 0.3048 * 10) / 10}m spacing`],
    ["Beam Sizes",          sr?.beamSizes           ?? "Main: 230×450mm | Secondary: 230×300mm"],
    ["Slab Thickness",      sr?.slabThickness        ?? "125mm (GF/FF) | 100mm (sunshade/canopy)"],
    ["Foundation",          sr?.foundationDetail    ?? (soilData?.foundation ?? "Isolated RCC footing, M20, 2m depth")],
    ["Seismic Design",      sr?.seismicDesign        ?? (geoData?.region?.includes("Northeast") ? "Zone V — IS 1893:2016 clause 7" : "Zone III — IS 1893:2016")],
    ["Steel Grade",         sr?.steelGrade           ?? "Fe415 (main) / Fe250 (stirrups) | Concrete: M20 (structure), M15 (PCC)"],
    ["Cover (IS 456)",      "25mm (columns) | 20mm (beams) | 15mm (slabs) | 50mm (foundations)"],
  ];
  structSpecs.forEach(([k, v], i) => {
    const rY = sy + i * 5.5;
    if (rY > PH - TB - 5) return;
    drawRect(doc, M, rY, CW, 5.5, i%2===0 ? C.light : C.white, undefined);
    setFont(doc, 6, "bold", C.gray);
    doc.text(k + ":", M+1, rY + 3.8, { maxWidth: 45 });
    setFont(doc, 6, "normal", C.dark);
    doc.text(v, M + 47, rY + 3.8, { maxWidth: CW - 48 });
  });

  if (sr?.warnings?.length) {
    const wy = sy + structSpecs.length * 5.5 + 3;
    if (wy < PH - TB - 20) {
      drawRect(doc, M, wy, CW, sr.warnings.length * 5.5 + 6, [254, 242, 242], C.red, 0.3);
      setFont(doc, 6, "bold", C.red);
      doc.text("STRUCTURAL WARNINGS", M + 2, wy + 4.5);
      sr.warnings.forEach((w, i) => {
        setFont(doc, 6, "normal", [139, 20, 20]);
        doc.text(`• ${w}`, M + 2, wy + 10 + i * 5.5, { maxWidth: CW - 4 });
      });
    }
  }

  titleBlock(doc, PW, PH, "Structural Plan — Column & Beam Grid", "S-001", "8 of 12", template, dateStr);

  // ═══ PAGE 9: ELECTRICAL LAYOUT ════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "ELECTRICAL LAYOUT & LOAD SCHEDULE  |  DWG E-001");

  const el_TOP = 16, el_H = 90, el_W = CW - 22;
  const elScaleX = el_W / template.plotWidth, elScaleY = el_H / template.plotLength;
  const elScale = Math.min(elScaleX, elScaleY) * 0.9;
  const elW = template.plotWidth * elScale, elH = template.plotLength * elScale;
  const elLeft = M + 6, elTop = el_TOP + 4;

  drawRect(doc, elLeft, elTop, elW, elH, [253, 252, 240], C.dark, 0.6);

  // Rooms (faint background)
  template.rooms.forEach(room => {
    const rx = elLeft + room.x * elScale, ry = elTop + room.y * elScale;
    const rw = room.width * elScale, rh = room.length * elScale;
    if (rw < 0.5 || rh < 0.5) return;
    drawRect(doc, rx, ry, rw, rh, [250, 250, 240], hexToRgb(room.color ?? "#94a3b8"), 0.2);
    setFont(doc, 4.5, "normal", C.gray);
    doc.text(room.name, rx + rw/2, ry + rh/2, { align: "center", maxWidth: rw - 1 });
  });

  // DB location (distribution board)
  const dbX = elLeft + elW * 0.06, dbY = elTop + elH * 0.25;
  drawRect(doc, dbX, dbY, 6, 8, C.elec, C.dark, 0.5);
  setFont(doc, 4.5, "bold", C.dark); doc.text("DB", dbX + 3, dbY + 5, { align: "center" });
  setFont(doc, 4, "normal", C.gray); doc.text("Main DB", dbX, dbY + 10);

  // Solar PV zone on terrace (top of plan)
  drawRect(doc, elLeft + elW * 0.45, elTop + 2, elW * 0.45, elH * 0.18, [255, 250, 200], C.elec, 0.5);
  doc.setLineDashPattern([2, 1], 0);
  for (let p = 0; p < 5; p++) {
    const px = elLeft + elW * 0.47 + p * (elW * 0.08);
    for (let py = 0; py < 3; py++)
      drawRect(doc, px, elTop + 3 + py * 4, elW * 0.07, 3, [255, 245, 150], C.elec, 0.2);
  }
  doc.setLineDashPattern([], 0);
  setFont(doc, 5, "bold", C.elec);
  doc.text("SOLAR PV ZONE", elLeft + elW * 0.68, elTop + elH * 0.09, { align: "center" });
  setFont(doc, 4, "normal", C.elec);
  doc.text(analysisData?.mepReport?.electrical?.solarPotential ?? "~3–4 kWp potential", elLeft + elW * 0.68, elTop + elH * 0.09 + 3.5, { align: "center" });

  // Electrical points in rooms
  const elecSymbols = [
    { sym: "⚡", label: "Power point", color: C.elec as [number,number,number] },
    { sym: "💡", label: "Light point", color: C.amber as [number,number,number] },
    { sym: "F", label: "Fan point", color: C.gray as [number,number,number] },
    { sym: "AC", label: "AC point", color: C.blue as [number,number,number] },
  ];

  template.rooms.forEach((room, ri) => {
    const rx = elLeft + room.x * elScale + room.width * elScale * 0.2;
    const ry = elTop  + room.y * elScale + room.length * elScale * 0.3;
    const rw = room.width * elScale, rh = room.length * elScale;
    if (rw < 4 || rh < 4) return;

    // Light point
    doc.setFillColor(...C.amber); doc.circle(rx + rw * 0.5, ry, 1.2, "F");
    // Power points
    doc.setFillColor(...C.elec);
    doc.circle(rx + rw * 0.2, ry + rh * 0.5, 1, "F");
    doc.circle(rx + rw * 0.8, ry + rh * 0.5, 1, "F");
    // Fan
    if (rw > 12 && rh > 12) {
      doc.setDrawColor(...C.gray); doc.setLineWidth(0.4);
      doc.circle(rx + rw/2, ry + rh/2, 2, "S");
      doc.line(rx + rw/2 - 2, ry + rh/2, rx + rw/2 + 2, ry + rh/2);
      doc.line(rx + rw/2, ry + rh/2 - 2, rx + rw/2, ry + rh/2 + 2);
    }
    // AC
    if (room.name.toLowerCase().includes("bed") || room.name.toLowerCase().includes("living")) {
      drawRect(doc, rx + rw - 5, ry + 1, 4, 2, C.blue, undefined);
      setFont(doc, 3.5, "bold", C.white); doc.text("AC", rx + rw - 3, ry + 2.5, { align: "center" });
    }

    // Wire conduit lines to DB
    doc.setDrawColor(...C.elec); doc.setLineWidth(0.15); doc.setLineDashPattern([2, 1.5], 0);
    doc.line(rx + rw * 0.5, ry, dbX + 3, dbY + 4);
    doc.setLineDashPattern([], 0);
  });

  drawRect(doc, elLeft, elTop, elW, elH, undefined, C.dark, 0.6);

  // Legend
  const llY = elTop + elH + 8;
  setFont(doc, 6, "bold", C.dark); doc.text("ELECTRICAL LEGEND:", elLeft, llY);
  const legItems = [
    { sym: "●", col: C.amber as [number,number,number], lbl: "Light point" },
    { sym: "●", col: C.elec as [number,number,number],  lbl: "Power point (socket)" },
    { sym: "○", col: C.gray as [number,number,number],  lbl: "Ceiling fan" },
    { sym: "■", col: C.blue as [number,number,number],  lbl: "AC indoor unit" },
    { sym: "■", col: C.elec as [number,number,number],  lbl: "Distribution Board (DB)" },
    { sym: "▓", col: [255,250,150] as [number,number,number], lbl: "Solar PV zone" },
  ];
  legItems.forEach((li, i) => {
    const lx = elLeft + i * 30;
    if (lx + 28 > M + CW) return;
    doc.setTextColor(...li.col); doc.setFontSize(7); doc.text(li.sym, lx, llY + 5);
    setFont(doc, 5, "normal", C.dark); doc.text(li.lbl, lx + 4, llY + 5.5);
  });

  // Load schedule
  const lsY = llY + 12;
  sy = sectionHeading(doc, M, lsY, "ELECTRICAL LOAD SCHEDULE & SPECIFICATIONS");
  const elec = analysisData?.mepReport?.electrical;
  const loadItems: [string, string][] = [
    ["Estimated Connected Load",  elec?.connectedLoad ?? `${Math.round(area / 100 + 4)} kW (estimated)`],
    ["Service Entrance",          elec?.serviceEntrance ?? "3-Phase, 415V, 50Hz | 32A main MCB"],
    ["DB Configuration",          "1 Main DB (MDB) + Sub-DB per floor | RCCB 30mA for wet areas"],
    ["Circuit Breakers",          elec?.circuits?.slice(0, 2).join(" | ") ?? "Lighting: 6A MCB | Power: 16A MCB | AC: 20A MCB"],
    ["Solar PV Potential",        elec?.solarPotential ?? "3–4 kWp roof-top system recommended"],
    ["Earthing (IS 3043)",        elec?.earthingType ?? "Pipe earthing / Plate earthing — GI pipe 40mm dia, 3m depth"],
    ["Wiring Spec",               "FR-LSH copper wire in MS conduit | Min 2.5 sq.mm (lighting) | 4 sq.mm (power)"],
    ["Metering",                  "Smart prepaid meter (utility) + Energy monitor sub-meters per floor"],
  ];
  loadItems.forEach(([k, v], i) => {
    const rY = sy + i * 5.5;
    if (rY > PH - TB - 5) return;
    drawRect(doc, M, rY, CW, 5.5, i%2===0 ? C.light : C.white, undefined);
    setFont(doc, 6, "bold", C.gray); doc.text(k + ":", M+1, rY+3.8, { maxWidth: 52 });
    setFont(doc, 6, "normal", C.dark); doc.text(v, M+53, rY+3.8, { maxWidth: CW-54 });
  });

  titleBlock(doc, PW, PH, "Electrical Layout & Load Schedule", "E-001", "9 of 12", template, dateStr);

  // ═══ PAGE 10: PLUMBING LAYOUT ═════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "PLUMBING LAYOUT — WATER SUPPLY & DRAINAGE  |  DWG P-001");

  const pl_TOP = 16, pl_H = 95, pl_W = CW - 22;
  const plScaleX = pl_W / template.plotWidth, plScaleY = pl_H / template.plotLength;
  const plScale = Math.min(plScaleX, plScaleY) * 0.9;
  const plW = template.plotWidth * plScale, plH = template.plotLength * plScale;
  const plLeft = M + 6, plTop = pl_TOP + 4;

  drawRect(doc, plLeft, plTop, plW, plH, [240, 252, 255], C.dark, 0.6);

  // Room backgrounds
  template.rooms.forEach(room => {
    const rx = plLeft + room.x * plScale, ry = plTop + room.y * plScale;
    const rw = room.width * plScale, rh = room.length * plScale;
    if (rw < 0.5 || rh < 0.5) return;
    drawRect(doc, rx, ry, rw, rh, [242, 254, 255], hexToRgb(room.color ?? "#94a3b8"), 0.2);
    setFont(doc, 4.5, "normal", C.gray);
    doc.text(room.name, rx + rw/2, ry + rh/2, { align: "center", maxWidth: rw - 1 });
  });

  // Underground sump (North-East corner per Vastu)
  const sumpX = plLeft + plW * 0.82, sumpY = plTop + plH * 0.08;
  drawRect(doc, sumpX - 5, sumpY, 12, 10, [200, 240, 255], C.plumb, 0.5);
  setFont(doc, 4.5, "bold", C.plumb);
  doc.text("UG SUMP", sumpX + 1, sumpY + 4, { align: "center" });
  const plumb = analysisData?.mepReport?.plumbing;
  setFont(doc, 3.5, "normal", C.plumb);
  doc.text(plumb?.groundSump ?? "5,000L", sumpX + 1, sumpY + 7.5, { align: "center" });

  // OHT (South-West corner per Vastu)
  const ohtX = plLeft + plW * 0.05, ohtY = plTop + plH * 0.05;
  drawRect(doc, ohtX, ohtY, 10, 8, [180, 220, 255], C.blue, 0.5);
  setFont(doc, 4.5, "bold", C.blue);
  doc.text("OHT", ohtX + 5, ohtY + 4, { align: "center" });
  setFont(doc, 3.5, "normal", C.blue);
  doc.text(plumb?.storageTank ?? "2,000L", ohtX + 5, ohtY + 7, { align: "center" });

  // Water supply lines (blue dashed)
  doc.setDrawColor(...C.blue); doc.setLineWidth(0.4); doc.setLineDashPattern([3, 2], 0);
  const mainPipeX = plLeft + plW * 0.15;
  doc.line(mainPipeX, plTop + 2, mainPipeX, plTop + plH);
  doc.line(mainPipeX, plTop + plH * 0.3, plLeft + plW * 0.9, plTop + plH * 0.3);
  doc.setLineDashPattern([], 0);
  setFont(doc, 4, "normal", C.blue);
  doc.text("MWSS / Borewell supply", mainPipeX + 1, plTop + plH * 0.15);

  // Drainage lines (brown solid)
  doc.setDrawColor(139, 90, 43); doc.setLineWidth(0.5);
  const drainX = plLeft + plW * 0.5, drainY = plTop + plH * 0.65;
  doc.line(plLeft, drainY, drainX, drainY);
  doc.line(drainX, drainY, drainX, plTop + plH);
  // Septic/STP location
  drawRect(doc, plLeft + plW * 0.4 - 5, plTop + plH - 10, 16, 10, [200, 180, 160], [139,90,43] as [number,number,number], 0.5);
  setFont(doc, 4.5, "bold", [139,90,43] as [number,number,number]);
  doc.text("SEPTIC / STP", plLeft + plW * 0.4 + 3, plTop + plH - 4, { align: "center" });
  setFont(doc, 3.5, "normal", C.dark);
  doc.text(plumb?.sanitationType ?? "2-chamber septic tank", plLeft + plW * 0.4 + 3, plTop + plH - 1, { align: "center" });

  // Wet area markers
  template.rooms.forEach(room => {
    const isWet = room.name.toLowerCase().includes("bath") || room.name.toLowerCase().includes("toilet") ||
                  room.name.toLowerCase().includes("kitchen") || room.name.toLowerCase().includes("util");
    if (!isWet) return;
    const rx = plLeft + room.x * plScale, ry = plTop + room.y * plScale;
    const rw = room.width * plScale, rh = room.length * plScale;
    if (rw < 3 || rh < 3) return;
    doc.setFillColor(200, 240, 255); doc.setDrawColor(...C.plumb); doc.setLineWidth(0.3);
    doc.rect(rx + 1, ry + 1, rw - 2, rh - 2, "FD");
    setFont(doc, 4, "bold", C.plumb);
    doc.text("WET", rx + rw/2, ry + rh/2, { align: "center" });
    // Drain symbol
    doc.setFillColor(139, 90, 43);
    doc.circle(rx + rw * 0.5, ry + rh - 2, 1, "F");
  });

  drawRect(doc, plLeft, plTop, plW, plH, undefined, C.dark, 0.6);

  // Plumbing legend
  const plLegY = plTop + plH + 8;
  setFont(doc, 6, "bold", C.dark); doc.text("PLUMBING LEGEND:", plLeft, plLegY);
  doc.setDrawColor(...C.blue); doc.setLineWidth(0.4); doc.setLineDashPattern([3,2], 0);
  doc.line(plLeft + 32, plLegY + 1, plLeft + 44, plLegY + 1);
  doc.setLineDashPattern([], 0);
  setFont(doc, 5, "normal", C.dark); doc.text("Cold water supply", plLeft + 46, plLegY + 2);
  doc.setDrawColor(139, 90, 43); doc.setLineWidth(0.5);
  doc.line(plLeft + 82, plLegY + 1, plLeft + 94, plLegY + 1);
  doc.text("Soil/Waste pipe (drainage)", plLeft + 96, plLegY + 2);

  // Plumbing schedule
  const plSchedY = plLegY + 10;
  sy = sectionHeading(doc, M, plSchedY, "PLUMBING SPECIFICATIONS (IS 1172 | IS 2470 | IS 3114)");
  const plumbSpecs: [string, string][] = [
    ["Daily Water Demand",      plumb?.waterDemand    ?? `${Math.round(area / 10 + 100)} litres/day (IS 1172: 135 L/person/day)`],
    ["Overhead Tank (OHT)",     plumb?.storageTank    ?? `${Math.round(area / 8 + 500)} L capacity | ${template.plotWidth >= 40 ? "Double tank" : "Single tank"}`],
    ["Underground Sump",        plumb?.groundSump     ?? `${Math.round(area / 4 + 2000)} L | 2.0m depth | M20 RCC walls + waterproofing`],
    ["Soil Pipe Size",          plumb?.drainagePipe   ?? "110mm CPVC/uPVC (toilets) | 75mm (wash basin) | 50mm (floor traps)"],
    ["Water Supply Pipe",       "25mm CPVC or GI (main) | 15mm (branch) | Pressure: 0.5 bar min at fixture"],
    ["Sanitation Type",         plumb?.sanitationType ?? (area > 2000 ? "Package STP (IS 2470)" : "2-chamber septic tank (IS 2470 Part 2)")],
    ["Rainwater Harvesting",    `Roof area: ~${Math.round(template.plotWidth * template.plotLength * 0.5)} sqft | ${Math.round(template.plotWidth * template.plotLength * 0.5 * 0.7 * 0.075 * 1000)} L/year potential`],
    ["Pumping",                 "Submersible pump 0.5 HP (borewell) | Pressure pump 0.5 HP (OHT to fixtures)"],
  ];
  plumbSpecs.forEach(([k, v], i) => {
    const rY = sy + i * 5.5;
    if (rY > PH - TB - 5) return;
    drawRect(doc, M, rY, CW, 5.5, i%2===0 ? C.light : C.white, undefined);
    setFont(doc, 6, "bold", C.gray); doc.text(k + ":", M+1, rY+3.8, { maxWidth: 50 });
    setFont(doc, 6, "normal", C.dark); doc.text(v, M+52, rY+3.8, { maxWidth: CW-53 });
  });

  titleBlock(doc, PW, PH, "Plumbing Layout — Supply & Drainage", "P-001", "10 of 12", template, dateStr);

  // ═══ PAGE 11: HVAC / AC LAYOUT ════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "HVAC / AC LAYOUT & PASSIVE DESIGN STRATEGY  |  DWG M-001");

  const ac_TOP = 16, ac_H = 85, ac_W = CW - 22;
  const acScaleX = ac_W / template.plotWidth, acScaleY = ac_H / template.plotLength;
  const acScale = Math.min(acScaleX, acScaleY) * 0.9;
  const acW = template.plotWidth * acScale, acH = template.plotLength * acScale;
  const acLeft = M + 6, acTop = ac_TOP + 4;

  drawRect(doc, acLeft, acTop, acW, acH, [240, 248, 255], C.dark, 0.6);

  template.rooms.forEach(room => {
    const rx = acLeft + room.x * acScale, ry = acTop + room.y * acScale;
    const rw = room.width * acScale, rh = room.length * acScale;
    if (rw < 0.5 || rh < 0.5) return;
    drawRect(doc, rx, ry, rw, rh, [244, 249, 255], hexToRgb(room.color ?? "#94a3b8"), 0.2);
    setFont(doc, 4.5, "normal", C.gray);
    doc.text(room.name, rx + rw/2, ry + rh/2, { align: "center", maxWidth: rw - 1 });

    // AC units for bedrooms and living
    if (room.name.toLowerCase().includes("bed") || room.name.toLowerCase().includes("living") || room.name.toLowerCase().includes("hall")) {
      drawRect(doc, rx + rw * 0.05, ry + 1, rw * 0.9, 3, C.blue, C.dark, 0.3);
      setFont(doc, 3.5, "bold", C.white); doc.text("SPLIT AC (INDOOR)", rx + rw/2, ry + 3, { align: "center" });
    }

    // Exhaust fans for wet areas
    if (room.name.toLowerCase().includes("bath") || room.name.toLowerCase().includes("toilet") || room.name.toLowerCase().includes("kitchen")) {
      doc.setDrawColor(100, 100, 200); doc.setFillColor(180, 180, 220);
      doc.circle(rx + rw - 3, ry + rh - 3, 2, "FD");
      setFont(doc, 3.5, "bold", [100,100,200] as [number,number,number]); doc.text("EX", rx + rw - 3, ry + rh - 2, { align: "center" });
    }
  });

  // Outdoor units (on terrace / side setback)
  drawRect(doc, acLeft + acW * 0.05, acTop + acH * 0.04, 8, 6, [180, 200, 220], C.dark, 0.4);
  setFont(doc, 4, "bold", C.dark); doc.text("ODU", acLeft + acW * 0.05 + 4, acTop + acH * 0.04 + 4, { align: "center" });
  drawRect(doc, acLeft + acW * 0.18, acTop + acH * 0.04, 8, 6, [180, 200, 220], C.dark, 0.4);
  doc.text("ODU", acLeft + acW * 0.18 + 4, acTop + acH * 0.04 + 4, { align: "center" });
  setFont(doc, 4, "italic", C.gray); doc.text("Outdoor units (ODU) — on terrace slab with vibration isolators", acLeft, acTop + acH * 0.04 + 9);

  // Prevailing wind arrow
  doc.setDrawColor(...C.blue); doc.setLineWidth(0.4);
  doc.line(acLeft + acW * 0.85, acTop + acH * 0.5, acLeft + acW * 0.95, acTop + acH * 0.5);
  doc.triangle(acLeft + acW * 0.95, acTop + acH * 0.5, acLeft + acW * 0.93, acTop + acH * 0.5 - 1.5, acLeft + acW * 0.93, acTop + acH * 0.5 + 1.5, "F");
  setFont(doc, 4.5, "bold", C.blue); doc.text("Prevailing wind →", acLeft + acW * 0.82, acTop + acH * 0.48);

  drawRect(doc, acLeft, acTop, acW, acH, undefined, C.dark, 0.6);

  // HVAC schedule
  const hvacY = acTop + acH + 10;
  sy = sectionHeading(doc, M, hvacY, "HVAC / THERMAL COMFORT SPECIFICATIONS");
  const hvac = analysisData?.mepReport?.hvac;
  const hvacSpecs: [string, string][] = [
    ["Cooling Load",          hvac?.coolingLoad ?? `${Math.ceil(area / 600)} Tons (TR) total | Verify with room-by-room load calc`],
    ["AC System",             "Split AC (1.5TR / 2TR) per room | Min 5-star rated (BEE) | Inverter technology"],
    ["Duct / Piping",         "Copper refrigerant lines (25mm insulation) | Condensate drain: PVC 32mm sloped to waste"],
    ["Passive Strategy 1",    hvac?.passiveStrategies?.[0] ?? `Cross ventilation — windows on opposite walls for ${geoData?.climate ?? "climate"}`],
    ["Passive Strategy 2",    hvac?.passiveStrategies?.[1] ?? "Sunshades / chajjas: 600mm deep on East/West, 450mm on South"],
    ["Passive Strategy 3",    hvac?.passiveStrategies?.[2] ?? "Cavity walls / AAC blocks for thermal mass | Terrace garden reduces heat gain"],
    ["Ventilation Note",      hvac?.ventilationNote ?? "Min 10% window area (NBC). Kitchen: 30 ACH exhaust. Bathrooms: 10 ACH exhaust fan."],
    ["ECBC Compliance",       "U-value walls < 0.44 W/m²K | Roof < 0.33 W/m²K | Windows < 2.0 W/m²K | SHGC < 0.25 (ECBC 2017)"],
    ["Refrigerant",           "R-32 or R-410A (phasing to R-290 propane per HFO timeline) | ODP = 0"],
  ];
  hvacSpecs.forEach(([k, v], i) => {
    const rY = sy + i * 5.5;
    if (rY > PH - TB - 5) return;
    drawRect(doc, M, rY, CW, 5.5, i%2===0 ? C.light : C.white, undefined);
    setFont(doc, 6, "bold", C.gray); doc.text(k + ":", M+1, rY+3.8, { maxWidth: 48 });
    setFont(doc, 6, "normal", C.dark); doc.text(v, M+50, rY+3.8, { maxWidth: CW-51 });
  });

  titleBlock(doc, PW, PH, "HVAC / AC Layout & Passive Design", "M-001", "11 of 12", template, dateStr);

  // ═══ PAGE 12: BOQ SUMMARY + GENERAL NOTES ════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "BILL OF QUANTITIES (BOQ) SUMMARY & GENERAL NOTES  |  DWG G-001");

  let g = 18;

  // BOQ header
  g = sectionHeading(doc, M, g, "BILL OF QUANTITIES — SUMMARY (2024 INDIAN MARKET RATES)");

  // Project summary box
  const boq = analysisData?.boqSummary;
  const builtUpArea = boq?.builtUpAreaSqFt ?? Math.round(area * 0.7);
  const costRange = boq?.estimatedCostRange ?? `₹${Math.round(builtUpArea * 1500 / 100000)}–₹${Math.round(builtUpArea * 2200 / 100000)} lakh`;

  const projCols: [string, string][] = [
    ["Plot Area",      `${area.toLocaleString()} sqft (${(area*0.0929).toFixed(0)} m²)`],
    ["Built-up Area",  `${builtUpArea.toLocaleString()} sqft (${(builtUpArea*0.0929).toFixed(0)} m²)`],
    ["No. of Floors",  template.plotLength >= 50 ? "G + 1 (two storey)" : "Ground Floor"],
    ["Grade",          template.style.includes("premium") || template.style.includes("haveli") ? "Premium" : template.style.includes("luxury") ? "Luxury" : "Standard"],
    ["Region",         geoData?.region ?? "—"],
    ["Estimated Cost", costRange],
  ];
  const pcW = CW / projCols.length;
  drawRect(doc, M, g, CW, 12, C.light, C.primary, 0.4);
  projCols.forEach(([k, v], i) => {
    const px = M + i * pcW;
    setFont(doc, 5, "bold", C.gray); doc.text(k, px + 1, g + 4.5);
    setFont(doc, 6.5, "bold", C.dark); doc.text(v, px + 1, g + 9.5, { maxWidth: pcW - 2 });
  });
  g += 15;

  // BOQ table
  const majorItems = boq?.majorItems ?? [
    { item: "Earthwork & Foundation (excavation, PCC, footing)", quantity: `${Math.round(builtUpArea * 0.08)} cum`, rate: "₹4,500/cum avg", amount: `₹${Math.round(builtUpArea * 0.08 * 4500 / 100000)}L` },
    { item: "RCC Structure (columns, beams, slabs — M20/Fe415)", quantity: `${Math.round(builtUpArea * 0.06)} cum`, rate: "₹11,000/cum", amount: `₹${Math.round(builtUpArea * 0.06 * 11000 / 100000)}L` },
    { item: "Brick / AAC Block Masonry (walls, partition)", quantity: `${Math.round(builtUpArea * 1.2)} sqft`, rate: "₹65/sqft", amount: `₹${Math.round(builtUpArea * 1.2 * 65 / 100000)}L` },
    { item: "Plastering (internal + external, 12mm thick)", quantity: `${Math.round(builtUpArea * 2.2)} sqft`, rate: "₹28/sqft", amount: `₹${Math.round(builtUpArea * 2.2 * 28 / 100000)}L` },
    { item: "Flooring (vitrified tiles 2×2 ft)", quantity: `${builtUpArea} sqft`, rate: "₹85/sqft", amount: `₹${Math.round(builtUpArea * 85 / 100000)}L` },
    { item: "Doors & Windows (hardwood + uPVC)", quantity: `${Math.round(template.rooms.length * 1.5)} units`, rate: "₹18,000/unit avg", amount: `₹${Math.round(template.rooms.length * 1.5 * 18000 / 100000)}L` },
    { item: "Electrical (wiring, DBs, fittings, conduits)", quantity: "Lump sum", rate: "—", amount: `₹${Math.round(builtUpArea * 60 / 100000)}L` },
    { item: "Plumbing & Sanitation (supply + drainage + fixtures)", quantity: "Lump sum", rate: "—", amount: `₹${Math.round(builtUpArea * 50 / 100000)}L` },
    { item: "Waterproofing (terrace + wet areas)", quantity: `${Math.round(template.plotWidth * template.plotLength)} sqft`, rate: "₹80/sqft", amount: `₹${Math.round(template.plotWidth * template.plotLength * 80 / 100000)}L` },
    { item: "Painting (interior + exterior)", quantity: `${Math.round(builtUpArea * 2.5)} sqft`, rate: "₹22/sqft", amount: `₹${Math.round(builtUpArea * 2.5 * 22 / 100000)}L` },
    { item: "Compound Wall, Gate, & Approach", quantity: "Lump sum", rate: "—", amount: `₹${Math.round((template.plotWidth + template.plotLength) * 2 * 1800 / 100000)}L` },
    { item: "Miscellaneous / Contingency (5%)", quantity: "—", rate: "5%", amount: `₹${Math.round(builtUpArea * 1600 * 0.05 / 100000)}L` },
  ];

  // Table header
  const bcols = [
    { h: "S.No", x: M,       w: 9  },
    { h: "Item / Description", x: M+9,   w: 95 },
    { h: "Quantity",  x: M+104, w: 28 },
    { h: "Rate",      x: M+132, w: 24 },
    { h: "Amount",    x: M+156, w: 30 },
  ];
  drawRect(doc, M, g, CW, 6.5, C.primary, undefined);
  setFont(doc, 6, "bold", C.white);
  bcols.forEach(c => doc.text(c.h, c.x + 1, g + 4.5));
  g += 6.5;

  let boqTotal = 0;
  majorItems.forEach((item, i) => {
    const rh2 = 5.5;
    if (g + rh2 > PH - TB - 18) return;
    drawRect(doc, M, g, CW, rh2, i%2===0 ? C.light : C.white, undefined);
    setFont(doc, 5.5, "normal", C.dark);
    doc.text(String(i + 1), bcols[0].x + 4, g + 3.8, { align: "center" });
    doc.text(item.item,      bcols[1].x + 1, g + 3.8, { maxWidth: bcols[1].w - 2 });
    doc.text(item.quantity,  bcols[2].x + 1, g + 3.8, { maxWidth: bcols[2].w - 2 });
    doc.text(item.rate,      bcols[3].x + 1, g + 3.8, { maxWidth: bcols[3].w - 2 });
    setFont(doc, 5.5, "bold", C.dark);
    doc.text(item.amount,    bcols[4].x + 1, g + 3.8, { maxWidth: bcols[4].w - 2 });
    g += rh2;
    try { boqTotal += parseFloat(item.amount.replace(/[₹L,]/g, "")) || 0; } catch { /* ok */ }
  });

  // Total row
  if (g < PH - TB - 10) {
    drawRect(doc, M, g, CW, 7, [220, 225, 255], C.primary, 0.4);
    setFont(doc, 7.5, "bold", C.primary);
    doc.text("GRAND TOTAL (APPROXIMATE)", bcols[1].x + 1, g + 4.8);
    doc.text(boq?.estimatedCostRange ?? costRange, bcols[4].x + 1, g + 4.8, { maxWidth: bcols[4].w - 2 });
    g += 9;
  }

  // General notes
  if (g < PH - TB - 50) {
    g = sectionHeading(doc, M, g + 2, "GENERAL NOTES, IS CODES REFERENCED & DISCLAIMER");
    const gnotes = [
      "1. These drawings are prepared by ArchAI (AI-generated). All structural, electrical & plumbing drawings MUST be reviewed, verified, and",
      "   stamped by a licensed Professional Engineer/Architect registered with COA/IEI before submission to any local authority.",
      "2. IS Codes Referenced: IS 456:2000 (RCC), IS 1893:2016 (Seismic), IS 875 Parts 1–3 (Loads), IS 800:2007 (Steel), IS 2911 (Piling),",
      "   IS 732:1989 (Electrical), IS 3043 (Earthing), IS 1172 (Water demand), IS 2470 (Sewage), IS 3114 (Cast iron drains), NBC 2016.",
      "3. BOQ rates are indicative 2024 market rates for India. Actual costs vary by location, contractor, and market conditions (±20–30%).",
      "4. Vastu guidelines followed wherever applicable. Structural requirements take precedence over Vastu in all conflict situations.",
      "5. Soil test / geotechnical investigation by certified lab is MANDATORY before finalizing foundation design.",
      "6. Obtain all statutory approvals: Building Plan Sanction, Commencement Certificate, Completion Certificate (as applicable).",
      "7. GRIHA/LEED green building rating recommended for this project — implement passive cooling, rainwater harvesting, solar PV.",
      "8. All room dimensions are clear/finished dimensions. Add wall thicknesses for structural member sizing.",
    ];
    gnotes.forEach((note, i) => {
      if (g > PH - TB - 8) return;
      setFont(doc, 5.5, i >= 1 && gnotes[i-1].startsWith(note.slice(0,1)) ? "normal" : (note.match(/^\d\./) ? "bold" : "normal"), C.dark);
      doc.text(note, M, g, { maxWidth: CW });
      g += 4.2;
    });
  }

  titleBlock(doc, PW, PH, "BOQ Summary & General Notes", "G-001", "12 of 12", template, dateStr);

  // ═══ SAVE ═════════════════════════════════════════════════════════════════════

  const filename = `ArchAI_Complete_CAD_Set_${template.name.replace(/[^a-z0-9]/gi, "_")}_${template.plotWidth}x${template.plotLength}ft.pdf`;
  doc.save(filename);
}

// ─── private page helpers ─────────────────────────────────────────────────────

function _noop(..._args: unknown[]) { /* retained for backward compat */ }
_noop(); // eslint
