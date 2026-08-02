/**
 * ArchAI — Professional CAD Drawing Generator
 * Follows IS 962:1989 (Code of Practice for Architectural & Building Drawings)
 * and NBC 2016 conventions.
 *
 * Line weight hierarchy (IS 962):
 *   0.70mm — Cut walls / building outline (heaviest)
 *   0.50mm — Visible edges, room boundaries
 *   0.35mm — Furniture, fixtures, secondary elements
 *   0.18mm — Dimension lines, grid, hatching
 *   0.12mm — Fine hatching, texture
 */
import jsPDF from "jspdf";

// ── Type aliases ────────────────────────────────────────────────────────────
type RGB = [number, number, number];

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

// ═══════════════════════════════════════════════════════════════════════
// COLOUR PALETTE — Professional architectural drawing palette
// ═══════════════════════════════════════════════════════════════════════
const C = {
  black:       [20, 20, 20]         as RGB,
  wallPoché:   [58, 58, 58]         as RGB,  // cut wall fill (poché)
  wallLine:    [30, 30, 30]         as RGB,  // wall outline
  roomFill:    [252, 251, 246]      as RGB,  // habitable room interior
  wetFill:     [235, 248, 255]      as RGB,  // bathroom / kitchen
  dimColor:    [70, 70, 70]         as RGB,  // dimension lines / text
  gridColor:   [170, 175, 200]      as RGB,  // structural grid
  gridBubble:  [50, 60, 140]        as RGB,  // grid bubble stroke
  gridText:    [255, 255, 255]      as RGB,
  furniture:   [100, 100, 115]      as RGB,
  window:      [90, 140, 200]       as RGB,  // window glass
  door:        [50, 50, 50]         as RGB,
  section:     [180, 30, 30]        as RGB,  // section cut
  sectionFill: [255, 230, 230]      as RGB,
  elec:        [160, 100, 0]        as RGB,
  plumb:       [0, 100, 140]        as RGB,
  struct:      [80, 80, 95]         as RGB,
  primary:     [40, 60, 160]        as RGB,
  accent:      [200, 50, 50]        as RGB,
  gray:        [110, 110, 125]      as RGB,
  light:       [245, 246, 250]      as RGB,
  white:       [255, 255, 255]      as RGB,
  green:       [30, 140, 60]        as RGB,
  amber:       [190, 100, 0]        as RGB,
  bgBlue:      [235, 245, 255]      as RGB,
  dark:        [20, 20, 30]         as RGB,
  road:        [180, 185, 195]      as RGB,
  earth:       [160, 130, 90]       as RGB,
  concrete:    [180, 180, 185]      as RGB,
  rcc:         [130, 135, 145]      as RGB,
};

// Line weights (mm) — IS 962:1989
const LW = {
  outline:   0.70,  // building outer wall / heavy outline
  wall:      0.50,  // room wall lines in plan
  visible:   0.35,  // visible edges, furniture
  thin:      0.20,  // annotations, leaders
  dim:       0.18,  // dimension lines
  hatch:     0.10,  // hatching
  grid:      0.12,  // grid reference lines
};

// ═══════════════════════════════════════════════════════════════════════
// UTILITY HELPERS
// ═══════════════════════════════════════════════════════════════════════

function hexToRgb(hex: string): RGB {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return [148, 163, 184];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

function lighten(rgb: RGB, a = 0.82): RGB {
  return [
    Math.round(rgb[0] + (255 - rgb[0]) * a),
    Math.round(rgb[1] + (255 - rgb[1]) * a),
    Math.round(rgb[2] + (255 - rgb[2]) * a),
  ];
}

function setFont(doc: jsPDF, size: number, style: "normal" | "bold" | "italic" = "normal", color: RGB = C.black) {
  doc.setFontSize(size);
  doc.setFont("helvetica", style);
  doc.setTextColor(...color);
}

function setDraw(doc: jsPDF, color: RGB, lw: number) {
  doc.setDrawColor(...color);
  doc.setLineWidth(lw);
}

function setFill(doc: jsPDF, color: RGB) {
  doc.setFillColor(...color);
}

function dLine(doc: jsPDF, x1: number, y1: number, x2: number, y2: number, color: RGB = C.black, lw = LW.thin) {
  setDraw(doc, color, lw);
  doc.line(x1, y1, x2, y2);
}

function dRect(doc: jsPDF, x: number, y: number, w: number, h: number,
               fill?: RGB, stroke?: RGB, lw = LW.thin) {
  if (fill) setFill(doc, fill);
  if (stroke) setDraw(doc, stroke, lw);
  const s = fill && stroke ? "FD" : fill ? "F" : "S";
  if (!fill && stroke) setDraw(doc, stroke, lw);
  doc.rect(x, y, w, h, s);
}

function dCircle(doc: jsPDF, cx: number, cy: number, r: number,
                 fill?: RGB, stroke?: RGB, lw = LW.thin) {
  if (fill) setFill(doc, fill);
  if (stroke) setDraw(doc, stroke, lw);
  const s = fill && stroke ? "FD" : fill ? "F" : "S";
  doc.circle(cx, cy, r, s);
}

function dArc(doc: jsPDF, cx: number, cy: number, r: number,
              startDeg: number, endDeg: number, color: RGB = C.black, lw = LW.thin) {
  setDraw(doc, color, lw);
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const a1 = (startDeg + (endDeg - startDeg) * (i / steps)) * Math.PI / 180;
    const a2 = (startDeg + (endDeg - startDeg) * ((i + 1) / steps)) * Math.PI / 180;
    doc.line(cx + r * Math.cos(a1), cy + r * Math.sin(a1),
             cx + r * Math.cos(a2), cy + r * Math.sin(a2));
  }
}

// ═══════════════════════════════════════════════════════════════════════
// HATCHING PATTERNS
// ═══════════════════════════════════════════════════════════════════════

/** 45-degree diagonal hatch clipped to rectangle */
function hatch45(doc: jsPDF, x: number, y: number, w: number, h: number,
                 spacing = 1.8, lw = LW.hatch, color: RGB = [100, 100, 100]) {
  setDraw(doc, color, lw);
  for (let t = -h; t <= w; t += spacing) {
    const sx = t >= 0 ? x + t : x;
    const sy = t >= 0 ? y : y - t;
    const ex = (t + h) <= w ? x + t + h : x + w;
    const ey = (t + h) <= w ? y + h : y + (w - t);
    if (sx < x + w && ex > x && sy < y + h && ey > y) {
      doc.line(sx, sy, ex, ey);
    }
  }
}

/** 135-degree hatch (opposite diagonal) */
function hatch135(doc: jsPDF, x: number, y: number, w: number, h: number,
                  spacing = 1.8, lw = LW.hatch, color: RGB = [100, 100, 100]) {
  setDraw(doc, color, lw);
  for (let t = -h; t <= w; t += spacing) {
    const sx = t >= 0 ? x + t : x;
    const sy = t >= 0 ? y + h : y + h + t;
    const ex = (t + h) <= w ? x + t + h : x + w;
    const ey = (t + h) <= w ? y : y + (h - (w - t));
    if (sx < x + w && ex > x && Math.min(sy, ey) < y + h && Math.max(sy, ey) > y) {
      doc.line(sx, Math.max(y, Math.min(sy, y + h)), ex, Math.max(y, Math.min(ey, y + h)));
    }
  }
}

/** Cross-hatch (concrete / RCC) */
function hatchCross(doc: jsPDF, x: number, y: number, w: number, h: number,
                    spacing = 2.5, lw = LW.hatch, color: RGB = C.rcc) {
  hatch45(doc, x, y, w, h, spacing, lw, color);
  hatch135(doc, x, y, w, h, spacing, lw, color);
}

/** Brick hatching — horizontal courses with staggered perpends */
function hatchBrick(doc: jsPDF, x: number, y: number, w: number, h: number, courseH = 2.4) {
  setDraw(doc, C.wallPoché, LW.hatch);
  // Horizontal course lines
  for (let cy2 = y + courseH; cy2 < y + h; cy2 += courseH) {
    doc.line(x, cy2, x + w, cy2);
  }
  // Staggered perpends
  const perpSpacing = 5.0;
  let row = 0;
  for (let cy2 = y; cy2 < y + h; cy2 += courseH, row++) {
    const offset = (row % 2) * (perpSpacing / 2);
    for (let px = x + offset; px < x + w; px += perpSpacing) {
      doc.line(px, cy2, px, Math.min(cy2 + courseH, y + h));
    }
  }
}

/** Earth / natural ground hatching below grade */
function hatchEarth(doc: jsPDF, x: number, y: number, w: number, h: number) {
  setFill(doc, [195, 168, 128]);
  doc.rect(x, y, w, h, "F");
  setDraw(doc, [130, 100, 60], LW.hatch);
  // Short diagonal strokes
  for (let ey = y; ey < y + h; ey += 2.5) {
    for (let ex = x; ex < x + w; ex += 4) {
      const jx = (ex + ey * 0.3) % w;
      doc.line(x + jx, ey, x + Math.min(jx + 2.5, w), ey + 1.5);
    }
  }
}

/** Concrete (plain) fill */
function hatchPCC(doc: jsPDF, x: number, y: number, w: number, h: number) {
  dRect(doc, x, y, w, h, [210, 210, 215]);
  hatchCross(doc, x, y, w, h, 2.8, LW.hatch, [160, 160, 170]);
}

// ═══════════════════════════════════════════════════════════════════════
// ARCHITECTURAL SYMBOL HELPERS
// ═══════════════════════════════════════════════════════════════════════

/**
 * Draw a proper door symbol in plan view.
 * wallSide: which wall of the room the door opens from.
 * The door leaf is a line, the swing is a quarter-circle arc.
 */
function drawDoorPlan(
  doc: jsPDF,
  rx: number, ry: number, rw: number, rh: number,
  side: "top" | "bottom" | "left" | "right",
  doorWidthFrac = 0.38, scale = 1
) {
  const dw = Math.min(rw * doorWidthFrac, rh * doorWidthFrac, 9 * scale, 8);
  setDraw(doc, C.door, LW.visible);

  if (side === "bottom") {
    const hx = rx + rw * 0.5 - dw / 2;
    const hy = ry + rh;
    // Gap: white out the wall opening
    dRect(doc, hx - 0.3, hy - 0.5, dw + 0.6, 1.5, C.roomFill);
    // Door leaf (thin line from hinge)
    doc.line(hx, hy, hx + dw, hy);
    // Arc swing
    dArc(doc, hx, hy, dw, 0, -90, C.door, LW.thin);
    // Threshold line
    setDraw(doc, C.door, LW.dim);
    doc.line(hx, hy, hx + dw, hy);
  } else if (side === "top") {
    const hx = rx + rw * 0.5 - dw / 2;
    const hy = ry;
    dRect(doc, hx - 0.3, hy - 0.8, dw + 0.6, 1.5, C.roomFill);
    doc.line(hx, hy, hx + dw, hy);
    dArc(doc, hx, hy, dw, 0, 90, C.door, LW.thin);
    setDraw(doc, C.door, LW.dim);
    doc.line(hx, hy, hx + dw, hy);
  } else if (side === "right") {
    const hx = rx + rw;
    const hy = ry + rh * 0.5 - dw / 2;
    dRect(doc, hx - 0.8, hy - 0.3, 1.5, dw + 0.6, C.roomFill);
    doc.line(hx, hy, hx, hy + dw);
    dArc(doc, hx, hy + dw, dw, -90, 0, C.door, LW.thin);
    setDraw(doc, C.door, LW.dim);
    doc.line(hx, hy, hx, hy + dw);
  } else {
    const hx = rx;
    const hy = ry + rh * 0.5 - dw / 2;
    dRect(doc, hx - 0.8, hy - 0.3, 1.5, dw + 0.6, C.roomFill);
    doc.line(hx, hy, hx, hy + dw);
    dArc(doc, hx, hy + dw, dw, -90, -180, C.door, LW.thin);
    setDraw(doc, C.door, LW.dim);
    doc.line(hx, hy, hx, hy + dw);
  }
}

/**
 * Window symbol in plan — three parallel lines in wall opening.
 * Represents: outer wall face / glass / inner wall face
 */
function drawWindowPlan(doc: jsPDF, x: number, y: number, length: number,
                        horiz = true, wallThick = 1.2) {
  setDraw(doc, C.window, LW.visible);
  if (horiz) {
    // 3 horizontal lines
    doc.line(x, y,                   x + length, y);
    doc.line(x, y + wallThick * 0.5, x + length, y + wallThick * 0.5);
    doc.line(x, y + wallThick,       x + length, y + wallThick);
    // End caps
    setDraw(doc, C.wallLine, LW.wall);
    doc.line(x, y, x, y + wallThick);
    doc.line(x + length, y, x + length, y + wallThick);
  } else {
    doc.line(x,                   y, x,                   y + length);
    doc.line(x + wallThick * 0.5, y, x + wallThick * 0.5, y + length);
    doc.line(x + wallThick,       y, x + wallThick,       y + length);
    setDraw(doc, C.wallLine, LW.wall);
    doc.line(x, y, x + wallThick, y);
    doc.line(x, y + length, x + wallThick, y + length);
  }
}

/** Column symbol — solid square with cross hatching (IS 962) */
function drawColumnPlan(doc: jsPDF, cx: number, cy: number, size = 3.5) {
  const hs = size / 2;
  dRect(doc, cx - hs, cy - hs, size, size, C.wallPoché, C.wallLine, LW.wall);
  setDraw(doc, C.white, LW.hatch);
  doc.line(cx - hs, cy - hs, cx + hs, cy + hs);
  doc.line(cx + hs, cy - hs, cx - hs, cy + hs);
}

/** Stair symbol with direction arrow (plan view) */
function drawStairsPlan(doc: jsPDF, x: number, y: number, w: number, h: number,
                        nSteps = 8, goingUp = true) {
  dRect(doc, x, y, w, h, [235, 238, 248], C.struct, LW.visible);
  setDraw(doc, C.struct, LW.hatch);
  const stepH = h / nSteps;
  for (let s = 1; s < nSteps; s++) {
    doc.line(x, y + s * stepH, x + w, y + s * stepH);
  }
  // Direction arrow through center
  const ax = x + w / 2;
  const ay1 = goingUp ? y + h * 0.75 : y + h * 0.25;
  const ay2 = goingUp ? y + h * 0.1 : y + h * 0.9;
  setDraw(doc, C.primary, LW.thin);
  doc.line(ax, ay1, ax, ay2);
  // Arrow head
  const adir = goingUp ? -1 : 1;
  doc.line(ax, ay2, ax - 1.5, ay2 + adir * 3);
  doc.line(ax, ay2, ax + 1.5, ay2 + adir * 3);
  setFont(doc, 4, "bold", C.primary);
  doc.text(goingUp ? "UP" : "DN", ax, ay1 + adir * -2, { align: "center" });
  setFont(doc, 3.5, "normal", C.gray);
  doc.text(`${nSteps}R`, ax, y + h / 2 + 1, { align: "center" });
}

/** WC (water closet) plan symbol */
function drawWC(doc: jsPDF, cx: number, cy: number, w: number, h: number) {
  // Tank rectangle
  const tankH = h * 0.28;
  dRect(doc, cx - w / 2, cy - h / 2, w, tankH, [220, 235, 250], C.plumb, LW.visible);
  // Bowl (ellipse approximation with circles)
  dCircle(doc, cx, cy + h * 0.05, w * 0.38, [230, 245, 255], C.plumb, LW.visible);
  // Seat (slightly smaller)
  setDraw(doc, C.plumb, LW.thin);
  doc.ellipse(cx, cy + h * 0.05, w * 0.30, h * 0.28, "S");
}

/** Wash basin plan symbol */
function drawBasin(doc: jsPDF, cx: number, cy: number, w: number, h: number) {
  // Outer ledge
  dRect(doc, cx - w / 2, cy - h / 2, w, h, [225, 240, 255], C.plumb, LW.visible);
  // Inner bowl
  setDraw(doc, C.plumb, LW.thin);
  doc.ellipse(cx, cy + h * 0.05, w * 0.35, h * 0.32, "S");
  // Drain
  dCircle(doc, cx, cy + h * 0.12, 0.8, C.plumb, undefined);
}

/** Shower tray symbol */
function drawShower(doc: jsPDF, x: number, y: number, w: number, h: number) {
  dRect(doc, x, y, w, h, [215, 240, 255], C.plumb, LW.visible);
  // Cross shower head indication
  const cx2 = x + w * 0.5, cy2 = y + h * 0.3;
  dCircle(doc, cx2, cy2, 2, undefined, C.plumb, LW.thin);
  setDraw(doc, C.plumb, LW.hatch);
  doc.line(cx2 - 1.5, cy2, cx2 + 1.5, cy2);
  doc.line(cx2, cy2 - 1.5, cx2, cy2 + 1.5);
  // Drain
  dCircle(doc, x + w * 0.5, y + h * 0.8, 1.2, undefined, C.plumb, LW.hatch);
}

/** Bed symbol (plan view) */
function drawBed(doc: jsPDF, cx: number, cy: number, w: number, h: number) {
  // Mattress
  dRect(doc, cx - w / 2, cy - h / 2, w, h, [240, 238, 255], C.furniture, LW.visible);
  // Pillow(s)
  const pw = Math.min(w * 0.35, 5), ph = Math.min(h * 0.2, 3);
  dRect(doc, cx - pw - 0.5, cy - h / 2 + 1, pw, ph, [250, 249, 255], C.furniture, LW.hatch);
  dRect(doc, cx + 0.5,       cy - h / 2 + 1, pw, ph, [250, 249, 255], C.furniture, LW.hatch);
  // Headboard (top thick line)
  setDraw(doc, C.furniture, LW.visible);
  doc.line(cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2);
}

/** Dining table (oval) with chairs */
function drawDiningSet(doc: jsPDF, cx: number, cy: number, tw: number, th: number) {
  // Table oval
  setDraw(doc, C.furniture, LW.visible);
  setFill(doc, [248, 245, 235]);
  doc.ellipse(cx, cy, tw / 2, th / 2, "FD");
  // Chairs (small rectangles around table)
  const chairs = [
    [cx, cy - th / 2 - 2.5, tw * 0.3, 1.8],
    [cx, cy + th / 2 + 2.5, tw * 0.3, 1.8],
    [cx - tw / 2 - 2.5, cy, 1.8, th * 0.3],
    [cx + tw / 2 + 2.5, cy, 1.8, th * 0.3],
  ];
  chairs.forEach(([ccx, ccy, cw, ch]) => {
    dRect(doc, (ccx as number) - (cw as number) / 2, (ccy as number) - (ch as number) / 2,
          cw as number, ch as number, [240, 237, 228], C.furniture, LW.hatch);
  });
}

/** Sofa / seating symbol */
function drawSofa(doc: jsPDF, x: number, y: number, w: number, h: number) {
  // Sofa body
  dRect(doc, x, y, w, h, [238, 235, 250], C.furniture, LW.visible);
  // Back cushion (top strip)
  dRect(doc, x, y, w, h * 0.3, [228, 225, 240], C.furniture, LW.hatch);
  // Seat cushions (2–3 depending on width)
  const nCush = w > 18 ? 3 : 2;
  const cushW = (w - 1) / nCush;
  for (let c = 0; c < nCush; c++) {
    dRect(doc, x + 0.5 + c * cushW, y + h * 0.32, cushW - 0.5, h * 0.65,
          [245, 242, 255], C.furniture, LW.hatch);
  }
  // Arms
  dRect(doc, x, y + h * 0.3, 1.5, h * 0.7, [228, 225, 240], C.furniture, LW.visible);
  dRect(doc, x + w - 1.5, y + h * 0.3, 1.5, h * 0.7, [228, 225, 240], C.furniture, LW.visible);
}

/** Kitchen counter (plan) */
function drawKitchenCounter(doc: jsPDF, x: number, y: number, w: number, h: number,
                            sinkAt: "left" | "center" | "right" = "center") {
  // Counter top
  dRect(doc, x, y, w, h, [242, 240, 230], C.furniture, LW.visible);
  // Sink (circle in counter)
  const sinkX = sinkAt === "left" ? x + h * 0.7 :
                sinkAt === "right" ? x + w - h * 0.7 : x + w / 2;
  dCircle(doc, sinkX, y + h / 2, h * 0.32, [215, 235, 250], C.plumb, LW.visible);
  dCircle(doc, sinkX, y + h / 2, 0.7, C.plumb, undefined);
  // Hob burners if wide enough
  if (w > 18) {
    const hobX = sinkAt === "left" ? x + w * 0.65 : x + w * 0.3;
    for (let b = 0; b < 2; b++) {
      for (let r = 0; r < 2; r++) {
        dCircle(doc, hobX + b * h * 0.7, y + h * 0.3 + r * h * 0.4, h * 0.15,
                [235, 230, 220], C.furniture, LW.hatch);
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// DIMENSION HELPERS — IS 962 (oblique tick marks, not arrows)
// ═══════════════════════════════════════════════════════════════════════

/**
 * Format a real-world distance in feet to  X′-Y″ (Z.ZZm)
 * Used for IS 962 dimension strings.
 */
function fmtFtIn(ft: number): string {
  const totalIn = Math.round(Math.abs(ft) * 12);
  const fPart = Math.floor(totalIn / 12);
  const iPart = totalIn % 12;
  const mStr = (Math.abs(ft) * 0.3048).toFixed(2);
  const ftStr = iPart > 0 ? `${fPart}′-${iPart}″` : `${fPart}′-0″`;
  return `${ftStr} (${mStr}m)`;
}

/** Single dimension line (horizontal or vertical) with IS 962 oblique tick marks */
function dimLine(doc: jsPDF, x1: number, y1: number, x2: number, y2: number,
                 label: string, offset = 5, horizontal = true) {
  const col = C.dimColor;
  setDraw(doc, col, LW.dim);

  if (horizontal) {
    // Extension lines
    doc.line(x1, y1 - 0.5, x1, y1 + offset + 1.5);
    doc.line(x2, y1 - 0.5, x2, y1 + offset + 1.5);
    // Dimension line
    doc.line(x1, y1 + offset, x2, y1 + offset);
    // Oblique tick marks (45° short strokes)
    const tk = 1.8;
    doc.line(x1 - tk * 0.5, y1 + offset - tk * 0.5, x1 + tk * 0.5, y1 + offset + tk * 0.5);
    doc.line(x2 - tk * 0.5, y1 + offset - tk * 0.5, x2 + tk * 0.5, y1 + offset + tk * 0.5);
    // Text
    setFont(doc, 4.5, "normal", col);
    doc.text(label, (x1 + x2) / 2, y1 + offset + 3.0, { align: "center" });
  } else {
    doc.line(x1 - 0.5, y1, x1 + offset + 1.5, y1);
    doc.line(x1 - 0.5, y2, x1 + offset + 1.5, y2);
    doc.line(x1 + offset, y1, x1 + offset, y2);
    const tk = 1.8;
    doc.line(x1 + offset - tk * 0.5, y1 - tk * 0.5, x1 + offset + tk * 0.5, y1 + tk * 0.5);
    doc.line(x1 + offset - tk * 0.5, y2 - tk * 0.5, x1 + offset + tk * 0.5, y2 + tk * 0.5);
    setFont(doc, 4.5, "normal", col);
    // Vertical text for vertical dimension
    doc.text(label, x1 + offset + 3.0, (y1 + y2) / 2, { align: "center" });
  }
}

/**
 * Chain dimension string — multiple segments along the horizontal axis.
 * @param scale  PDF-units per foot; when supplied, labels show X′-Y″ (Zm) format.
 *               When omitted, raw PDF-unit values are shown.
 */
function chainDimH(doc: jsPDF, xs: number[], y: number, offset: number, scale?: number) {
  if (xs.length < 2) return;
  setDraw(doc, C.dimColor, LW.dim);
  const col = C.dimColor;
  const tk = 1.8;
  // Extension (witness) lines
  xs.forEach(x => {
    doc.line(x, y - 0.5, x, y + offset + 1.5);
  });
  // Dimension baseline
  doc.line(xs[0], y + offset, xs[xs.length - 1], y + offset);
  for (let i = 0; i < xs.length - 1; i++) {
    const x1 = xs[i], x2 = xs[i + 1];
    const mid = (x1 + x2) / 2;
    const lenPdf = x2 - x1;
    setDraw(doc, col, LW.dim);
    // Oblique tick marks (IS 962 — 45° short strokes)
    doc.line(x1 - tk * 0.5, y + offset - tk * 0.5, x1 + tk * 0.5, y + offset + tk * 0.5);
    doc.line(x2 - tk * 0.5, y + offset - tk * 0.5, x2 + tk * 0.5, y + offset + tk * 0.5);
    const label = scale ? fmtFtIn(lenPdf / scale) : `${Math.round(lenPdf * 10) / 10}`;
    setFont(doc, 3.6, "normal", col);
    doc.text(label, mid, y + offset + 2.8, {
      align: "center",
      maxWidth: Math.max(lenPdf - 1, 4),
    });
  }
}

/**
 * Chain dimension string — multiple segments along the vertical axis.
 * @param scale  PDF-units per foot; labels show X′-Y″ (Zm) when supplied.
 */
function chainDimV(doc: jsPDF, ys: number[], x: number, offset: number, scale?: number) {
  if (ys.length < 2) return;
  setDraw(doc, C.dimColor, LW.dim);
  const col = C.dimColor;
  const tk = 1.8;
  ys.forEach(y => doc.line(x - 0.5, y, x + offset + 1.5, y));
  doc.line(x + offset, ys[0], x + offset, ys[ys.length - 1]);
  for (let i = 0; i < ys.length - 1; i++) {
    const y1 = ys[i], y2 = ys[i + 1];
    const mid = (y1 + y2) / 2;
    const lenPdf = y2 - y1;
    setDraw(doc, col, LW.dim);
    doc.line(x + offset - tk * 0.5, y1 - tk * 0.5, x + offset + tk * 0.5, y1 + tk * 0.5);
    doc.line(x + offset - tk * 0.5, y2 - tk * 0.5, x + offset + tk * 0.5, y2 + tk * 0.5);
    const label = scale ? fmtFtIn(lenPdf / scale) : `${Math.round(lenPdf * 10) / 10}`;
    setFont(doc, 3.6, "normal", col);
    // Write vertically — rotate text 90°
    doc.text(label, x + offset + 3.2, mid + 1, { align: "left", maxWidth: Math.max(lenPdf - 1, 4) });
  }
}

/** Level / datum mark (triangular symbol with elevation) */
function drawLevelMark(doc: jsPDF, x: number, y: number, elevation: string,
                       pointRight = false) {
  setFill(doc, C.black);
  setDraw(doc, C.black, LW.thin);
  const s = 2.5;
  if (pointRight) {
    doc.triangle(x, y, x + s * 1.4, y - s, x + s * 1.4, y + s, "FD");
    doc.line(x + s * 1.4, y, x + s * 4, y);
  } else {
    doc.triangle(x, y, x - s * 1.4, y - s, x - s * 1.4, y + s, "FD");
    doc.line(x - s * 1.4, y, x - s * 4, y);
  }
  setFont(doc, 4.5, "bold", C.black);
  doc.text(elevation, pointRight ? x + s * 4.2 : x - s * 4.2, y + 1.5,
           { align: pointRight ? "left" : "right" });
}

/** Grid reference bubble */
function drawGridBubble(doc: jsPDF, cx: number, cy: number, label: string, r = 4.5) {
  dCircle(doc, cx, cy, r, C.white, C.gridBubble, LW.thin);
  setFont(doc, r > 4 ? 5.5 : 4.5, "bold", C.gridBubble);
  doc.text(label, cx, cy + 1.5, { align: "center" });
}

/** Section cut bubble */
function drawSectionBubble(doc: jsPDF, cx: number, cy: number, label: string, r = 4) {
  dCircle(doc, cx, cy, r, C.sectionFill, C.section, LW.thin);
  setFont(doc, 5, "bold", C.section);
  doc.text(label, cx, cy + 1.5, { align: "center" });
}

/** Leader line with annotation */
function drawLeader(doc: jsPDF, fromX: number, fromY: number,
                    toX: number, toY: number, note: string) {
  setDraw(doc, C.dimColor, LW.dim);
  doc.line(fromX, fromY, toX, toY);
  const dx = toX - fromX, dy = toY - fromY;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len > 0) {
    const ux = dx / len, uy = dy / len;
    const ah = 2.5;
    doc.line(fromX, fromY, fromX - ux * ah + uy * ah * 0.5, fromY - uy * ah - ux * ah * 0.5);
    doc.line(fromX, fromY, fromX - ux * ah - uy * ah * 0.5, fromY - uy * ah + ux * ah * 0.5);
  }
  // Note shelf
  const shelfDir = toX >= fromX ? 1 : -1;
  doc.line(toX, toY, toX + shelfDir * 10, toY);
  setFont(doc, 4.5, "normal", C.dimColor);
  doc.text(note, toX + shelfDir * 11, toY + 1, { align: shelfDir > 0 ? "left" : "right" });
}

// ═══════════════════════════════════════════════════════════════════════
// PROFESSIONAL TITLE BLOCK (IS 962 layout)
// ═══════════════════════════════════════════════════════════════════════
function titleBlock(doc: jsPDF, PW: number, PH: number,
                    drawingTitle: string, drawingNo: string, sheetNo: string,
                    template: CADReportOptions["template"], dateStr: string) {
  const bh = 24, y = PH - bh;

  // Outer border
  dRect(doc, 0, y, PW, bh, [250, 250, 250], C.wallLine, 0.4);

  // Logo zone
  dRect(doc, 0, y, 72, bh, C.primary);
  setFont(doc, 11, "bold", C.white);
  doc.text("ArchAI", 4, y + 8);
  setFont(doc, 5, "normal", [190, 205, 255]);
  doc.text("AI-Powered Architectural Design", 4, y + 13.5);
  doc.text("Compliant to IS 962:1989 | NBC 2016", 4, y + 18);
  doc.text("archai.design", 4, y + 22.5);

  // Project name zone
  dLine(doc, 72, y, 72, PH, C.wallLine, 0.3);
  setFont(doc, 8, "bold", C.dark);
  doc.text(template.name, 76, y + 6, { maxWidth: 68 });
  setFont(doc, 5.5, "normal", C.gray);
  doc.text(`${template.plotWidth}×${template.plotLength} ft  |  Style: ${template.style.replace(/_/g, " ")}`, 76, y + 11);
  doc.text(drawingTitle, 76, y + 16, { maxWidth: 68 });

  // Drawing number zone
  dLine(doc, 145, y, 145, PH, C.wallLine, 0.3);
  setFont(doc, 5, "bold", C.gray);
  doc.text("DRAWING NO.", 148, y + 5);
  setFont(doc, 8, "bold", C.primary);
  doc.text(drawingNo, 148, y + 11);
  dLine(doc, 145, y + 14, PW, y + 14, C.gray, 0.2);
  setFont(doc, 5, "bold", C.gray);
  doc.text("SHEET", 148, y + 18);
  setFont(doc, 7, "bold", C.dark);
  doc.text(sheetNo, 148, y + 23);

  // Date / status zone
  dLine(doc, 172, y, 172, PH, C.wallLine, 0.3);
  setFont(doc, 5, "bold", C.gray);
  doc.text("DATE", 175, y + 5);
  setFont(doc, 5.5, "normal", C.dark);
  doc.text(dateStr, 175, y + 9.5);
  dLine(doc, 172, y + 14, PW, y + 14, C.gray, 0.2);
  setFont(doc, 5, "bold", C.gray);
  doc.text("STATUS", 175, y + 18);
  setFont(doc, 5.5, "bold", [20, 120, 50]);
  doc.text("FOR REFERENCE", 175, y + 22.5);
}

/** Page header band */
function pageHeader(doc: jsPDF, PW: number, title: string) {
  dRect(doc, 0, 0, PW, 11, C.primary);
  dRect(doc, 0, 10.5, PW, 0.4, C.accent);
  setFont(doc, 10, "bold", C.white);
  doc.text("ArchAI", 5, 8);
  setFont(doc, 6.5, "normal", [210, 220, 255]);
  doc.text(title, PW / 2, 8, { align: "center" });
}

/** Page border (drafting table style) */
function pageBorder(doc: jsPDF, PW: number, PH: number, TB: number) {
  setDraw(doc, C.wallLine, 0.6);
  doc.rect(7, 12, PW - 14, PH - TB - 14, "S");
  setDraw(doc, C.gray, 0.15);
  doc.rect(5, 10, PW - 10, PH - TB - 10, "S");
}

/** Compass rose (professional multi-point) */
function compassRose(doc: jsPDF, cx: number, cy: number, r = 8) {
  // Background circle
  dCircle(doc, cx, cy, r + 1.5, C.white, C.dimColor, LW.dim);
  // N pointer — filled
  setFill(doc, C.primary);
  setDraw(doc, C.primary, LW.thin);
  doc.triangle(cx, cy - r, cx - 2.2, cy, cx + 2.2, cy, "F");
  // S pointer — open
  setFill(doc, C.white);
  setDraw(doc, C.primary, LW.thin);
  doc.triangle(cx, cy + r, cx - 2.2, cy, cx + 2.2, cy, "FD");
  // E / W minor points
  setFill(doc, [150, 160, 200]);
  doc.triangle(cx + r, cy, cx, cy - 1.5, cx, cy + 1.5, "F");
  doc.triangle(cx - r, cy, cx, cy - 1.5, cx, cy + 1.5, "F");
  // Cross lines
  setDraw(doc, C.dimColor, LW.hatch);
  doc.line(cx, cy - r, cx, cy + r);
  doc.line(cx - r, cy, cx + r, cy);
  // Labels
  setFont(doc, 7, "bold", C.primary);
  doc.text("N", cx, cy - r - 2, { align: "center" });
  setFont(doc, 5, "normal", C.gray);
  doc.text("S", cx, cy + r + 4, { align: "center" });
  doc.text("E", cx + r + 2.5, cy + 1, { align: "left" });
  doc.text("W", cx - r - 2.5, cy + 1, { align: "right" });
}

/** Graphic scale bar */
function scaleBar(doc: jsPDF, x: number, y: number, pxPerFt: number,
                  ftPerSeg = 5, segs = 4) {
  const segW = pxPerFt * ftPerSeg;
  for (let i = 0; i < segs; i++) {
    setFill(doc, i % 2 === 0 ? C.black : C.white);
    setDraw(doc, C.black, LW.dim);
    doc.rect(x + i * segW, y, segW, 2, "FD");
  }
  setDraw(doc, C.black, LW.dim);
  doc.line(x, y - 0.8, x, y + 3);
  doc.line(x + segs * segW, y - 0.8, x + segs * segW, y + 3);
  setFont(doc, 4.5, "normal", C.dimColor);
  doc.text("0", x, y + 5.5, { align: "center" });
  for (let i = 1; i <= segs; i++) {
    doc.text(`${i * ftPerSeg}`, x + i * segW, y + 5.5, { align: "center" });
  }
  doc.text("ft", x + segs * segW + 3, y + 5.5, { align: "left" });
  setFont(doc, 4, "italic", C.gray);
  doc.text(`Graphic Scale`, x + segs * segW / 2, y + 9, { align: "center" });
}

/** Section heading */
function sectionHeading(doc: jsPDF, M: number, y: number, title: string): number {
  dRect(doc, M, y, 186 - M, 6.5, lighten(C.primary, 0.88), C.primary, 0.3);
  setFont(doc, 7, "bold", C.primary);
  doc.text(title, M + 2, y + 4.5);
  return y + 10;
}

// ═══════════════════════════════════════════════════════════════════════
// ROOM ANALYSIS HELPERS
// ═══════════════════════════════════════════════════════════════════════

function isWetRoom(name: string) {
  const n = name.toLowerCase();
  return n.includes("bath") || n.includes("toilet") || n.includes("wc") ||
         n.includes("wash") || n.includes("kitchen") || n.includes("util");
}

function isBedroom(name: string) { return name.toLowerCase().includes("bed"); }

function isLiving(name: string) {
  const n = name.toLowerCase();
  return n.includes("living") || n.includes("hall") || n.includes("lounge") || n.includes("drawing");
}

function isDining(name: string) {
  const n = name.toLowerCase();
  return n.includes("dining") || n.includes("eat");
}

function isKitchen(name: string) { return name.toLowerCase().includes("kitchen"); }

function isBath(name: string) {
  const n = name.toLowerCase();
  return n.includes("bath") || n.includes("toilet") || n.includes("wc");
}

function isStair(name: string) { return name.toLowerCase().includes("stair"); }

// ═══════════════════════════════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════════════════════════════

export function generateCADReport(opts: CADReportOptions): void {
  const { template, soilData, geoData, recommendations, analysisData, plotScan } = opts;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const PW = 210, PH = 297, M = 10;
  const TB = 24; // title block height
  const CW = PW - 2 * M;

  const styleLabel = template.style.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  const dateStr = new Date().toLocaleDateString("en-IN",
    { day: "numeric", month: "short", year: "numeric" });
  const area = template.plotWidth * template.plotLength;

  // Column grid spacing
  const colSpacingX = Math.min(template.plotWidth  / Math.ceil(template.plotWidth  / 14), 14);
  const colSpacingY = Math.min(template.plotLength / Math.ceil(template.plotLength / 14), 14);

  // ═══ PAGE 1: COVER SHEET ═══════════════════════════════════════════════

  // Cover gradient
  dRect(doc, 0, 0, PW, 60, C.primary);
  // Decorative accent stripe
  dRect(doc, 0, 58, PW, 3, C.accent);
  // Fine rule
  setDraw(doc, [120, 140, 220], 0.3);
  doc.line(M, 42, PW - M, 42);

  setFont(doc, 30, "bold", C.white);
  doc.text("ArchAI", M, 28);
  setFont(doc, 8.5, "normal", [200, 210, 255]);
  doc.text("Complete Architectural & Engineering Drawing Set", M, 37);
  doc.text("AI-Powered | IS 962:1989 | NBC 2016 | IS 456:2000 | IS 1893:2016", M, 44);

  setFont(doc, 15, "bold", C.white);
  doc.text(template.name, PW - M, 26, { align: "right" });
  setFont(doc, 7, "normal", [210, 220, 255]);
  doc.text(`${template.plotWidth} × ${template.plotLength} ft  |  ${area.toLocaleString()} sq ft  |  ${styleLabel}`, PW - M, 33, { align: "right" });
  doc.text(`Generated: ${dateStr}`, PW - M, 40, { align: "right" });

  // Metadata strip
  dRect(doc, 0, 61, PW, 22, C.light);
  const metaItems: [string, string][] = [
    ["REGION",    geoData?.region ?? "India"],
    ["STATE",     geoData?.state ?? "—"],
    ["CLIMATE",   geoData?.climate ?? "—"],
    ["SOIL TYPE", soilData?.label ?? "Standard"],
    ["SEISMIC",   geoData?.region?.includes("Northeast") ? "Zone V" : geoData?.region?.includes("North") ? "Zone IV" : "Zone II–III"],
    ["FOUNDATION",soilData?.foundation.split(" ").slice(0, 3).join(" ") ?? "RCC Footing"],
  ];
  const mw = CW / metaItems.length;
  metaItems.forEach(([k, v], i) => {
    const x = M + i * mw;
    setFont(doc, 5, "bold", C.gray);
    doc.text(k, x + 1, 68);
    setFont(doc, 6.5, "bold", C.dark);
    doc.text(v, x + 1, 75, { maxWidth: mw - 2 });
    if (i > 0) dLine(doc, x, 62, x, 82, C.gray, 0.15);
  });
  dLine(doc, M, 82, PW - M, 82, C.gray, 0.2);

  // Drawing index
  let y = 92;
  setFont(doc, 10, "bold", C.dark);
  doc.text("DRAWING INDEX", M, y);
  dLine(doc, M, y + 1.5, PW - M, y + 1.5, C.primary, 0.5);
  y += 8;

  const drawings = [
    { no: "A-001", title: "Cover Sheet & Drawing Index",                    sheet: "01/12", disc: "ARCH" },
    { no: "A-002", title: "Site Plan — Plot Layout & Surroundings",         sheet: "02/12", disc: "ARCH" },
    { no: "A-003", title: "Ground Floor Plan — Architectural",              sheet: "03/12", disc: "ARCH" },
    { no: "A-004", title: "First Floor Plan — Architectural",               sheet: "04/12", disc: "ARCH" },
    { no: "A-005", title: "Front Elevation (South Face)",                   sheet: "05/12", disc: "ARCH" },
    { no: "A-006", title: "Side Elevations & Section A-A",                  sheet: "06/12", disc: "ARCH" },
    { no: "S-001", title: "Structural Plan — Column & Beam Grid",           sheet: "07/12", disc: "STRUCT" },
    { no: "S-002", title: "Foundation Plan & Section Details",              sheet: "08/12", disc: "STRUCT" },
    { no: "E-001", title: "Electrical Layout & Load Schedule",              sheet: "09/12", disc: "ELEC" },
    { no: "P-001", title: "Plumbing — Water Supply & Drainage",             sheet: "10/12", disc: "PLUMB" },
    { no: "M-001", title: "HVAC & Passive Design Strategy",                 sheet: "11/12", disc: "MEP" },
    { no: "G-001", title: "Bill of Quantities & General Notes",             sheet: "12/12", disc: "GENERAL" },
  ];

  // Table header
  dRect(doc, M, y, CW, 7, C.dark);
  setFont(doc, 6, "bold", C.white);
  doc.text("DWG NO.", M + 2, y + 4.5);
  doc.text("DRAWING TITLE", M + 24, y + 4.5);
  doc.text("DISCIPLINE", M + 125, y + 4.5);
  doc.text("SHEET", M + 158, y + 4.5);
  y += 7;

  const discColor: Record<string, RGB> = {
    ARCH: C.primary, STRUCT: C.accent, ELEC: C.elec, PLUMB: C.plumb,
    MEP: C.green, GENERAL: C.gray,
  };
  drawings.forEach((d, i) => {
    const rh = 6.5;
    dRect(doc, M, y, CW, rh, i % 2 === 0 ? C.light : C.white);
    const dc = discColor[d.disc] ?? C.gray;
    setFont(doc, 6.5, "bold", dc);
    doc.text(d.no, M + 2, y + 4.2);
    setFont(doc, 6.5, "normal", C.dark);
    doc.text(d.title, M + 24, y + 4.2, { maxWidth: 100 });
    dRect(doc, M + 123, y + 1, 22, 4.5, lighten(dc, 0.85), dc, 0.25);
    setFont(doc, 5.5, "bold", dc);
    doc.text(d.disc, M + 134, y + 4, { align: "center" });
    setFont(doc, 6, "normal", C.gray);
    doc.text(d.sheet, M + 158, y + 4.2);
    y += rh;
  });

  y += 6;
  if (plotScan?.keyObservations?.length) {
    dRect(doc, M, y, CW, 32, C.bgBlue, C.primary, 0.3);
    setFont(doc, 7, "bold", C.primary);
    doc.text("AI PLOT IMAGE ANALYSIS", M + 3, y + 6);
    setFont(doc, 6, "normal", C.dark);
    const scan: string[] = [];
    if (plotScan.plotShape) scan.push(`Shape: ${plotScan.plotShape}  |  Road: ${plotScan.roadFacing ?? "—"}  |  Topography: ${plotScan.topography ?? "—"}`);
    if (plotScan.recommendedEntrance) scan.push(`Recommended Entrance: ${plotScan.recommendedEntrance}`);
    if (plotScan.vastuObservation) scan.push(`Vastu: ${plotScan.vastuObservation}`);
    plotScan.keyObservations?.slice(0, 3).forEach(o => scan.push(`• ${o}`));
    scan.forEach((line, li) => doc.text(line, M + 3, y + 12 + li * 4.8, { maxWidth: CW - 6 }));
    y += 36;
  }

  if (y < PH - TB - 45) {
    dRect(doc, M, y, CW, 35, lighten(C.amber, 0.9), C.amber, 0.3);
    setFont(doc, 7, "bold", C.amber);
    doc.text("SCOPE OF DRAWINGS", M + 3, y + 6);
    const scope = [
      "Architecture (A-): Site plan, floor plans (GF + FF), front/side elevations, Section A-A through building",
      "Structure (S-): Column & beam grid plan, foundation notes per IS 456:2000 & IS 1893:2016",
      "Electrical (E-): Point layout, DB schedule, circuit design, solar PV zone, load estimation (IS 732)",
      "Plumbing (P-): Water supply routing, drainage, UG sump, OHT, fixture schedule (IS 1172, IS 2470)",
      "MEP (M-): AC/HVAC indoor units, exhaust, passive ventilation strategy (ECBC 2017)",
      "BOQ (G-): Summary with 2024–25 Indian market rates for all work packages",
      "DISCLAIMER: AI-generated reference drawings. Must be verified and stamped by a licensed engineer before submission.",
    ];
    setFont(doc, 6, "normal", C.dark);
    scope.forEach((l, i) => doc.text(l, M + 3, y + 12 + i * 3.8, { maxWidth: CW - 6 }));
  }

  titleBlock(doc, PW, PH, "Cover Sheet & Drawing Index", "A-001", "01/12", template, dateStr);

  // ═══ PAGE 2: SITE PLAN ══════════════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "SITE PLAN — PLOT LAYOUT & SURROUNDINGS  |  DWG A-002  |  IS 962:1989");
  pageBorder(doc, PW, PH, TB);

  const siteTopY = 15;
  const siteH = PH - TB - siteTopY - 40;
  const siteW = CW * 0.66;
  const siteX = M + (CW - siteW) / 2;

  const sScale = Math.min(
    (siteW - 16) / template.plotWidth,
    (siteH - 16) / template.plotLength
  ) * 0.88;
  const plotW = template.plotWidth  * sScale;
  const plotH = template.plotLength * sScale;
  const plotX = siteX + (siteW - plotW) / 2;
  const plotY = siteTopY + 6 + (siteH - plotH) / 2;

  // Context zone (greyed surrounds)
  dRect(doc, M, siteTopY + 3, CW, siteH + 5, [245, 246, 248], C.gray, 0.15);

  const roadFacing = plotScan?.roadFacing ?? "South";
  const isEastRoad  = roadFacing.toLowerCase().includes("east")  || roadFacing.toLowerCase().includes("corner");
  const isSouthRoad = roadFacing.toLowerCase().includes("south") || (!roadFacing.toLowerCase().includes("north") && !roadFacing.toLowerCase().includes("east") && !roadFacing.toLowerCase().includes("west"));
  const isNorthRoad = roadFacing.toLowerCase().includes("north");
  const isWestRoad  = roadFacing.toLowerCase().includes("west");

  // Road surfaces
  if (isSouthRoad) {
    dRect(doc, plotX - 3, plotY + plotH + 0.5, plotW + 6, 11, C.road);
    // Road markings
    setDraw(doc, C.white, 0.4);
    doc.setLineDashPattern([4, 3], 0);
    doc.line(plotX + plotW / 2 - 8, plotY + plotH + 5, plotX + plotW / 2 + 8, plotY + plotH + 5);
    doc.setLineDashPattern([], 0);
    setFont(doc, 5, "bold", C.dark);
    doc.text("PUBLIC ROAD / STREET", plotX + plotW / 2, plotY + plotH + 8, { align: "center" });
  }
  if (isEastRoad) {
    dRect(doc, plotX + plotW + 0.5, plotY - 3, 11, plotH + 6, C.road);
    setFont(doc, 5, "bold", C.dark);
    doc.text("ROAD", plotX + plotW + 5.5, plotY + plotH / 2, { align: "center" });
  }
  if (isNorthRoad) {
    dRect(doc, plotX - 3, plotY - 12, plotW + 6, 11, C.road);
    setFont(doc, 5, "bold", C.dark);
    doc.text("PUBLIC ROAD", plotX + plotW / 2, plotY - 6, { align: "center" });
  }
  if (isWestRoad) {
    dRect(doc, plotX - 13, plotY - 3, 11, plotH + 6, C.road);
    setFont(doc, 5, "bold", C.dark);
    doc.text("ROAD", plotX - 8, plotY + plotH / 2, { align: "center" });
  }

  // Adjacent labels
  const surr = plotScan?.surroundings;
  setFont(doc, 5.5, "italic", C.gray);
  doc.text(`N: ${surr?.north ?? "Adjacent plot"}`, plotX + plotW / 2, plotY - 5, { align: "center" });
  doc.text(`S: ${surr?.south ?? "Road"}`,          plotX + plotW / 2, plotY + plotH + 18, { align: "center" });
  doc.text(`E: ${surr?.east ?? "Adjacent plot"}`,  plotX + plotW + 18, plotY + plotH / 2, { align: "center" });
  doc.text(`W: ${surr?.west ?? "Adjacent plot"}`,  plotX - 3, plotY + plotH / 2, { align: "right" });

  // Plot boundary (double line — compound wall and plot edge)
  dRect(doc, plotX - 1, plotY - 1, plotW + 2, plotH + 2, undefined, C.dark, 0.25);
  dRect(doc, plotX, plotY, plotW, plotH, [248, 250, 252], C.wallLine, LW.outline);

  // Compound wall hatching (thin strips at boundary)
  hatchBrick(doc, plotX, plotY, plotW, 1.8, 1.8);
  hatchBrick(doc, plotX, plotY + plotH - 1.8, plotW, 1.8, 1.8);
  hatchBrick(doc, plotX, plotY, 1.8, plotH, 1.8);
  hatchBrick(doc, plotX + plotW - 1.8, plotY, 1.8, plotH, 1.8);

  // Setback lines (dashed red, NBC 2016)
  const sb = { front: 3 * sScale, side: 1.5 * sScale, rear: 1.5 * sScale };
  setDraw(doc, C.section, LW.thin);
  doc.setLineDashPattern([2.5, 1.5], 0);
  doc.rect(plotX + sb.side, plotY + sb.front, plotW - sb.side * 2, plotH - sb.front - sb.rear, "S");
  doc.setLineDashPattern([], 0);
  setFont(doc, 4.5, "italic", C.section);
  doc.text("SETBACK LINE (NBC 2016)", plotX + sb.side + 2, plotY + sb.front + 2);

  // Building footprint
  const bpX = plotX + sb.side + sScale, bpY = plotY + sb.front + sScale;
  const bpW = plotW - (sb.side + sScale) * 2, bpH = plotH - sb.front - sb.rear - sScale * 2;
  dRect(doc, bpX, bpY, bpW, bpH, lighten(C.primary, 0.88), C.primary, 0.4);
  setFont(doc, 5.5, "bold", C.primary);
  doc.text("PROPOSED BUILDING", bpX + bpW / 2, bpY + bpH / 2 - 2, { align: "center" });
  doc.text("FOOTPRINT", bpX + bpW / 2, bpY + bpH / 2 + 2.5, { align: "center" });

  // Entrance marker
  const entX = isSouthRoad ? bpX + bpW / 2 : bpX;
  const entY = isSouthRoad ? bpY + bpH : bpY + bpH / 2;
  dRect(doc, entX - 3, entY - 1, 6, 2, C.green, C.dark, 0.3);
  setFont(doc, 4.5, "bold", C.green);
  doc.text("GATE", entX, entY + 3.5, { align: "center" });

  // UG sump marker (NE corner per Vastu)
  setFont(doc, 4, "bold", C.plumb);
  doc.text("◯ UG Sump", bpX + bpW - 14, bpY + 5);

  // OHT marker (NW per Vastu)
  doc.text("⬛ OHT", bpX + 1, bpY + 5);

  // Trees
  if (plotScan?.vegetation?.toLowerCase().includes("tree")) {
    setFont(doc, 8, "normal", C.green);
    doc.text("T", plotX + plotW - 8, plotY + 8);
    setFont(doc, 4, "italic", C.green);
    doc.text("Exist. tree", plotX + plotW - 12, plotY + 13);
  }

  // Dimensions
  dimLine(doc, plotX, plotY + plotH, plotX + plotW, plotY + plotH,
          `${template.plotWidth} ft  (${(template.plotWidth * 0.3048).toFixed(2)} m)`, 7);
  dimLine(doc, plotX + plotW, plotY, plotX + plotW, plotY + plotH,
          `${template.plotLength} ft  (${(template.plotLength * 0.3048).toFixed(2)} m)`, 7, false);

  // Grid north
  compassRose(doc, plotX + plotW + 26, plotY + 20, 8);
  scaleBar(doc, plotX, plotY + plotH + 24, sScale, 5, 4);

  // Site data table
  const lgX = M, lgY = siteTopY + siteH + 16;
  setFont(doc, 6.5, "bold", C.dark);
  doc.text("LEGEND:", lgX, lgY + 4);
  // Setback legend
  setDraw(doc, C.section, LW.thin);
  doc.setLineDashPattern([2.5, 1.5], 0);
  doc.line(lgX + 18, lgY + 2, lgX + 30, lgY + 2);
  doc.setLineDashPattern([], 0);
  setFont(doc, 5.5, "normal", C.dark);
  doc.text("Setback Line (NBC 2016)", lgX + 32, lgY + 3.5);
  dRect(doc, lgX + 18, lgY + 7, 12, 5, lighten(C.primary, 0.88), C.primary, 0.4);
  doc.text("Building Footprint", lgX + 32, lgY + 10.5);

  // Site data right column
  const tdX = M + CW * 0.42;
  const siteItems: [string, string][] = [
    ["Plot Area",         `${area.toLocaleString()} sq ft  (${(area * 0.0929).toFixed(1)} m²)`],
    ["Road Facing",       plotScan?.roadFacing ?? "As per site survey"],
    ["Plot Shape",        plotScan?.plotShape ?? "Rectangular"],
    ["Topography",        plotScan?.topography ?? "Flat"],
    ["Front Setback",     "3.0 m minimum (NBC 2016)"],
    ["Side Setback",      "1.5 m each side (minimum)"],
    ["Rear Setback",      "1.5 m minimum"],
    ["Max Coverage",      analysisData?.codeCompliance?.coverageAllowed ?? "50–60% (verify DTCP/ULB)"],
    ["Max FAR/FSI",       analysisData?.codeCompliance?.farFsi ?? "1.5–2.0 (verify locally)"],
    ["Compound Wall",     "230mm brick, 1.8m ht, plastered both sides"],
  ];
  setFont(doc, 6.5, "bold", C.dark);
  doc.text("SITE DATA:", tdX, lgY);
  dLine(doc, tdX, lgY + 1, PW - M, lgY + 1, C.primary, 0.4);
  siteItems.forEach(([k, v], i) => {
    const iy = lgY + 5 + i * 4.8;
    dRect(doc, tdX, iy - 3.2, CW * 0.57, 4.5, i % 2 === 0 ? C.light : C.white);
    setFont(doc, 5.5, "bold", C.gray);
    doc.text(k + ":", tdX + 1, iy);
    setFont(doc, 5.5, "normal", C.dark);
    doc.text(v, tdX + 38, iy, { maxWidth: CW * 0.55 - 40 });
  });

  titleBlock(doc, PW, PH, "Site Plan — Plot Layout & Surroundings", "A-002", "02/12", template, dateStr);

  // ═══ PAGE 3: GROUND FLOOR PLAN ═══════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "GROUND FLOOR PLAN — ARCHITECTURAL  |  DWG A-003  |  Scale 1:NTS");
  pageBorder(doc, PW, PH, TB);

  // Layout zone for floor plan
  const FP_TOP = 13;
  const FP_MAXW = CW - 30;  // leave room for column grid labels + right dims
  const FP_MAXH = PH - TB - FP_TOP - 52; // leave room for legend + room schedule
  const fpScaleX = FP_MAXW / template.plotWidth;
  const fpScaleY = FP_MAXH / template.plotLength;
  const fpScale  = Math.min(fpScaleX, fpScaleY) * 0.88;
  const fpW = template.plotWidth  * fpScale;
  const fpH = template.plotLength * fpScale;
  const fpLeft = M + 10 + (FP_MAXW - fpW) / 2;  // 10mm left for grid labels
  const fpTop  = FP_TOP + 8;  // 8mm top for grid labels

  // ─── Column grid reference lines ───────────────────────────────────────
  const cColCount = Math.ceil(template.plotWidth  / colSpacingX) + 1;
  const cRowCount = Math.ceil(template.plotLength / colSpacingY) + 1;
  const gridLetters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const gridNums    = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

  setDraw(doc, C.gridColor, LW.grid);
  doc.setLineDashPattern([4, 3], 0);
  for (let gx = 0; gx < cColCount; gx++) {
    const lx = fpLeft + gx * (fpW / (cColCount - 1 || 1));
    doc.line(lx, fpTop - 6, lx, fpTop + fpH + 6);
    drawGridBubble(doc, lx, fpTop - 10, gridLetters[gx] ?? String(gx + 1), 4);
    drawGridBubble(doc, lx, fpTop + fpH + 10, gridLetters[gx] ?? String(gx + 1), 4);
  }
  for (let gy = 0; gy < cRowCount; gy++) {
    const ly = fpTop + gy * (fpH / (cRowCount - 1 || 1));
    doc.line(fpLeft - 6, ly, fpLeft + fpW + 6, ly);
    drawGridBubble(doc, fpLeft - 10, ly, gridNums[gy] ?? String(gy + 1), 4);
    drawGridBubble(doc, fpLeft + fpW + 10, ly, gridNums[gy] ?? String(gy + 1), 4);
  }
  doc.setLineDashPattern([], 0);

  // ─── Plot boundary (compound wall exterior — 230mm full brick, IS 1905) ────
  // Wall thickness in PDF units: 230mm ≈ 0.75ft
  const wallThkPx = Math.max(1.2, fpScale * 0.75);
  // Interior partition wall half-thickness: 115mm ≈ 0.375ft
  const intWallHalf = Math.max(0.6, fpScale * 0.1875);
  // Outer wall face (poché filled)
  dRect(doc, fpLeft - wallThkPx, fpTop - wallThkPx,
        fpW + wallThkPx * 2, fpH + wallThkPx * 2,
        C.wallPoché, C.wallLine, LW.outline);
  // Inner space (rooms will paint over this)
  dRect(doc, fpLeft, fpTop, fpW, fpH, C.roomFill);
  // Brick hatch on wall strip (IS 962 — brick pattern for cut walls)
  hatchBrick(doc, fpLeft - wallThkPx, fpTop - wallThkPx, fpW + wallThkPx * 2, wallThkPx);
  hatchBrick(doc, fpLeft - wallThkPx, fpTop + fpH, fpW + wallThkPx * 2, wallThkPx);
  hatchBrick(doc, fpLeft - wallThkPx, fpTop, wallThkPx, fpH);
  hatchBrick(doc, fpLeft + fpW, fpTop, wallThkPx, fpH);

  // ─── Interior partition walls (4.5″ / 115mm, shown as poché band) ────────
  // Draw partition walls at each room boundary before filling rooms
  template.rooms.forEach(room => {
    const rx = fpLeft + room.x * fpScale;
    const ry = fpTop  + room.y * fpScale;
    const rw = room.width  * fpScale;
    const rh = room.length * fpScale;
    if (rw < 1 || rh < 1) return;
    // Right wall band
    dRect(doc, rx + rw - intWallHalf, ry, intWallHalf * 2, rh, C.wallPoché);
    hatchBrick(doc, rx + rw - intWallHalf, ry, intWallHalf * 2, rh, 1.6);
    // Bottom wall band
    dRect(doc, rx, ry + rh - intWallHalf, rw, intWallHalf * 2, C.wallPoché);
    hatchBrick(doc, rx, ry + rh - intWallHalf, rw, intWallHalf * 2, 1.6);
  });

  // ─── Room fills and wall boundaries ────────────────────────────────────
  const doorWalls: ("top" | "bottom" | "left" | "right")[] =
    ["bottom", "right", "left", "top", "bottom", "right", "left", "top", "bottom", "right", "left", "top"];

  template.rooms.forEach((room, idx) => {
    const rx = fpLeft + room.x * fpScale;
    const ry = fpTop  + room.y * fpScale;
    const rw = room.width  * fpScale;
    const rh = room.length * fpScale;
    if (rw < 1 || rh < 1) return;

    // Room fill — inset by half-wall-thickness to reveal wall bands
    const fill = isWetRoom(room.name) ? C.wetFill : C.roomFill;
    dRect(doc, rx + intWallHalf, ry + intWallHalf,
          rw - intWallHalf * 2, rh - intWallHalf * 2, fill);

    // Wall boundary lines (IS 962 — 0.50mm for cut walls in plan)
    dRect(doc, rx, ry, rw, rh, undefined, C.wallLine, LW.wall);

    // ─── Furniture symbols ────────────────────────────────────
    const pad = intWallHalf + 1.0;
    const iw = rw - pad * 2, ih = rh - pad * 2;

    if (isBedroom(room.name) && iw > 12 && ih > 12) {
      const bw = Math.min(iw * 0.75, 16), bh = Math.min(ih * 0.65, 14);
      drawBed(doc, rx + rw / 2, ry + rh / 2, bw, bh);
    }

    if (isLiving(room.name) && iw > 14 && ih > 10) {
      const sw = Math.min(iw * 0.75, 20), sh = Math.min(ih * 0.35, 7);
      drawSofa(doc, rx + pad + 1, ry + rh - pad - sh - 1, sw, sh);
      if (ih > 16) {
        const ctw = Math.min(iw * 0.4, 12), cth = Math.min(ih * 0.2, 5);
        dRect(doc, rx + rw / 2 - ctw / 2, ry + rh * 0.55, ctw, cth,
              [245, 240, 230], C.furniture, LW.hatch);
      }
    }

    if (isDining(room.name) && iw > 12 && ih > 10) {
      drawDiningSet(doc, rx + rw / 2, ry + rh / 2,
                    Math.min(iw * 0.6, 14), Math.min(ih * 0.5, 9));
    }

    if (isKitchen(room.name) && iw > 6 && ih > 6) {
      const cw = Math.min(iw, rw - pad * 2), ch = Math.min(3.5, ih * 0.28);
      drawKitchenCounter(doc, rx + pad, ry + rh - pad - ch, cw, ch);
    }

    if (isBath(room.name)) {
      if (iw > 6 && ih > 8) {
        drawWC(doc, rx + rw * 0.35, ry + rh * 0.25,
               Math.min(iw * 0.5, 6), Math.min(ih * 0.4, 7));
        if (ih > 12 || iw > 8) {
          drawBasin(doc, rx + rw * 0.72, ry + rh * 0.3,
                    Math.min(iw * 0.4, 5.5), Math.min(ih * 0.3, 5));
        }
        if (ih > 16 || iw > 14) {
          drawShower(doc, rx + pad, ry + rh * 0.5, iw * 0.85, ih * 0.45);
        }
      }
    }

    if (isStair(room.name) && iw > 4 && ih > 4) {
      drawStairsPlan(doc, rx + pad, ry + pad, iw, ih, 8, true);
    }

    // ─── Room label ──────────────────────────────────────────
    const nameFs = Math.max(4.5, Math.min(6.5, iw / (room.name.length * 0.58), ih / 2.5));
    setFont(doc, nameFs, "bold", C.dark);
    let label = room.name;
    if (iw < 14 || ih < 8) label = room.name.split(/[\s(/]/)[0];
    const labelY = ry + intWallHalf + 5.5;
    doc.text(label, rx + rw / 2, labelY, { align: "center", maxWidth: iw - 1 });

    if (iw > 10 && ih > 8) {
      setFont(doc, 3.8, "normal", C.gray);
      const aream = (room.width * 0.3048) * (room.length * 0.3048);
      doc.text(`${room.width}′×${room.length}′  (${aream.toFixed(1)} m²)`,
               rx + rw / 2, labelY + 4.2, { align: "center", maxWidth: iw - 1 });
    }

    // ─── Room reference circle (IS 962 — bottom right of room) ───────────
    if (iw > 8 && ih > 8) {
      const refR = 2.2;
      const refX = rx + rw - intWallHalf - refR - 1;
      const refY = ry + rh - intWallHalf - refR - 1;
      setFill(doc, C.primary);
      setDraw(doc, C.primary, LW.thin);
      doc.circle(refX, refY, refR, "FD");
      setFont(doc, 3.2, "bold", C.white);
      doc.text(String(idx + 1), refX, refY + 1, { align: "center" });
    }

    // ─── Door symbol + reference tag ─────────────────────────
    if (!isStair(room.name)) {
      drawDoorPlan(doc, rx, ry, rw, rh, doorWalls[idx % doorWalls.length], 0.35, fpScale);
      // Door tag (D1, D2…) near door position
      const dTagR = 1.8;
      let dtX = rx + rw / 2, dtY = ry + rh;
      if (doorWalls[idx % doorWalls.length] === "bottom") dtY = ry + rh + 2;
      else if (doorWalls[idx % doorWalls.length] === "top")    dtY = ry - 2;
      else if (doorWalls[idx % doorWalls.length] === "right")  { dtX = rx + rw + 2; dtY = ry + rh / 2; }
      else                                                       { dtX = rx - 2;     dtY = ry + rh / 2; }
      setFill(doc, [255, 248, 228]);
      setDraw(doc, C.amber, LW.hatch);
      doc.circle(dtX, dtY, dTagR, "FD");
      setFont(doc, 2.8, "bold", C.amber);
      doc.text(`D${idx + 1}`, dtX, dtY + 0.9, { align: "center" });
    }

    // ─── Window symbols + reference tags on exterior walls ────────────────
    const onTop    = ry <= fpTop + 1;
    const onBottom = ry + rh >= fpTop + fpH - 1;
    const onLeft   = rx <= fpLeft + 1;
    const onRight  = rx + rw >= fpLeft + fpW - 1;

    if (onTop && rw > 10 && !isBath(room.name)) {
      const wx = rx + rw * 0.2, wLen = rw * 0.6;
      drawWindowPlan(doc, wx, fpTop - wallThkPx, wLen, true, wallThkPx);
      // Window reference tag (W1, W2…)
      setFill(doc, C.window); setDraw(doc, [60, 110, 180], LW.hatch);
      doc.circle(wx + wLen / 2, fpTop - wallThkPx - 3, 2, "FD");
      setFont(doc, 2.6, "bold", C.white);
      doc.text(`W${idx + 1}`, wx + wLen / 2, fpTop - wallThkPx - 2.2, { align: "center" });
    }
    if (onBottom && rw > 10 && !isBath(room.name)) {
      const wx = rx + rw * 0.2, wLen = rw * 0.6;
      drawWindowPlan(doc, wx, fpTop + fpH, wLen, true, wallThkPx);
      setFill(doc, C.window); setDraw(doc, [60, 110, 180], LW.hatch);
      doc.circle(wx + wLen / 2, fpTop + fpH + wallThkPx + 3, 2, "FD");
      setFont(doc, 2.6, "bold", C.white);
      doc.text(`W${idx + 1}`, wx + wLen / 2, fpTop + fpH + wallThkPx + 3.8, { align: "center" });
    }
    if (onLeft && rh > 10) {
      const wy = ry + rh * 0.2, wLen = rh * 0.6;
      drawWindowPlan(doc, fpLeft - wallThkPx, wy, wLen, false, wallThkPx);
      setFill(doc, C.window); setDraw(doc, [60, 110, 180], LW.hatch);
      doc.circle(fpLeft - wallThkPx - 3, wy + wLen / 2, 2, "FD");
      setFont(doc, 2.6, "bold", C.white);
      doc.text(`W${idx + 1}`, fpLeft - wallThkPx - 3, wy + wLen / 2 + 0.8, { align: "center" });
    }
    if (onRight && rh > 10) {
      const wy = ry + rh * 0.2, wLen = rh * 0.6;
      drawWindowPlan(doc, fpLeft + fpW, wy, wLen, false, wallThkPx);
      setFill(doc, C.window); setDraw(doc, [60, 110, 180], LW.hatch);
      doc.circle(fpLeft + fpW + wallThkPx + 3, wy + wLen / 2, 2, "FD");
      setFont(doc, 2.6, "bold", C.white);
      doc.text(`W${idx + 1}`, fpLeft + fpW + wallThkPx + 3, wy + wLen / 2 + 0.8, { align: "center" });
    }
  });

  // ─── Columns at grid intersections ──────────────────────────────────
  const colSz = 2.8;
  for (let gx = 0; gx < cColCount; gx++) {
    for (let gy = 0; gy < cRowCount; gy++) {
      const lx = fpLeft + gx * (fpW / (cColCount - 1 || 1));
      const ly = fpTop  + gy * (fpH / (cRowCount - 1 || 1));
      drawColumnPlan(doc, lx, ly, colSz);
    }
  }

  // ─── Bold outer boundary (building outline) ──────────────────────────
  dRect(doc, fpLeft, fpTop, fpW, fpH, undefined, C.wallLine, LW.outline);

  // ─── Section cut A-A ────────────────────────────────────────────────
  const cutY = fpTop + fpH * 0.42;
  setDraw(doc, C.section, LW.thin);
  doc.setLineDashPattern([4, 2], 0);
  doc.line(fpLeft - 12, cutY, fpLeft + fpW + 12, cutY);
  doc.setLineDashPattern([], 0);
  drawSectionBubble(doc, fpLeft - 16, cutY, "A", 4.5);
  drawSectionBubble(doc, fpLeft + fpW + 16, cutY, "A", 4.5);

  // ─── Chain dimensions ────────────────────────────────────────────────
  // Horizontal: room boundaries
  const hxPoints: number[] = [fpLeft];
  template.rooms
    .slice()
    .sort((a, b) => a.x - b.x)
    .forEach(r => {
      const ex = fpLeft + (r.x + r.width) * fpScale;
      if (ex > hxPoints[hxPoints.length - 1] + 2) hxPoints.push(ex);
    });
  if (hxPoints[hxPoints.length - 1] < fpLeft + fpW - 2) hxPoints.push(fpLeft + fpW);
  if (hxPoints.length > 2) chainDimH(doc, hxPoints, fpTop + fpH, 7, fpScale);

  // Overall horizontal
  dimLine(doc, fpLeft, fpTop + fpH, fpLeft + fpW, fpTop + fpH,
          `${template.plotWidth}′-0″ (${(template.plotWidth * 0.3048).toFixed(2)}m)  OVERALL WIDTH`, 15);

  // Vertical: room boundaries
  const vyPoints: number[] = [fpTop];
  template.rooms
    .slice()
    .sort((a, b) => a.y - b.y)
    .forEach(r => {
      const ey = fpTop + (r.y + r.length) * fpScale;
      if (ey > vyPoints[vyPoints.length - 1] + 2) vyPoints.push(ey);
    });
  if (vyPoints[vyPoints.length - 1] < fpTop + fpH - 2) vyPoints.push(fpTop + fpH);
  if (vyPoints.length > 2) chainDimV(doc, vyPoints, fpLeft + fpW, 9, fpScale);

  // Overall vertical
  dimLine(doc, fpLeft + fpW, fpTop, fpLeft + fpW, fpTop + fpH,
          `${template.plotLength}′-0″ (${(template.plotLength * 0.3048).toFixed(2)}m)  OVERALL LENGTH`, 20, false);

  // ─── North arrow + scale ─────────────────────────────────────────────
  compassRose(doc, fpLeft + fpW + 32, fpTop + 18, 8);
  scaleBar(doc, fpLeft, fpTop + fpH + 28, fpScale, 5, 4);
  setFont(doc, 5, "italic", C.gray);
  doc.text(`Scale: 1mm = ${(1 / fpScale).toFixed(2)} ft  |  All dims in ft unless noted  |  North: ↑`,
           fpLeft, fpTop + fpH + 22);

  // ─── Symbol legend ───────────────────────────────────────────────────
  const legY2 = fpTop + fpH + 38;
  setFont(doc, 6, "bold", C.dark);
  doc.text("DRAWING SYMBOLS:", fpLeft, legY2);
  drawDoorPlan(doc, fpLeft + 28, legY2 - 5, 8, 7, "bottom", 0.4, fpScale);
  setFont(doc, 5, "normal", C.dark);
  doc.text("Door (with swing arc)", fpLeft + 40, legY2);
  drawWindowPlan(doc, fpLeft + 72, legY2 - 0.5, 8, true, 1.2);
  doc.text("Window", fpLeft + 84, legY2);
  drawColumnPlan(doc, fpLeft + 100, legY2 - 2, colSz);
  doc.text("RCC Column", fpLeft + 106, legY2);
  setDraw(doc, C.section, LW.thin);
  doc.setLineDashPattern([3, 2], 0);
  doc.line(fpLeft + 126, legY2 - 1, fpLeft + 136, legY2 - 1);
  doc.setLineDashPattern([], 0);
  doc.text("Section cut A-A", fpLeft + 138, legY2);
  doc.text("(Wet rooms in blue tint)", fpLeft + 28, legY2 + 4.5);

  // ─── Room Schedule (bottom) ──────────────────────────────────────────
  const RSY = legY2 + 8;
  if (RSY < PH - TB - 36) {
    dRect(doc, M, RSY, CW, 7, C.dark);
    setFont(doc, 6, "bold", C.white);
    const cols = [
      { h: "#",         x: M + 1 },
      { h: "ROOM",      x: M + 8 },
      { h: "W (ft)",    x: M + 58 },
      { h: "L (ft)",    x: M + 73 },
      { h: "AREA sqft", x: M + 88 },
      { h: "AREA m²",   x: M + 108 },
      { h: "HT (ft)",   x: M + 128 },
      { h: "TYPE",      x: M + 143 },
    ];
    cols.forEach(c => doc.text(c.h, c.x, RSY + 4.8));
    let rtotal = 0, rtotalM = 0;
    template.rooms.forEach((r, i) => {
      const rY2 = RSY + 7 + i * 5;
      if (rY2 > PH - TB - 4) return;
      const a2 = Math.round(r.width * r.length * 10) / 10;
      const am = Math.round(a2 * 0.0929 * 100) / 100;
      rtotal += a2; rtotalM += am;
      dRect(doc, M, rY2, CW, 5, i % 2 === 0 ? C.light : C.white);
      dRect(doc, M, rY2, 2, 5, isWetRoom(r.name) ? C.wetFill : lighten(hexToRgb(r.color ?? "#94a3b8"), 0.5));
      setFont(doc, 6, "normal", C.dark);
      doc.text(String(i + 1),     cols[0].x + 2, rY2 + 3.5, { align: "center" });
      doc.text(r.name,            cols[1].x,     rY2 + 3.5, { maxWidth: 48 });
      doc.text(String(r.width),   cols[2].x,     rY2 + 3.5);
      doc.text(String(r.length),  cols[3].x,     rY2 + 3.5);
      setFont(doc, 6, "bold", C.dark);
      doc.text(String(a2),        cols[4].x,     rY2 + 3.5);
      setFont(doc, 6, "normal", C.dark);
      doc.text(String(am),        cols[5].x,     rY2 + 3.5);
      doc.text(String(r.height ?? 10), cols[6].x, rY2 + 3.5);
      doc.text(isWetRoom(r.name) ? "Wet" : "Habitable", cols[7].x, rY2 + 3.5);
    });
  }

  titleBlock(doc, PW, PH, "Ground Floor Plan — Architectural", "A-003", "03/12", template, dateStr);

  // ═══ PAGE 4: FIRST FLOOR PLAN ═════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "FIRST FLOOR PLAN — ARCHITECTURAL  |  DWG A-004  |  Scale 1:NTS");
  pageBorder(doc, PW, PH, TB);

  const ff_TOP = 13, ff_MAXW = CW - 30, ff_MAXH = PH - TB - ff_TOP - 55;
  const ffScaleX = ff_MAXW / template.plotWidth, ffScaleY = ff_MAXH / template.plotLength;
  const ffScale = Math.min(ffScaleX, ffScaleY) * 0.88;
  const ffW = template.plotWidth * ffScale, ffH = template.plotLength * ffScale;
  const ffLeft = M + 10 + (ff_MAXW - ffW) / 2, ffTop = ff_TOP + 8;

  // Grid bubbles
  setDraw(doc, C.gridColor, LW.grid);
  doc.setLineDashPattern([4, 3], 0);
  for (let gx = 0; gx < cColCount; gx++) {
    const lx = ffLeft + gx * (ffW / (cColCount - 1 || 1));
    doc.line(lx, ffTop - 6, lx, ffTop + ffH + 6);
    drawGridBubble(doc, lx, ffTop - 10, gridLetters[gx] ?? String(gx + 1), 4);
    drawGridBubble(doc, lx, ffTop + ffH + 10, gridLetters[gx] ?? String(gx + 1), 4);
  }
  for (let gy = 0; gy < cRowCount; gy++) {
    const ly = ffTop + gy * (ffH / (cRowCount - 1 || 1));
    doc.line(ffLeft - 6, ly, ffLeft + ffW + 6, ly);
    drawGridBubble(doc, ffLeft - 10, ly, gridNums[gy] ?? String(gy + 1), 4);
    drawGridBubble(doc, ffLeft + ffW + 10, ly, gridNums[gy] ?? String(gy + 1), 4);
  }
  doc.setLineDashPattern([], 0);

  // Plot boundary — outer 230mm compound wall
  const ffWallThk = Math.max(1.2, ffScale * 0.75);
  const ffIntHalf = Math.max(0.6, ffScale * 0.1875);
  dRect(doc, ffLeft - ffWallThk, ffTop - ffWallThk, ffW + ffWallThk * 2, ffH + ffWallThk * 2, C.wallPoché, C.wallLine, LW.outline);
  dRect(doc, ffLeft, ffTop, ffW, ffH, C.roomFill);
  hatchBrick(doc, ffLeft - ffWallThk, ffTop - ffWallThk, ffW + ffWallThk * 2, ffWallThk);
  hatchBrick(doc, ffLeft - ffWallThk, ffTop + ffH, ffW + ffWallThk * 2, ffWallThk);
  hatchBrick(doc, ffLeft - ffWallThk, ffTop, ffWallThk, ffH);
  hatchBrick(doc, ffLeft + ffW, ffTop, ffWallThk, ffH);

  // Interior partition walls (115mm) — draw bands before room fills
  template.rooms.forEach(room => {
    const rx = ffLeft + room.x * ffScale;
    const ry = ffTop  + room.y * ffScale;
    const rw = room.width  * ffScale;
    const rh = room.length * ffScale;
    if (rw < 1 || rh < 1) return;
    dRect(doc, rx + rw - ffIntHalf, ry, ffIntHalf * 2, rh, C.wallPoché);
    hatchBrick(doc, rx + rw - ffIntHalf, ry, ffIntHalf * 2, rh, 1.6);
    dRect(doc, rx, ry + rh - ffIntHalf, rw, ffIntHalf * 2, C.wallPoché);
    hatchBrick(doc, rx, ry + rh - ffIntHalf, rw, ffIntHalf * 2, 1.6);
  });

  // FF uses all rooms (same footprint with typical FF layout)
  template.rooms.forEach((room, idx) => {
    const rx = ffLeft + room.x * ffScale;
    const ry = ffTop  + room.y * ffScale;
    const rw = room.width  * ffScale;
    const rh = room.length * ffScale;
    if (rw < 1 || rh < 1) return;

    const fill = isWetRoom(room.name) ? C.wetFill : lighten(C.roomFill, 0.3);
    // Inset fill to expose wall bands
    dRect(doc, rx + ffIntHalf, ry + ffIntHalf, rw - ffIntHalf * 2, rh - ffIntHalf * 2, fill);
    dRect(doc, rx, ry, rw, rh, undefined, C.wallLine, LW.wall);

    // Basic furniture
    const pad2 = ffIntHalf + 1.0;
    const iw2 = rw - pad2 * 2, ih2 = rh - pad2 * 2;
    if (isBedroom(room.name) && iw2 > 12 && ih2 > 12) {
      drawBed(doc, rx + rw / 2, ry + rh / 2,
              Math.min(iw2 * 0.75, 16), Math.min(ih2 * 0.65, 14));
    }
    if (isBath(room.name) && iw2 > 6 && ih2 > 8) {
      drawWC(doc, rx + rw * 0.35, ry + rh * 0.25, Math.min(iw2 * 0.5, 6), Math.min(ih2 * 0.4, 7));
      drawBasin(doc, rx + rw * 0.72, ry + rh * 0.3, Math.min(iw2 * 0.4, 5.5), Math.min(ih2 * 0.3, 5));
    }
    if (isKitchen(room.name) && iw2 > 6 && ih2 > 6) {
      const cw2 = Math.min(iw2, rw - pad2 * 2), ch2 = Math.min(3.5, ih2 * 0.28);
      drawKitchenCounter(doc, rx + pad2, ry + rh - pad2 - ch2, cw2, ch2);
    }
    if (isStair(room.name) && iw2 > 4 && ih2 > 4) {
      drawStairsPlan(doc, rx + pad2, ry + pad2, iw2, ih2, 8, false);
    }

    // Labels
    const nameFs = Math.max(4.5, Math.min(6.5, iw2 / (room.name.length * 0.58), ih2 / 2.5));
    setFont(doc, nameFs, "bold", C.dark);
    let label = room.name;
    if (iw2 < 14 || ih2 < 8) label = room.name.split(/[\s(/]/)[0];
    const ffLabelY = ry + ffIntHalf + 5.5;
    doc.text(label, rx + rw / 2, ffLabelY, { align: "center", maxWidth: iw2 - 1 });
    if (iw2 > 10 && ih2 > 8) {
      setFont(doc, 3.8, "normal", C.gray);
      const aream2 = (room.width * 0.3048) * (room.length * 0.3048);
      doc.text(`${room.width}′×${room.length}′  (${aream2.toFixed(1)} m²)`,
               rx + rw / 2, ffLabelY + 4.2, { align: "center", maxWidth: iw2 - 1 });
    }

    // Room reference circle (IS 962)
    if (iw2 > 8 && ih2 > 8) {
      const refR2 = 2.2;
      const refX2 = rx + rw - ffIntHalf - refR2 - 1;
      const refY2 = ry + rh - ffIntHalf - refR2 - 1;
      setFill(doc, C.primary); setDraw(doc, C.primary, LW.thin);
      doc.circle(refX2, refY2, refR2, "FD");
      setFont(doc, 3.2, "bold", C.white);
      doc.text(String(idx + 1), refX2, refY2 + 1, { align: "center" });
    }

    if (!isStair(room.name)) {
      drawDoorPlan(doc, rx, ry, rw, rh, doorWalls[idx % doorWalls.length], 0.35, ffScale);
    }
  });

  // Staircase coming up
  const stX = ffLeft + ffW - 16, stY = ffTop + 2;
  drawStairsPlan(doc, stX, stY, 13, 20, 10, false);

  // Terrace area indicator
  dRect(doc, ffLeft + 2, ffTop + 2, ffW * 0.4, ffH * 0.3, undefined, C.primary, LW.thin);
  doc.setLineDashPattern([2, 2], 0);
  doc.setDrawColor(...C.primary); doc.setLineWidth(LW.thin);
  doc.rect(ffLeft + 2, ffTop + 2, ffW * 0.4, ffH * 0.3, "S");
  doc.setLineDashPattern([], 0);
  setFont(doc, 5, "bold", C.primary);
  doc.text("TERRACE", ffLeft + 2 + ffW * 0.2, ffTop + ffH * 0.15, { align: "center" });
  setFont(doc, 4, "normal", C.gray);
  doc.text("(Accessible from FF)", ffLeft + 2 + ffW * 0.2, ffTop + ffH * 0.15 + 4, { align: "center" });

  // Columns
  for (let gx = 0; gx < cColCount; gx++) {
    for (let gy = 0; gy < cRowCount; gy++) {
      drawColumnPlan(doc, ffLeft + gx * (ffW / (cColCount - 1 || 1)),
                     ffTop  + gy * (ffH / (cRowCount - 1 || 1)), colSz);
    }
  }

  dRect(doc, ffLeft, ffTop, ffW, ffH, undefined, C.wallLine, LW.outline);

  // ─── FF Chain dimensions (IS 962) — room-by-room + overall ─────────────
  const ffHxPts: number[] = [ffLeft];
  template.rooms.slice().sort((a, b) => a.x - b.x).forEach(r => {
    const ex = ffLeft + (r.x + r.width) * ffScale;
    if (ex > ffHxPts[ffHxPts.length - 1] + 2) ffHxPts.push(ex);
  });
  if (ffHxPts[ffHxPts.length - 1] < ffLeft + ffW - 2) ffHxPts.push(ffLeft + ffW);
  if (ffHxPts.length > 2) chainDimH(doc, ffHxPts, ffTop + ffH, 7, ffScale);

  const ffVyPts: number[] = [ffTop];
  template.rooms.slice().sort((a, b) => a.y - b.y).forEach(r => {
    const ey = ffTop + (r.y + r.length) * ffScale;
    if (ey > ffVyPts[ffVyPts.length - 1] + 2) ffVyPts.push(ey);
  });
  if (ffVyPts[ffVyPts.length - 1] < ffTop + ffH - 2) ffVyPts.push(ffTop + ffH);
  if (ffVyPts.length > 2) chainDimV(doc, ffVyPts, ffLeft + ffW, 9, ffScale);

  dimLine(doc, ffLeft, ffTop + ffH, ffLeft + ffW, ffTop + ffH,
          `${template.plotWidth}′-0″ (${(template.plotWidth * 0.3048).toFixed(2)}m)  OVERALL WIDTH`, 15);
  dimLine(doc, ffLeft + ffW, ffTop, ffLeft + ffW, ffTop + ffH,
          `${template.plotLength}′-0″ (${(template.plotLength * 0.3048).toFixed(2)}m)  OVERALL LENGTH`, 20, false);
  compassRose(doc, ffLeft + ffW + 32, ffTop + 18, 8);
  scaleBar(doc, ffLeft, ffTop + ffH + 20, ffScale, 5, 4);
  setFont(doc, 5, "italic", C.gray);
  doc.text(`Scale: 1mm = ${(1 / ffScale).toFixed(2)} ft  |  First Floor — Same structural grid as Ground Floor`, ffLeft, ffTop + ffH + 14);

  // Terrace/roof notes
  const tnY = ffTop + ffH + 36;
  dRect(doc, M, tnY, CW, 22, lighten(C.amber, 0.9), C.amber, 0.3);
  setFont(doc, 7, "bold", C.amber);
  doc.text("TERRACE / ROOF NOTES", M + 3, tnY + 6);
  setFont(doc, 6, "normal", C.dark);
  const tnotes = [
    "• Parapet: 230mm thick brick, 900mm height min (IS 875 Part 1) | Coping: 75mm stone/tile with 10mm drip groove",
    "• Waterproofing: 2-coat APP membrane (1.5mm + 3mm) + 50mm IPS screed (1:3 mortar) sloped @1:100 to drain",
    "• Solar PV zone: South-facing roof area (≥ 50sqft) | OHT: NW corner on isolated RCC slab | Min headroom to water tank: 300mm",
  ];
  tnotes.forEach((t, i) => doc.text(t, M + 3, tnY + 11 + i * 3.8, { maxWidth: CW - 6 }));

  titleBlock(doc, PW, PH, "First Floor Plan — Architectural", "A-004", "04/12", template, dateStr);

  // ═══ PAGE 5: FRONT ELEVATION ══════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "FRONT ELEVATION (SOUTH FACE)  |  DWG A-005  |  IS 962:1989");
  pageBorder(doc, PW, PH, TB);

  const evTop = 16, evH = 100, evLeft2 = M + 12;
  const evW2 = CW - 14;
  const evScale = evW2 / template.plotWidth;

  // Sky gradient simulation (light bands)
  dRect(doc, evLeft2, evTop, evW2, evH, [240, 248, 255]);
  for (let s = 0; s < 5; s++) {
    const alpha = 0.04 - s * 0.007;
    dRect(doc, evLeft2, evTop + s * evH / 5, evW2, evH / 5,
          [225 + s * 5, 240 + s * 2, 255] as RGB);
  }

  // Natural ground
  const glY = evTop + evH;
  dLine(doc, evLeft2 - 8, glY, evLeft2 + evW2 + 8, glY, C.dark, LW.outline);
  dRect(doc, evLeft2 - 8, glY, evW2 + 16, 5, [160, 130, 90]);
  hatch45(doc, evLeft2 - 8, glY, evW2 + 16, 5, 2, LW.hatch, [120, 90, 50]);
  // GL label
  setFont(doc, 5.5, "bold", C.section);
  doc.text("F.G.L.  ±0.000", evLeft2 - 3, glY + 1);
  drawLevelMark(doc, evLeft2 - 6, glY, "±0.000 m", false);

  // Building proportions
  const bldH_GF = evH * 0.44;
  const bldH_FF = evH * 0.38;
  const bldH_Rf = evH * 0.10;
  const bldW2 = Math.min(template.plotWidth * evScale * 0.80, evW2 - 16);
  const bldLeft2 = evLeft2 + (evW2 - bldW2) / 2;
  const bldBot = glY;

  // Plinth (450mm height)
  const plinthH = evH * 0.04;
  dRect(doc, bldLeft2 - 1.5, bldBot - plinthH, bldW2 + 3, plinthH, [205, 198, 188], C.wallLine, LW.visible);
  hatch45(doc, bldLeft2 - 1.5, bldBot - plinthH, bldW2 + 3, plinthH, 1.5, LW.hatch, [160, 150, 140]);
  // Plinth level mark
  drawLevelMark(doc, bldLeft2 - 8, bldBot - plinthH, "+0.450 m", false);
  setFont(doc, 4.5, "italic", C.gray);
  doc.text("Plinth: 450mm", bldLeft2 - 7, bldBot - plinthH - 2);

  // GF body
  const gfTop = bldBot - plinthH - bldH_GF;
  dRect(doc, bldLeft2, gfTop, bldW2, bldH_GF, [248, 246, 240], C.wallLine, LW.wall);
  // Wall texture — very fine horizontal lines for plaster
  setDraw(doc, [235, 233, 228], LW.hatch * 0.7);
  for (let wl = gfTop + 2; wl < bldBot - plinthH; wl += 3.5) {
    doc.line(bldLeft2 + 0.5, wl, bldLeft2 + bldW2 - 0.5, wl);
  }

  // FF body (setback 3mm each side)
  const ffTop2 = gfTop - bldH_FF;
  dRect(doc, bldLeft2 + 3, ffTop2, bldW2 - 6, bldH_FF, [242, 240, 234], C.wallLine, LW.wall);
  setDraw(doc, [229, 227, 222], LW.hatch * 0.7);
  for (let wl = ffTop2 + 2; wl < gfTop; wl += 3.5) {
    doc.line(bldLeft2 + 3.5, wl, bldLeft2 + bldW2 - 3.5, wl);
  }

  // Floor level line at GF/FF junction
  dLine(doc, bldLeft2 - 4, gfTop, bldLeft2 + bldW2 + 4, gfTop, C.dimColor, LW.hatch);
  drawLevelMark(doc, bldLeft2 - 6, gfTop, "+3.450 m", false);
  setFont(doc, 4.5, "italic", C.gray);
  doc.text("F.F.L. GF ceiling / FF floor", bldLeft2 - 5, gfTop - 1.5);

  // Roof parapet
  const rfTop = ffTop2 - bldH_Rf;
  dRect(doc, bldLeft2 + 2, rfTop, bldW2 - 4, bldH_Rf, [232, 230, 222], C.wallLine, LW.wall);
  drawLevelMark(doc, bldLeft2 - 6, ffTop2, "+6.750 m", false);
  setFont(doc, 4.5, "italic", C.gray);
  doc.text("F.F.L. FF ceiling / Roof", bldLeft2 - 5, ffTop2 - 1.5);
  drawLevelMark(doc, bldLeft2 - 6, rfTop, "+7.250 m", false);
  setFont(doc, 4.5, "italic", C.gray);
  doc.text("Top of Parapet", bldLeft2 - 5, rfTop - 1.5);

  // GF Windows — proper reveals
  const winW2 = bldW2 * 0.10, winH2 = bldH_GF * 0.42;
  const winTop2 = gfTop + bldH_GF * 0.25;
  const sillH = winTop2 + winH2;
  [0.18, 0.38, 0.62, 0.82].forEach(px => {
    const wx = bldLeft2 + bldW2 * px - winW2 / 2;
    // Reveal (shadow)
    dRect(doc, wx - 0.8, winTop2 - 0.8, winW2 + 1.6, winH2 + 1.6, [210, 208, 202]);
    // Glass
    dRect(doc, wx, winTop2, winW2, winH2, [190, 220, 255], C.wallLine, LW.visible);
    // Glazing bars
    setDraw(doc, [160, 195, 235], LW.hatch);
    doc.line(wx + winW2 / 2, winTop2, wx + winW2 / 2, winTop2 + winH2);
    doc.line(wx, winTop2 + winH2 / 2, wx + winW2, winTop2 + winH2 / 2);
    // Sill projection
    dRect(doc, wx - 1, sillH, winW2 + 2, 1.2, [210, 205, 195], C.wallLine, LW.hatch);
    // Lintel line
    setDraw(doc, C.dimColor, LW.hatch);
    doc.line(wx, winTop2, wx + winW2, winTop2);
  });

  // Sill/lintel annotations
  setFont(doc, 4.5, "italic", C.gray);
  doc.text("Sill: 2′-6″ (762mm)", bldLeft2 + bldW2 * 0.12, sillH + 4.5);
  doc.text("Lintel: 7′-0″ (2134mm)", bldLeft2 + bldW2 * 0.12, winTop2 - 3);

  // Main door
  const doorW2 = bldW2 * 0.10, doorH2 = bldH_GF * 0.60;
  const doorX2 = bldLeft2 + bldW2 / 2 - doorW2 / 2;
  // Frame reveal
  dRect(doc, doorX2 - 1, bldBot - plinthH - doorH2 - 0.8, doorW2 + 2, doorH2 + 0.8, [170, 130, 80]);
  // Door panels
  dRect(doc, doorX2, bldBot - plinthH - doorH2, doorW2, doorH2, [185, 145, 90], C.wallLine, LW.visible);
  setDraw(doc, [210, 170, 110], LW.visible);
  doc.line(doorX2 + doorW2 / 2, bldBot - plinthH - doorH2, doorX2 + doorW2 / 2, bldBot - plinthH);
  // Door panels detail
  dRect(doc, doorX2 + 1, bldBot - plinthH - doorH2 + 2, doorW2 * 0.44, doorH2 * 0.35,
        [200, 160, 100], undefined);
  dRect(doc, doorX2 + doorW2 / 2 + 1, bldBot - plinthH - doorH2 + 2, doorW2 * 0.44, doorH2 * 0.35,
        [200, 160, 100], undefined);
  // Door handle
  dCircle(doc, doorX2 + doorW2 * 0.75, bldBot - plinthH - doorH2 * 0.45, 0.7, C.dark);
  setFont(doc, 5, "bold", C.dark);
  doc.text("MAIN DOOR", doorX2 + doorW2 / 2, bldBot - plinthH + 4.5, { align: "center" });

  // FF windows
  const ffWinW = bldW2 * 0.11, ffWinH = bldH_FF * 0.42;
  const ffWinTop = ffTop2 + bldH_FF * 0.20;
  [0.18, 0.45, 0.72].forEach(px => {
    const wx = bldLeft2 + 3 + (bldW2 - 6) * px - ffWinW / 2;
    dRect(doc, wx - 0.8, ffWinTop - 0.8, ffWinW + 1.6, ffWinH + 1.6, [208, 206, 200]);
    dRect(doc, wx, ffWinTop, ffWinW, ffWinH, [190, 220, 255], C.wallLine, LW.visible);
    setDraw(doc, [160, 195, 235], LW.hatch);
    doc.line(wx + ffWinW / 2, ffWinTop, wx + ffWinW / 2, ffWinTop + ffWinH);
    doc.line(wx, ffWinTop + ffWinH * 0.45, wx + ffWinW, ffWinTop + ffWinH * 0.45);
    dRect(doc, wx - 1, ffWinTop + ffWinH, ffWinW + 2, 1.0, [210, 205, 195], C.wallLine, LW.hatch);
  });

  // ─── Style-specific roof treatment ──────────────────────────────────
  const styleSet = template.style;
  const slopedStyles = new Set(["kerala_traditional","northeast_tribal","himachali_wood",
                                 "goan_colonial","south_dravidian","chettinad_mansion",
                                 "bengali_traditional","traditional_indian","marathi_wada"]);
  const haveliStyles = new Set(["traditional_haveli","rajasthani_haveli"]);

  if (slopedStyles.has(styleSet)) {
    // Gabled / hipped sloped roof — terracotta
    const roofBase = ffTop2;
    const peakY = rfTop - bldH_Rf * 2.2;
    const pkX = bldLeft2 + bldW2 / 2;
    const eaveL = bldLeft2 - 7, eaveR = bldLeft2 + bldW2 + 7;
    // Tile bands
    const rows = 12;
    for (let ti = 0; ti < rows; ti++) {
      const t0 = ti / rows;
      const bY = roofBase + (peakY - roofBase) * t0;
      const bH = (roofBase - peakY) / rows + 0.5;
      const bW = (eaveR - eaveL) * (1 - t0 * 0.9);
      const bX = pkX - bW / 2;
      const shade: RGB = [Math.max(60, 175 - ti * 9), Math.max(10, 55 - ti * 4), 25];
      dRect(doc, bX, bY, bW, Math.abs(bH) + 0.5, shade);
    }
    // Tile stitch lines
    setDraw(doc, [80, 30, 15], LW.hatch);
    for (let t = 0.12; t < 1; t += 0.12) {
      const ly = roofBase + (peakY - roofBase) * t;
      const lw3 = (eaveR - eaveL) * (1 - t * 0.9);
      doc.line(pkX - lw3 / 2, ly, pkX + lw3 / 2, ly);
    }
    // Outline
    setDraw(doc, C.dark, LW.outline);
    doc.line(eaveL, roofBase, pkX, peakY);
    doc.line(eaveR, roofBase, pkX, peakY);
    doc.line(eaveL, roofBase, eaveR, roofBase);
    // Eave overhang detail
    setFont(doc, 4.5, "italic", [110, 45, 15]);
    doc.text("Mangalore/Kerala Tile Roof  |  1:2 slope  |  200mm eave overhang", pkX, peakY - 3, { align: "center" });

  } else if (haveliStyles.has(styleSet)) {
    // Ornate crenellated battlement parapet
    const crenH = bldH_Rf * 1.0, crenW = 4.5, crenGap = 3.2;
    const crenN = Math.floor(bldW2 / (crenW + crenGap));
    const crenStart = bldLeft2 + (bldW2 - crenN * (crenW + crenGap)) / 2;
    setFill(doc, [215, 188, 140]); setDraw(doc, C.dark, LW.visible);
    for (let c = 0; c < crenN; c++) {
      doc.rect(crenStart + c * (crenW + crenGap), rfTop - crenH, crenW, crenH, "FD");
    }
    hatch45(doc, bldLeft2 + 2, rfTop, bldW2 - 4, bldH_Rf, 2, LW.hatch, [180, 155, 110]);
    // Arched entrance
    setDraw(doc, [125, 85, 38], 0.6);
    doc.ellipse(doorX2 + doorW2 / 2, bldBot - plinthH - doorH2 - 1, doorW2 * 0.55, doorW2 * 0.35, "S");
    // Pilasters
    setDraw(doc, C.wallLine, LW.visible);
    doc.line(doorX2 - 3, bldBot - plinthH, doorX2 - 3, bldBot - plinthH - doorH2 - 5);
    doc.line(doorX2 + doorW2 + 3, bldBot - plinthH, doorX2 + doorW2 + 3, bldBot - plinthH - doorH2 - 5);
    // Jharokha window brackets
    [0.2, 0.78].forEach(px => {
      const jx = bldLeft2 + bldW2 * px - bldW2 * 0.08;
      dRect(doc, jx, ffTop2, bldW2 * 0.16, ffWinH * 1.2, [225, 195, 145], C.dark, LW.visible);
      doc.ellipse(jx + bldW2 * 0.08, ffTop2 + 0.5, bldW2 * 0.06, 4, "S");
    });
    setFont(doc, 4.5, "italic", [140, 100, 40]);
    doc.text("Haveli Facade — Ornate Parapet, Arched Entry, Jharokha Windows",
             bldLeft2 + bldW2 / 2, rfTop - crenH - 3, { align: "center" });

  } else if (styleSet === "modern_minimalist" || styleSet === "luxury_villa") {
    // Flat roof with full-height glazing + metal spandrel
    const glX = bldLeft2 + bldW2 * 0.20, glW = bldW2 * 0.60;
    // Full-height curtain wall
    dRect(doc, glX, gfTop + plinthH, glW, bldH_GF - plinthH - 2, [185, 228, 255], C.wallLine, LW.visible);
    // Mullions (vertical)
    setDraw(doc, [110, 165, 215], LW.hatch);
    for (let gl = 1; gl < 6; gl++) {
      doc.line(glX + glW * gl / 6, gfTop + plinthH, glX + glW * gl / 6, bldBot - plinthH);
    }
    // Transoms (horizontal)
    doc.line(glX, gfTop + bldH_GF * 0.5, glX + glW, gfTop + bldH_GF * 0.5);
    // Spandrel band
    dRect(doc, bldLeft2 + 2, gfTop - 2, bldW2 - 4, 3, [135, 145, 160], C.dark, LW.visible);
    dRect(doc, bldLeft2 + 2, ffTop2 - 2, bldW2 - 4, 3, [135, 145, 160], C.dark, LW.visible);
    // Roof fascia
    dRect(doc, bldLeft2, rfTop, bldW2, 2.5, [110, 120, 135], C.dark, LW.visible);
    setFont(doc, 4.5, "italic", C.gray);
    doc.text("Contemporary: Curtain Wall Glazing + Metal Spandrel + Flat Roof",
             bldLeft2 + bldW2 / 2, rfTop - 3, { align: "center" });

  } else if (styleSet === "compact_urban") {
    // Flat roof + balustrade railing detail
    const railY = rfTop - bldH_Rf * 0.6;
    const postSpacing = bldW2 / 12;
    setDraw(doc, [75, 88, 108], LW.visible);
    doc.line(bldLeft2, railY, bldLeft2 + bldW2, railY);
    doc.line(bldLeft2, rfTop + bldH_Rf, bldLeft2 + bldW2, rfTop + bldH_Rf);
    for (let rp = 0; rp <= 12; rp++) {
      doc.line(bldLeft2 + rp * postSpacing, railY, bldLeft2 + rp * postSpacing, rfTop + bldH_Rf);
    }
    setFont(doc, 4.5, "italic", C.gray);
    doc.text("Flat Terrace — MS Hollow Section Balustrade (IS 4923)", bldLeft2 + bldW2 / 2, railY - 3, { align: "center" });
  }

  // ─── Height dimension chain ──────────────────────────────────────────
  const hdX = bldLeft2 + bldW2 + 5;
  dimLine(doc, hdX, bldBot - plinthH, hdX, gfTop, "10′-0″\n(3.05m)\nGF Clear", 8, false);
  dimLine(doc, hdX + 10, gfTop, hdX + 10, ffTop2, "9′-6″\n(2.90m)\nFF Clear", 8, false);
  dimLine(doc, hdX + 20, bldBot, hdX + 20, rfTop, `TOTAL: 24′-0″\n(7.32m)`, 8, false);

  // Width dimension
  dimLine(doc, bldLeft2, glY + 8, bldLeft2 + bldW2, glY + 8,
          `${template.plotWidth} ft = ${(template.plotWidth * 0.3048).toFixed(2)} m  OVERALL WIDTH`, 5);

  // Material callout leaders
  const matCalls: [number, number, string][] = [
    [evLeft2 + 3, gfTop + bldH_GF / 2, "2-coat cement render\n(1:6) + Apex / Weathershield\nexterior acrylic emulsion"],
    [evLeft2 + 3, ffTop2 + bldH_FF / 2, "Smooth plaster +\npremium exterior paint\n(2-coat, anti-algae)"],
    [evLeft2 + 3, rfTop + bldH_Rf / 2, "Parapet 900mm\n230mm brick\nstone coping"],
  ];
  matCalls.forEach(([lx, ly, note]) => {
    setDraw(doc, C.dimColor, LW.dim);
    doc.line(lx + 8, ly, bldLeft2 - 1, ly);
    // Dot at wall face
    dCircle(doc, bldLeft2, ly, 0.8, C.dimColor);
    setFont(doc, 4, "italic", C.gray);
    note.split("\n").forEach((n, ni) => doc.text(n, lx + 9, ly - 2 + ni * 3.5));
  });

  // Elevation notes
  const fnY2 = evTop + evH + 18;
  dRect(doc, M, fnY2, CW, 38, C.light, C.gray, 0.2);
  setFont(doc, 7, "bold", C.dark);
  doc.text("ELEVATION NOTES  |  DWG A-005", M + 2, fnY2 + 5);
  dLine(doc, M, fnY2 + 6, PW - M, fnY2 + 6, C.primary, 0.4);
  const enotes = [
    "• External wall: 230mm brick (fly-ash) + 12mm cement render (1:6) + texture coat + 2-coat acrylic exterior paint (Weathershield/Apex)",
    "• Windows: uPVC 5-chamber sections, 5mm toughened glass (5+9+5 double-glaze in A/C rooms) | MS powder-coated grille | U-value < 2.0 W/m²K",
    "• Main door: Solid WPC / teak frame 100×65mm | 38mm solid-core door | 2-coat PU finish | Security lock with SS handle",
    "• Plinth: 450mm ± above natural ground (NBC 2016) | Exposed plinth: Granite/Kota stone cladding (50mm) | Plinth beam: 230×300mm RCC",
    "• Parapet: 230mm brick, 900mm min (IS 875) | RCC rafter at 1.2m c/c | Stone/ceramic coping with 10mm drip groove",
    "• All projections (sunshades/chajjas): Min 450mm depth S/E/W | Weathered with waterproof plaster + 10mm drip groove at soffit",
    "• Lintel: 230×150mm RCC over all openings | Sill: PCC 100mm thickness with plinth band | All openings with MS angles / lintel angles",
  ];
  setFont(doc, 5.8, "normal", C.dark);
  enotes.forEach((n, i) => doc.text(n, M + 3, fnY2 + 11 + i * 4.0, { maxWidth: CW - 4 }));

  titleBlock(doc, PW, PH, "Front Elevation (South Face)", "A-005", "05/12", template, dateStr);

  // ═══ PAGE 6: SIDE ELEVATIONS + SECTION A-A ═══════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "SIDE ELEVATIONS & SECTION A-A  |  DWG A-006  |  IS 962:1989");
  pageBorder(doc, PW, PH, TB);

  const pg6Y = 14;

  // ─── LEFT SIDE ELEVATION ─────────────────────────────────────────────
  setFont(doc, 6.5, "bold", C.dark);
  doc.text("LEFT SIDE ELEVATION  (WEST FACE)", M, pg6Y + 3);

  const seW = CW * 0.4, seH = 62;
  const seLeft3 = M, seTop3 = pg6Y + 6;
  const seSc = seW / template.plotLength;
  const seBW = Math.min(template.plotLength * seSc * 0.82, seW - 6);
  const seGFH = seH * 0.44, seFFH = seH * 0.38, seRfH = seH * 0.10;
  const seBotY = seTop3 + seH;

  // Ground
  dLine(doc, seLeft3 - 4, seBotY, seLeft3 + seBW + 8, seBotY, C.dark, LW.outline);
  dRect(doc, seLeft3 - 4, seBotY, seBW + 12, 4, [160, 130, 90]);

  // Plinth
  const sePlY = seH * 0.04;
  dRect(doc, seLeft3 + 3, seBotY - sePlY, seBW, sePlY, [205, 198, 188], C.wallLine, LW.visible);

  // GF
  dRect(doc, seLeft3 + 3, seBotY - sePlY - seGFH, seBW, seGFH, [248, 246, 240], C.wallLine, LW.wall);
  // FF
  dRect(doc, seLeft3 + 6, seBotY - sePlY - seGFH - seFFH, seBW - 6, seFFH, [242, 240, 234], C.wallLine, LW.wall);
  // Parapet
  dRect(doc, seLeft3 + 4, seBotY - sePlY - seGFH - seFFH - seRfH, seBW - 2, seRfH, [232, 230, 222], C.wallLine, LW.wall);

  // Side windows
  const swW = seBW * 0.22, swH = seGFH * 0.40;
  const swY = seBotY - sePlY - seGFH + seGFH * 0.25;
  [0.15, 0.55].forEach(px => {
    const swX = seLeft3 + 4 + seBW * px;
    dRect(doc, swX - 0.8, swY - 0.8, swW + 1.6, swH + 1.6, [210, 208, 202]);
    dRect(doc, swX, swY, swW, swH, [190, 220, 255], C.wallLine, LW.visible);
    setDraw(doc, [160, 195, 235], LW.hatch);
    doc.line(swX + swW / 2, swY, swX + swW / 2, swY + swH);
  });

  // Height dims (side)
  dimLine(doc, seLeft3 + seBW + 5, seBotY, seLeft3 + seBW + 5, seBotY - sePlY - seGFH,
          "10′-0″", 5, false);
  dimLine(doc, seLeft3 + seBW + 12, seBotY - sePlY - seGFH,
          seLeft3 + seBW + 12, seBotY - sePlY - seGFH - seFFH, "9′-6″", 5, false);
  // Width dim
  dimLine(doc, seLeft3 + 3, seBotY + 5, seLeft3 + 3 + seBW, seBotY + 5, `${template.plotLength} ft depth`, 5);

  // Style-specific roof (same logic)
  if (slopedStyles.has(styleSet)) {
    const bY3 = seBotY - sePlY - seGFH - seFFH;
    const pY3 = bY3 - seRfH * 2.5;
    const pkX3 = seLeft3 + 3 + seBW / 2;
    setFill(doc, [165, 55, 25]); setDraw(doc, C.dark, LW.outline);
    doc.triangle(seLeft3 + 3 - 5, bY3, pkX3, pY3, seLeft3 + 3 + seBW + 5, bY3, "FD");
    setFont(doc, 4, "italic", [120, 45, 20]);
    doc.text("Sloped tile roof", pkX3, pY3 - 2, { align: "center" });
  } else if (haveliStyles.has(styleSet)) {
    const rfY3 = seBotY - sePlY - seGFH - seFFH - seRfH;
    const crenH3 = seRfH * 0.9, crenW3 = 3, crenGap3 = 2.5;
    const cn3 = Math.floor(seBW / (crenW3 + crenGap3));
    const cs3 = seLeft3 + 3 + (seBW - cn3 * (crenW3 + crenGap3)) / 2;
    setFill(doc, [215, 188, 140]); setDraw(doc, C.dark, LW.visible);
    for (let c = 0; c < cn3; c++) {
      doc.rect(cs3 + c * (crenW3 + crenGap3), rfY3 - crenH3, crenW3, crenH3, "FD");
    }
  }

  // Level marks (side)
  drawLevelMark(doc, seLeft3 - 2, seBotY, "±0.000", false);
  drawLevelMark(doc, seLeft3 - 2, seBotY - sePlY - seGFH, "+3.450", false);
  drawLevelMark(doc, seLeft3 - 2, seBotY - sePlY - seGFH - seFFH, "+6.750", false);

  // ─── REAR ELEVATION ───────────────────────────────────────────────────
  setFont(doc, 6.5, "bold", C.dark);
  const reLeft3 = M + CW * 0.54;
  doc.text("REAR ELEVATION  (NORTH FACE)", reLeft3, pg6Y + 3);

  const reW = CW * 0.44, reH = 62;
  const reBW = Math.min(template.plotWidth * (reW / template.plotWidth), reW - 6);
  const reTop3 = pg6Y + 6, reBotY = reTop3 + reH;
  const reGFH = reH * 0.44, reFFH = reH * 0.38, reRfH = reH * 0.10;
  const rePlY = reH * 0.04;

  dLine(doc, reLeft3 - 4, reBotY, reLeft3 + reBW + 8, reBotY, C.dark, LW.outline);
  dRect(doc, reLeft3 - 4, reBotY, reBW + 12, 4, [160, 130, 90]);
  dRect(doc, reLeft3 + 3, reBotY - rePlY, reBW, rePlY, [205, 198, 188], C.wallLine, LW.visible);
  dRect(doc, reLeft3 + 3, reBotY - rePlY - reGFH, reBW, reGFH, [248, 246, 240], C.wallLine, LW.wall);
  dRect(doc, reLeft3 + 6, reBotY - rePlY - reGFH - reFFH, reBW - 6, reFFH, [242, 240, 234], C.wallLine, LW.wall);
  dRect(doc, reLeft3 + 4, reBotY - rePlY - reGFH - reFFH - reRfH, reBW - 2, reRfH, [232, 230, 222], C.wallLine, LW.wall);

  // Rear windows (typically more utilitarian)
  [0.15, 0.42, 0.70].forEach(px => {
    const rwX = reLeft3 + 4 + reBW * px;
    const rwW = reBW * 0.16, rwH = reGFH * 0.38;
    dRect(doc, rwX - 0.8, reBotY - rePlY - reGFH + reGFH * 0.28 - 0.8, rwW + 1.6, rwH + 1.6, [208, 206, 200]);
    dRect(doc, rwX, reBotY - rePlY - reGFH + reGFH * 0.28, rwW, rwH, [190, 220, 255], C.wallLine, LW.visible);
  });

  // Back door
  const rdW = reBW * 0.09, rdH = reGFH * 0.55;
  dRect(doc, reLeft3 + reBW * 0.42, reBotY - rePlY - rdH, rdW, rdH, [175, 140, 90], C.wallLine, LW.visible);

  dimLine(doc, reLeft3 + 3, reBotY + 5, reLeft3 + 3 + reBW, reBotY + 5,
          `${template.plotWidth} ft width`, 5);
  drawLevelMark(doc, reLeft3 - 2, reBotY, "±0.000", false);

  // ─── SECTION A-A (Full longitudinal section) ─────────────────────────
  const secBaseY = pg6Y + seH + 18;
  dRect(doc, M, secBaseY - 4, CW, 5, lighten(C.section, 0.88), C.section, 0.3);
  setFont(doc, 7, "bold", C.section);
  doc.text("SECTION  A–A  —  LONGITUDINAL BUILDING SECTION (Looking North)", M + 2, secBaseY);
  dLine(doc, M, secBaseY + 0.8, PW - M, secBaseY + 0.8, C.section, 0.5);

  const secH2 = 82;
  const secScale2 = CW / template.plotWidth;
  const secLeft2 = M, secTop2 = secBaseY + 4;
  const GFH = secH2 * 0.35, FFH = secH2 * 0.33, SlabH = 2.0, RfH = secH2 * 0.08;
  const FdnH = secH2 * 0.18, PlinthH2 = secH2 * 0.04;
  const glY2 = secTop2 + secH2;

  // Earth / ground
  hatchEarth(doc, secLeft2, glY2, CW, FdnH * 0.8);
  dLine(doc, secLeft2 - 5, glY2, secLeft2 + CW + 5, glY2, C.dark, LW.outline);
  setFont(doc, 5.5, "bold", C.section);
  doc.text("FGL  ±0.000", secLeft2 - 4, glY2 + 1);

  // Foundation pads and stub columns
  const nCols2 = Math.ceil(template.plotWidth / colSpacingX);
  const cSpc2 = CW / (nCols2 - 1 || 1);
  for (let ci = 0; ci < nCols2; ci++) {
    const cx2 = secLeft2 + ci * cSpc2;
    // Foundation pad (stepped footing)
    const padW = 8, padH = FdnH * 0.55;
    hatchCross(doc, cx2 - padW / 2, glY2, padW, padH, 2, LW.hatch, C.rcc);
    dRect(doc, cx2 - padW / 2, glY2, padW, padH, undefined, C.wallLine, LW.thin);
    // PCC below pad
    hatchPCC(doc, cx2 - padW / 2 - 1, glY2 + padH, padW + 2, 2.5);
    // Stub column below plinth
    hatchCross(doc, cx2 - 2, glY2 - FdnH * 0.4, 4, FdnH * 0.4, 1.5, LW.hatch, C.rcc);
    dRect(doc, cx2 - 2, glY2 - FdnH * 0.4, 4, FdnH * 0.4, undefined, C.wallLine, LW.thin);
  }

  // Plinth beam + masonry
  const pbY = glY2 - PlinthH2;
  hatchBrick(doc, secLeft2, pbY - PlinthH2, CW, PlinthH2 * 2, 1.5);
  dRect(doc, secLeft2, pbY, CW, PlinthH2 * 0.4, undefined, C.wallLine, LW.thin);

  // GF slab (RCC, hatched)
  const gfSlabY = glY2 - PlinthH2 - GFH;
  hatchCross(doc, secLeft2, gfSlabY - SlabH, CW, SlabH, 1.5, LW.hatch, C.rcc);
  dRect(doc, secLeft2, gfSlabY - SlabH, CW, SlabH, undefined, C.wallLine, LW.thin);
  dLine(doc, secLeft2 - 4, gfSlabY - SlabH, secLeft2 + CW + 4, gfSlabY - SlabH, C.dimColor, LW.hatch);

  // GF columns (section cut — filled with RCC hatch)
  for (let ci = 0; ci < nCols2; ci++) {
    const cx2 = secLeft2 + ci * cSpc2;
    hatchCross(doc, cx2 - 2, glY2 - PlinthH2, 4, GFH, 1.5, LW.hatch, C.rcc);
    dRect(doc, cx2 - 2, glY2 - PlinthH2, 4, GFH, undefined, C.wallLine, LW.wall);
  }

  // GF walls (brick hatched)
  hatchBrick(doc, secLeft2, gfSlabY, 1.5, GFH + PlinthH2, 1.5);
  hatchBrick(doc, secLeft2 + CW - 1.5, gfSlabY, 1.5, GFH + PlinthH2, 1.5);
  dRect(doc, secLeft2, gfSlabY, 1.5, GFH, undefined, C.wallLine, LW.wall);
  dRect(doc, secLeft2 + CW - 1.5, gfSlabY, 1.5, GFH, undefined, C.wallLine, LW.wall);

  // FF slab
  const ffSlabY = gfSlabY - SlabH - FFH;
  hatchCross(doc, secLeft2, ffSlabY - SlabH, CW, SlabH, 1.5, LW.hatch, C.rcc);
  dRect(doc, secLeft2, ffSlabY - SlabH, CW, SlabH, undefined, C.wallLine, LW.thin);

  // FF columns
  for (let ci = 0; ci < nCols2; ci++) {
    const cx2 = secLeft2 + ci * cSpc2;
    hatchCross(doc, cx2 - 2, gfSlabY - SlabH - FFH, 4, FFH, 1.5, LW.hatch, C.rcc);
    dRect(doc, cx2 - 2, gfSlabY - SlabH - FFH, 4, FFH, undefined, C.wallLine, LW.wall);
  }

  // FF walls
  hatchBrick(doc, secLeft2, ffSlabY, 1.5, FFH, 1.5);
  hatchBrick(doc, secLeft2 + CW - 1.5, ffSlabY, 1.5, FFH, 1.5);

  // Roof slab
  const rfSlabY = ffSlabY - SlabH - RfH;
  hatchCross(doc, secLeft2, rfSlabY - SlabH, CW, SlabH, 1.5, LW.hatch, C.rcc);
  dRect(doc, secLeft2, rfSlabY - SlabH, CW, SlabH, undefined, C.wallLine, LW.thin);

  // Parapet walls (section)
  hatchBrick(doc, secLeft2, rfSlabY - 8, 1.5, 8, 1.5);
  hatchBrick(doc, secLeft2 + CW - 1.5, rfSlabY - 8, 1.5, 8, 1.5);
  dRect(doc, secLeft2, rfSlabY - 8, 1.5, 8, undefined, C.wallLine, LW.wall);
  dRect(doc, secLeft2 + CW - 1.5, rfSlabY - 8, 1.5, 8, undefined, C.wallLine, LW.wall);

  // Interior partition walls (light)
  template.rooms.slice(0, Math.ceil(template.rooms.length * 0.6)).forEach((r, ri) => {
    if (ri === 0) return;
    const wx = secLeft2 + r.x * secScale2;
    if (wx > secLeft2 + 2 && wx < secLeft2 + CW - 2) {
      hatchBrick(doc, wx - 0.6, gfSlabY - SlabH, 1.2, GFH, 1.5);
      dRect(doc, wx - 0.6, gfSlabY - SlabH, 1.2, GFH, undefined, C.wallLine, LW.thin);
    }
  });

  // Interior height zones (room labels in section)
  dRect(doc, secLeft2 + 2, glY2 - PlinthH2 - GFH / 2 - 4, 28, 8, [255, 255, 255, 180] as unknown as RGB);
  setFont(doc, 5, "normal", C.dark);
  doc.text("GROUND FLOOR", secLeft2 + 16, glY2 - PlinthH2 - GFH / 2, { align: "center" });
  doc.text("Clear ht: 3.05m (10′-0″)", secLeft2 + 16, glY2 - PlinthH2 - GFH / 2 + 4, { align: "center" });
  doc.text("FIRST FLOOR", secLeft2 + 16, gfSlabY - SlabH - FFH / 2, { align: "center" });
  doc.text("Clear ht: 2.90m (9′-6″)", secLeft2 + 16, gfSlabY - SlabH - FFH / 2 + 4, { align: "center" });

  // Height annotations (right)
  const shacX = secLeft2 + CW + 3;
  setFont(doc, 4.5, "normal", C.dark);
  doc.text("Parapet 900mm", shacX, rfSlabY - 5);
  doc.text("Roof slab 125mm", shacX, rfSlabY - SlabH + 1);
  doc.text("FF clear ht: 2.9m", shacX, gfSlabY - SlabH - FFH / 2 + 1);
  doc.text("FF slab 125mm", shacX, gfSlabY - SlabH + 1);
  doc.text("GF clear ht: 3.05m", shacX, glY2 - PlinthH2 - GFH / 2 + 1);
  doc.text("Plinth +450mm", shacX, glY2 - PlinthH2 + 1);
  doc.text("FGL ±0.000", shacX, glY2 + 1);
  doc.text(`Foundation depth: ${soilData?.depth ?? "1.5–2.0m"}`, shacX, glY2 + FdnH * 0.35);

  // Level marks on section
  drawLevelMark(doc, secLeft2 - 2, glY2 - PlinthH2 - GFH, "+3.050 m", false);
  drawLevelMark(doc, secLeft2 - 2, gfSlabY - SlabH - FFH, "+6.150 m", false);
  drawLevelMark(doc, secLeft2 - 2, rfSlabY - 8, "+7.250 m", false);

  // Section cut bubbles
  drawSectionBubble(doc, secLeft2 - 8, secTop2 + secH2 / 2, "A", 4.5);
  drawSectionBubble(doc, secLeft2 + CW + 8, secTop2 + secH2 / 2, "A", 4.5);
  setFont(doc, 5.5, "bold", C.section);
  doc.text("SECTION  A–A", secLeft2 + CW / 2, secTop2 - 2, { align: "center" });

  titleBlock(doc, PW, PH, "Side Elevations & Section A-A", "A-006", "06/12", template, dateStr);

  // ═══ PAGE 7: STRUCTURAL PLAN ══════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "STRUCTURAL PLAN — COLUMN & BEAM GRID  |  DWG S-001  |  IS 456:2000");
  pageBorder(doc, PW, PH, TB);

  const sp_TOP2 = 16, sp_H2 = 125, sp_W2 = CW - 24;
  const spScaleX2 = sp_W2 / template.plotWidth, spScaleY2 = sp_H2 / template.plotLength;
  const spScale2 = Math.min(spScaleX2, spScaleY2) * 0.88;
  const spW2 = template.plotWidth * spScale2, spH2 = template.plotLength * spScale2;
  const spLeft2 = M + 12 + (sp_W2 - spW2) / 2, spTop2 = sp_TOP2 + 6;

  dRect(doc, spLeft2, spTop2, spW2, spH2, [248, 249, 252], C.wallLine, LW.outline);

  // Column grid
  setDraw(doc, C.gridColor, LW.grid);
  doc.setLineDashPattern([3, 2], 0);
  const spColCountX2 = Math.ceil(template.plotWidth  / colSpacingX) + 1;
  const spColCountY2 = Math.ceil(template.plotLength / colSpacingY) + 1;

  for (let gx = 0; gx < spColCountX2; gx++) {
    const lx = spLeft2 + gx * (spW2 / (spColCountX2 - 1 || 1));
    doc.line(lx, spTop2 - 8, lx, spTop2 + spH2 + 8);
    drawGridBubble(doc, lx, spTop2 - 12, gridLetters[gx] ?? String(gx + 1), 4.5);
    drawGridBubble(doc, lx, spTop2 + spH2 + 12, gridLetters[gx] ?? String(gx + 1), 4.5);
  }
  for (let gy = 0; gy < spColCountY2; gy++) {
    const ly = spTop2 + gy * (spH2 / (spColCountY2 - 1 || 1));
    doc.line(spLeft2 - 8, ly, spLeft2 + spW2 + 8, ly);
    drawGridBubble(doc, spLeft2 - 12, ly, gridNums[gy] ?? String(gy + 1), 4.5);
    drawGridBubble(doc, spLeft2 + spW2 + 12, ly, gridNums[gy] ?? String(gy + 1), 4.5);
  }
  doc.setLineDashPattern([], 0);

  // Beams (thick lines on grid)
  setDraw(doc, C.struct, 1.2);
  for (let gx = 0; gx < spColCountX2; gx++) {
    const lx = spLeft2 + gx * (spW2 / (spColCountX2 - 1 || 1));
    doc.line(lx, spTop2, lx, spTop2 + spH2);
  }
  for (let gy = 0; gy < spColCountY2; gy++) {
    const ly = spTop2 + gy * (spH2 / (spColCountY2 - 1 || 1));
    doc.line(spLeft2, ly, spLeft2 + spW2, ly);
  }

  // Columns at intersections with grid ref labels
  for (let gx = 0; gx < spColCountX2; gx++) {
    for (let gy = 0; gy < spColCountY2; gy++) {
      const lx = spLeft2 + gx * (spW2 / (spColCountX2 - 1 || 1));
      const ly = spTop2  + gy * (spH2 / (spColCountY2 - 1 || 1));
      drawColumnPlan(doc, lx, ly, 4);
      setFont(doc, 3.5, "normal", C.gray);
      doc.text(`${gridLetters[gx] ?? gx}${gridNums[gy] ?? gy}`, lx + 3, ly - 2.5);
    }
  }

  // Column spacing dimensions
  dimLine(doc, spLeft2, spTop2 + spH2, spLeft2 + spW2, spTop2 + spH2,
          `${template.plotWidth} ft  (${(template.plotWidth * 0.3048).toFixed(2)} m)  OVERALL`, 7);
  dimLine(doc, spLeft2 + spW2, spTop2, spLeft2 + spW2, spTop2 + spH2,
          `${template.plotLength} ft  (${(template.plotLength * 0.3048).toFixed(2)} m)`, 9, false);

  // Grid spacing dims
  const csX = spW2 / (spColCountX2 - 1 || 1);
  const csXft = Math.round(colSpacingX * 10) / 10;
  setFont(doc, 4.5, "italic", C.gray);
  doc.text(`Typ. bay: ${csXft} ft (${(csXft * 0.3048).toFixed(2)} m) each direction`,
           spLeft2 + spW2 / 2, spTop2 - 4, { align: "center" });

  compassRose(doc, spLeft2 + spW2 + 24, spTop2 + 16, 8);

  // Structural specs table
  let sy2 = spTop2 + spH2 + 25;
  sy2 = sectionHeading(doc, M, sy2, "STRUCTURAL SPECIFICATIONS  |  IS 456:2000  |  IS 1893:2016  |  IS 875 (Parts 1–3)");
  const sr = analysisData?.structuralReport;
  const structSpecs2: [string, string][] = [
    ["Structural System",   sr?.recommendedSystem  ?? "RCC Frame Structure — M20 grade concrete (characteristic strength 20 N/mm²), Fe415 TMT"],
    ["Column Grid Spacing", sr?.columnGrid          ?? `${Math.round(colSpacingX * 0.3048 * 100) / 100}m × ${Math.round(colSpacingY * 0.3048 * 100) / 100}m (bay size)`],
    ["Column Size (typ.)",  `${template.plotWidth >= 50 ? "300×450" : "230×300"} mm (GF)  |  ${template.plotWidth >= 50 ? "230×300" : "230×230"} mm (FF)  |  Verify by structural engineer`],
    ["Beam Sizes (typ.)",   sr?.beamSizes           ?? "Main beam: 230×450mm  |  Secondary: 230×300mm  |  Plinth beam: 230×300mm"],
    ["Slab Thickness",      sr?.slabThickness        ?? "Two-way slab 125mm (spans < 4m)  |  One-way slab 150mm (longer spans)  |  M20 concrete"],
    ["Foundation Type",     sr?.foundationDetail    ?? (soilData?.foundation ?? "Isolated RCC footing — M20 concrete, Fe415 steel, 2m depth")],
    ["Foundation Size",     `Footing: ${template.plotWidth >= 40 ? "1200×1200×300" : "900×900×250"} mm  |  SBC: ${soilData?.bearing ?? "100–150 kN/m²"}  |  Depth: ${soilData?.depth ?? "1.5–2.0m"}`],
    ["Seismic Design",      sr?.seismicDesign        ?? (geoData?.region?.includes("Northeast") ? "Zone V — IS 1893:2016 clause 7, ductile detailing mandatory" : "Zone III — IS 1893:2016, ductile detailing as per IS 13920:2016")],
    ["Steel Grade",         sr?.steelGrade           ?? "Fe415 (main reinforcement)  |  Fe250 (stirrups/links)  |  Binding wire: 20 SWG"],
    ["Concrete Cover",      "Foundation: 50mm  |  Columns: 25mm  |  Beams: 20mm  |  Slabs: 15mm  |  Retaining walls: 40mm  (IS 456 Cl.26.4)"],
    ["Mix Design",          "Structure: M20 (design mix)  |  PCC: M15 (nominal)  |  Waterproofing: M25 with admixture"],
  ];
  structSpecs2.forEach(([k, v], i) => {
    const rY = sy2 + i * 5.5;
    if (rY > PH - TB - 5) return;
    dRect(doc, M, rY, CW, 5.5, i % 2 === 0 ? C.light : C.white);
    setFont(doc, 5.8, "bold", C.gray); doc.text(k + ":", M + 1, rY + 3.8, { maxWidth: 48 });
    setFont(doc, 5.8, "normal", C.dark); doc.text(v, M + 50, rY + 3.8, { maxWidth: CW - 51 });
  });

  titleBlock(doc, PW, PH, "Structural Plan — Column & Beam Grid", "S-001", "07/12", template, dateStr);

  // ═══ PAGE 8: FOUNDATION DETAILS ══════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "FOUNDATION PLAN & SECTION DETAILS  |  DWG S-002  |  IS 456:2000");
  pageBorder(doc, PW, PH, TB);

  let p8y = 16;

  // Typical isolated footing detail (enlarged section)
  setFont(doc, 8, "bold", C.dark);
  doc.text("TYPICAL ISOLATED COLUMN FOOTING — SECTION DETAIL  (Not to Scale)", M, p8y + 4);
  dLine(doc, M, p8y + 5, PW - M, p8y + 5, C.primary, 0.4);
  p8y += 10;

  const fdX = M + CW * 0.1, fdY = p8y, fdW = CW * 0.55, fdH = 60;
  const fdGL = fdY + fdH * 0.28; // ground level line

  // Earth both sides
  hatchEarth(doc, fdX - 10, fdGL, fdW + 20, fdH - fdH * 0.28);
  // GL line
  dLine(doc, fdX - 12, fdGL, fdX + fdW + 12, fdGL, C.dark, LW.outline);
  setFont(doc, 5.5, "bold", C.section);
  doc.text("NATURAL GROUND LEVEL  ±0.000", fdX - 12, fdGL - 1);

  // PCC bed
  const pccH = 4, pccY = fdGL + fdH * 0.38;
  hatchPCC(doc, fdX + fdW * 0.1, pccY - pccH, fdW * 0.8, pccH);
  dRect(doc, fdX + fdW * 0.1, pccY - pccH, fdW * 0.8, pccH, undefined, C.wallLine, LW.thin);
  setFont(doc, 4.5, "italic", C.gray);
  doc.text("PCC M15 — 100mm thick", fdX + fdW / 2, pccY + 2, { align: "center" });

  // Footing body (stepped) — IS 456:2000 isolated footing
  const ftW1 = fdW * 0.7, ftW2 = fdW * 0.5, ftH1 = 10, ftH2 = 8;
  const ftX1 = fdX + (fdW - ftW1) / 2;
  const ftX2 = fdX + (fdW - ftW2) / 2;
  const ftTop3 = pccY - pccH - ftH2 - ftH1;
  // Lower step (hatched RCC)
  hatchCross(doc, ftX1, pccY - pccH - ftH1, ftW1, ftH1, 1.8, LW.hatch, C.rcc);
  dRect(doc, ftX1, pccY - pccH - ftH1, ftW1, ftH1, undefined, C.wallLine, LW.visible);
  // Upper step (hatched RCC)
  hatchCross(doc, ftX2, ftTop3, ftW2, ftH2, 1.8, LW.hatch, C.rcc);
  dRect(doc, ftX2, ftTop3, ftW2, ftH2, undefined, C.wallLine, LW.visible);

  // Bottom rebar in footing (shown as dots — bars running into page, IS 456 convention)
  const ftBotY = pccY - pccH - 2.5; // near bottom of lower step
  const nBars = 6;
  setFill(doc, C.dark); setDraw(doc, C.dark, LW.hatch);
  for (let bi = 0; bi < nBars; bi++) {
    const bx = ftX1 + 3 + bi * (ftW1 - 6) / (nBars - 1);
    doc.circle(bx, ftBotY, 1.0, "FD");
  }
  // Top rebar in footing upper step
  const ftTopBarY = ftTop3 + 2.5;
  for (let bi = 0; bi < 4; bi++) {
    const bx = ftX2 + 3 + bi * (ftW2 - 6) / 3;
    doc.circle(bx, ftTopBarY, 0.8, "FD");
  }
  // Rebar leader callout
  drawLeader(doc, ftX1 + ftW1 * 0.65, ftBotY, fdX + fdW * 0.82, pccY - pccH - 8, "12φ@150 c/c\nboth ways (Fe415)");

  // Column stub
  const colW3 = fdW * 0.12;
  const colX3 = fdX + (fdW - colW3) / 2;
  hatchCross(doc, colX3, fdGL - 30, colW3, 30 + ftH2 + ftH1, 1.5, LW.hatch, C.rcc);
  dRect(doc, colX3, fdGL - 30, colW3, 30 + ftH2 + ftH1, undefined, C.wallLine, LW.wall);

  // Column corner bars (dots visible in stub)
  const stubBarOffsets: [number, number][] = [[1.5, 1.5], [1.5, colW3 - 2], [colW3 - 2, 1.5], [colW3 - 2, colW3 - 2]];
  stubBarOffsets.forEach(([bx, by]) => {
    doc.circle(colX3 + bx, ftTop3 - 5 + by, 0.9, "FD");
  });
  // Stirrup in stub
  setDraw(doc, C.gray, LW.hatch);
  doc.rect(colX3 + 1.5, ftTop3 - 5 + 1.5, colW3 - 3, colW3 - 3, "S");

  // Plinth beam annotation
  dRect(doc, colX3 - 8, fdGL - 6, colW3 + 16, 4, [200, 200, 210], C.primary, LW.thin);
  setFont(doc, 4.5, "bold", C.primary);
  doc.text("PLINTH BEAM 230×300mm", colX3 - 8 + (colW3 + 16) / 2, fdGL - 3, { align: "center" });

  // Dimension leaders
  dimLine(doc, ftX1, fdY + fdH - 2, ftX1 + ftW1, fdY + fdH - 2,
          `${template.plotWidth >= 40 ? "1200" : "900"}mm footing width`, 5);
  dimLine(doc, fdX + fdW * 0.88, fdGL, fdX + fdW * 0.88, pccY - pccH - ftH1 - ftH2,
          `Depth ${soilData?.depth ?? "1.5–2.0m"}`, 5, false);
  // Footing thickness callout
  drawLeader(doc, ftX1 + ftW1 * 0.9, pccY - pccH - ftH1 / 2, fdX + fdW * 0.95, pccY - pccH - ftH1 / 2, `Step 1: 300mm\n(M20 RCC)`);
  drawLeader(doc, ftX2 + ftW2 * 0.9, ftTop3 + ftH2 / 2, fdX + fdW * 0.95, ftTop3 + ftH2 / 2, `Step 2: 250mm`);

  setFont(doc, 4.5, "italic", C.gray);
  doc.text(`SBC: ${soilData?.bearing ?? "≥100 kN/m²"}  |  ${soilData?.foundation ?? "Isolated RCC footing"}  |  M20 concrete, Fe415 steel`, fdX, fdY + fdH + 6);

  // ─── Column cross-section detail ──────────────────────────────────────
  const gbX = M + CW * 0.68, gbY = p8y;
  setFont(doc, 6.5, "bold", C.dark);
  doc.text("COLUMN X-SECTION", gbX, gbY + 3);
  doc.text("(TYPICAL — GF)", gbX, gbY + 8);
  doc.text("NOT TO SCALE", gbX, gbY + 12);
  dLine(doc, gbX, gbY + 13, gbX + 38, gbY + 13, C.primary, 0.3);

  const ccW = 22;
  const ccX = gbX + 3, ccY = gbY + 16;
  // Concrete body (M20)
  hatchCross(doc, ccX, ccY, ccW, ccW, 2.2, LW.hatch * 0.8, C.rcc);
  dRect(doc, ccX, ccY, ccW, ccW, undefined, C.wallLine, LW.wall);

  // Cover lines (25mm clear cover)
  const coverPx = 2.0;
  setDraw(doc, C.gray, LW.hatch * 0.6);
  doc.setLineDashPattern([1.5, 1], 0);
  doc.rect(ccX + coverPx, ccY + coverPx, ccW - coverPx * 2, ccW - coverPx * 2, "S");
  doc.setLineDashPattern([], 0);

  // Main bars — 4 corners + 2 extra (IS 456 Fig.14)
  const colSzStr = template.plotWidth >= 50 ? "300×450" : "230×300";
  setFill(doc, C.dark); setDraw(doc, C.dark, LW.thin);
  const mainBarPos: [number, number][] = [
    [coverPx + 1, coverPx + 1],
    [coverPx + 1, ccW - coverPx - 2],
    [ccW - coverPx - 2, coverPx + 1],
    [ccW - coverPx - 2, ccW - coverPx - 2],
    [ccW / 2 - 1, coverPx + 1],
    [ccW / 2 - 1, ccW - coverPx - 2],
  ];
  mainBarPos.forEach(([bx, by]) => doc.circle(ccX + bx, ccY + by, 1.3, "FD"));

  // Stirrups (closed links)
  setDraw(doc, [80, 80, 90], LW.visible);
  doc.rect(ccX + coverPx, ccY + coverPx, ccW - coverPx * 2, ccW - coverPx * 2, "S");
  // Stirrup hooks (135° bend — IS 13920)
  setDraw(doc, [80, 80, 90], LW.hatch);
  doc.line(ccX + coverPx, ccY + coverPx, ccX + coverPx + 2.5, ccY + coverPx - 2);
  doc.line(ccX + ccW - coverPx, ccY + coverPx, ccX + ccW - coverPx - 2.5, ccY + coverPx - 2);

  // Dimension lines on cross-section
  dimLine(doc, ccX, ccY + ccW + 2, ccX + ccW, ccY + ccW + 2, colSzStr.split("×")[0] + "mm", 4);
  dimLine(doc, ccX + ccW + 2, ccY, ccX + ccW + 2, ccY + ccW, colSzStr.split("×")[1] + "mm", 5, false);

  // Legend
  setFont(doc, 4.5, "normal", C.dark);
  const barLegY = ccY + ccW + 14;
  doc.text(`Col: ${colSzStr}mm  (IS 456 Cl.26)`, gbX, barLegY);
  doc.text("Main: 4–16⌀ + 2–12⌀ Fe415", gbX, barLegY + 4.5);
  doc.text("Links: 8⌀@150 (GF) / 8⌀@200 (FF)", gbX, barLegY + 9);
  doc.text("Ld (IS 456): 40d = 640mm min", gbX, barLegY + 13.5);
  doc.text("Cover: 25mm clear  (IS 456 Cl.26.4)", gbX, barLegY + 18);

  // Soil investigation note
  p8y = fdY + fdH + 18;
  dRect(doc, M, p8y, CW, 32, lighten(C.amber, 0.88), C.amber, 0.3);
  setFont(doc, 7, "bold", C.amber);
  doc.text("SOIL INVESTIGATION REQUIREMENTS", M + 3, p8y + 5.5);
  setFont(doc, 6, "normal", C.dark);
  const soilNotes = [
    `• Soil Type Assumed: ${soilData?.label ?? "Medium hard soil — verify before construction"}`,
    `• Safe Bearing Capacity: ${soilData?.bearing ?? "100–150 kN/m²"} — confirm with BIS bore hole / plate load test`,
    `• Foundation Depth: ${soilData?.depth ?? "Minimum 1.5m below FGL"} (below zone of seasonal moisture variation)`,
    `• Foundation Type: ${soilData?.foundation ?? "Isolated RCC column footing"}`,
    `• NOTE: Engage a Geotechnical Engineer for Soil Investigation Report (SIR) before finalising foundation design.`,
    `• ${soilData?.warnings?.[0] ?? "Avoid construction during monsoon unless proper dewatering is arranged."}`,
  ];
  soilNotes.forEach((n, i) => doc.text(n, M + 3, p8y + 11 + i * 3.6, { maxWidth: CW - 5 }));

  p8y += 38;
  let sy3 = sectionHeading(doc, M, p8y, "GENERAL STRUCTURAL NOTES  |  NBC 2016  |  IS 456:2000  |  IS 1893:2016");
  const genNotes = [
    "All reinforcement to be Fe415 grade (HYSD bars) conforming to IS 1786:2008. Store above ground on racks.",
    "Concrete mix: M20 for all structural members (columns, beams, slabs, footings). Water-cement ratio ≤ 0.45.",
    "Formwork to be designed for 150% of calculated live load. Props to remain for minimum 14 days (slabs) / 28 days (beams).",
    "All construction joints to be at mid-span of beams and at ¹⁄₃ and ²⁄₃ span of slabs. Key groove (25mm) at joints.",
    "Seismic detailing as per IS 13920:2016 — ductile design mandatory for all frame elements in Zone III and above.",
    "Lateral stability: Bracing and shear walls to be designed for wind (IS 875 Part 3) and seismic (IS 1893) loads.",
  ];
  setFont(doc, 5.8, "normal", C.dark);
  genNotes.forEach((n, i) => {
    const rY = sy3 + i * 5.0;
    if (rY < PH - TB - 5) {
      dRect(doc, M, rY, CW, 5, i % 2 === 0 ? C.light : C.white);
      doc.text(`${i + 1}. ${n}`, M + 2, rY + 3.5, { maxWidth: CW - 4 });
    }
  });

  titleBlock(doc, PW, PH, "Foundation Plan & Section Details", "S-002", "08/12", template, dateStr);

  // ═══ PAGE 9: ELECTRICAL LAYOUT ════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "ELECTRICAL LAYOUT & LOAD SCHEDULE  |  DWG E-001  |  IS 732 | NBC 2016");
  pageBorder(doc, PW, PH, TB);

  const el_TOP2 = 16, el_H2 = 88, el_W2 = CW - 22;
  const elScaleX2 = el_W2 / template.plotWidth, elScaleY2 = el_H2 / template.plotLength;
  const elScale2 = Math.min(elScaleX2, elScaleY2) * 0.88;
  const elW2 = template.plotWidth * elScale2, elH2 = template.plotLength * elScale2;
  const elLeft2 = M + 6, elTop2 = el_TOP2 + 4;

  dRect(doc, elLeft2, elTop2, elW2, elH2, [253, 252, 238], C.wallLine, LW.outline);

  template.rooms.forEach(room => {
    const rx = elLeft2 + room.x * elScale2, ry = elTop2 + room.y * elScale2;
    const rw = room.width * elScale2, rh = room.length * elScale2;
    if (rw < 1 || rh < 1) return;
    dRect(doc, rx, ry, rw, rh, isWetRoom(room.name) ? [248, 252, 240] : [252, 252, 242],
          hexToRgb(room.color ?? "#94a3b8"), LW.hatch);
    setFont(doc, 4, "normal", C.gray);
    doc.text(room.name, rx + rw / 2, ry + rh / 2, { align: "center", maxWidth: rw - 1 });
  });

  // DB (main distribution board)
  const dbX2 = elLeft2 + elW2 * 0.05, dbY2 = elTop2 + elH2 * 0.22;
  dRect(doc, dbX2, dbY2, 7, 9, C.elec, C.dark, LW.visible);
  setFont(doc, 4.5, "bold", C.white); doc.text("MDB", dbX2 + 3.5, dbY2 + 6, { align: "center" });
  setFont(doc, 3.8, "normal", C.gray); doc.text("Main DB", dbX2, dbY2 + 11.5);

  // Solar PV zone
  dRect(doc, elLeft2 + elW2 * 0.48, elTop2 + 1.5, elW2 * 0.46, elH2 * 0.18, [255, 252, 200], C.elec, LW.thin);
  doc.setLineDashPattern([1.5, 1], 0);
  for (let p = 0; p < 5; p++) {
    for (let py = 0; py < 3; py++) {
      const px = elLeft2 + elW2 * 0.49 + p * (elW2 * 0.085);
      dRect(doc, px, elTop2 + 2.5 + py * 4.2, elW2 * 0.075, 3.5, [255, 248, 160], C.elec, LW.hatch);
    }
  }
  doc.setLineDashPattern([], 0);
  setFont(doc, 5, "bold", C.elec);
  doc.text("SOLAR PV ZONE", elLeft2 + elW2 * 0.71, elTop2 + elH2 * 0.09, { align: "center" });
  setFont(doc, 4, "normal", C.elec);
  doc.text(analysisData?.mepReport?.electrical?.solarPotential ?? "~3–4 kWp potential", elLeft2 + elW2 * 0.71, elTop2 + elH2 * 0.09 + 3.5, { align: "center" });

  // Electrical points in rooms
  template.rooms.forEach((room) => {
    const rx = elLeft2 + room.x * elScale2;
    const ry = elTop2 + room.y * elScale2;
    const rw = room.width * elScale2, rh = room.length * elScale2;
    if (rw < 5 || rh < 5) return;

    // Light point (filled circle)
    dCircle(doc, rx + rw * 0.5, ry + 3, 1.3, C.amber, C.amber);
    // Power points (x2)
    dCircle(doc, rx + rw * 0.2, ry + rh * 0.5, 1.1, C.elec);
    dCircle(doc, rx + rw * 0.8, ry + rh * 0.5, 1.1, C.elec);
    // Fan (for large rooms)
    if (rw > 14 && rh > 14) {
      setDraw(doc, C.gray, LW.visible);
      doc.circle(rx + rw / 2, ry + rh / 2, 2.2, "S");
      doc.line(rx + rw / 2 - 2.2, ry + rh / 2, rx + rw / 2 + 2.2, ry + rh / 2);
      doc.line(rx + rw / 2, ry + rh / 2 - 2.2, rx + rw / 2, ry + rh / 2 + 2.2);
    }
    // AC unit (bedrooms / living)
    if (room.name.toLowerCase().includes("bed") || isLiving(room.name)) {
      dRect(doc, rx + rw - 5.5, ry + 1, 5, 2, C.primary, C.dark, LW.hatch);
      setFont(doc, 3.5, "bold", C.white); doc.text("AC", rx + rw - 3, ry + 2.5, { align: "center" });
    }

    // Wire runs (dashed to DB)
    setDraw(doc, C.elec, LW.hatch);
    doc.setLineDashPattern([2, 1.5], 0);
    doc.line(rx + rw * 0.5, ry + 3, dbX2 + 3.5, dbY2 + 4.5);
    doc.setLineDashPattern([], 0);
  });

  dRect(doc, elLeft2, elTop2, elW2, elH2, undefined, C.wallLine, LW.outline);

  // Legend
  const llY2 = elTop2 + elH2 + 8;
  setFont(doc, 6, "bold", C.dark); doc.text("ELECTRICAL LEGEND:", elLeft2, llY2);
  const elLeg = [
    { sym: "●", col: C.amber as RGB, lbl: "Light point" },
    { sym: "●", col: C.elec  as RGB, lbl: "Power socket (5A/15A)" },
    { sym: "○", col: C.gray  as RGB, lbl: "Ceiling fan" },
    { sym: "■", col: C.primary as RGB, lbl: "AC indoor unit" },
    { sym: "■", col: C.elec  as RGB, lbl: "Distribution Board" },
    { sym: "▓", col: [200, 195, 50] as RGB, lbl: "Solar PV zone" },
  ];
  elLeg.forEach((li, i) => {
    const lx = elLeft2 + i * 32;
    if (lx + 30 > M + CW) return;
    doc.setTextColor(...li.col); doc.setFontSize(8); doc.text(li.sym, lx, llY2 + 5.5);
    setFont(doc, 5, "normal", C.dark); doc.text(li.lbl, lx + 4.5, llY2 + 6);
  });

  // Load schedule
  let lsY2 = llY2 + 13;
  lsY2 = sectionHeading(doc, M, lsY2, "ELECTRICAL LOAD SCHEDULE & SPECIFICATIONS  |  IS 732 | NBC 2016 | ECBC 2017");
  const elec = analysisData?.mepReport?.electrical;
  const loadItems2: [string, string][] = [
    ["Estimated Connected Load",  elec?.connectedLoad   ?? `${Math.round(area / 100 + 4)} kW (estimated from floor area)  |  Verify with precise room-by-room load calc`],
    ["Service Entrance",          elec?.serviceEntrance ?? "3-Phase, 415V±6%, 50Hz±3% | 32A main MCB (RCCB 100mA at incomer)"],
    ["Main DB (MDB)",             "1 MDB at service entrance | Sub-DB per floor | 4-way to 12-way, TP+N MCB"],
    ["Safety Devices",            "RCCB 30mA for all wet areas / outdoor | 100mA whole-building | Metal-clad DB (IS 8623)"],
    ["Circuit Schedule",          elec?.circuits?.slice(0, 2).join(" | ") ?? "Lighting: 6A MCB | Power: 16A MCB | AC: 20A MCB (dedicated) | HVAC: 20A MCB"],
    ["Solar PV",                  elec?.solarPotential ?? "3–4 kWp rooftop PV | Grid-tied inverter | Net metering as per SERC policy"],
    ["Earthing (IS 3043)",        elec?.earthingType   ?? "GI pipe earthing 40mm dia × 3m | Separate earth pit per DB | < 1Ω resistance"],
    ["Wiring Standard",           "FR-LSH copper conductor in MS conduit (25mm dia min) | 2.5 sq.mm lighting | 4 sq.mm power | 6 sq.mm AC"],
    ["Metering",                  "Smart digital meter (utility) + sub-meter per floor | Energy monitoring — Modbus protocol"],
    ["Energy Code",               "ECBC 2017: LPD ≤ 7 W/m² (residential) | LED fixtures only | 5-star AC rating (BEE mandatory)"],
  ];
  loadItems2.forEach(([k, v], i) => {
    const rY = lsY2 + i * 5.5;
    if (rY > PH - TB - 5) return;
    dRect(doc, M, rY, CW, 5.5, i % 2 === 0 ? C.light : C.white);
    setFont(doc, 5.8, "bold", C.gray); doc.text(k + ":", M + 1, rY + 3.8, { maxWidth: 52 });
    setFont(doc, 5.8, "normal", C.dark); doc.text(v, M + 54, rY + 3.8, { maxWidth: CW - 55 });
  });

  titleBlock(doc, PW, PH, "Electrical Layout & Load Schedule", "E-001", "09/12", template, dateStr);

  // ═══ PAGE 10: PLUMBING LAYOUT ══════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "PLUMBING LAYOUT — WATER SUPPLY & DRAINAGE  |  DWG P-001  |  IS 1172 | IS 2470");
  pageBorder(doc, PW, PH, TB);

  const pl_TOP2 = 16, pl_H2 = 92, pl_W2 = CW - 22;
  const plScaleX2 = pl_W2 / template.plotWidth, plScaleY2 = pl_H2 / template.plotLength;
  const plScale2 = Math.min(plScaleX2, plScaleY2) * 0.88;
  const plW2 = template.plotWidth * plScale2, plH2 = template.plotLength * plScale2;
  const plLeft2 = M + 6, plTop2 = pl_TOP2 + 4;

  dRect(doc, plLeft2, plTop2, plW2, plH2, [238, 252, 255], C.wallLine, LW.outline);

  template.rooms.forEach(room => {
    const rx = plLeft2 + room.x * plScale2, ry = plTop2 + room.y * plScale2;
    const rw = room.width * plScale2, rh = room.length * plScale2;
    if (rw < 1 || rh < 1) return;
    dRect(doc, rx, ry, rw, rh, isWetRoom(room.name) ? [220, 248, 255] : [245, 252, 255],
          hexToRgb(room.color ?? "#94a3b8"), LW.hatch);
    setFont(doc, 4, "normal", C.gray);
    doc.text(room.name, rx + rw / 2, ry + rh / 2, { align: "center", maxWidth: rw - 1 });
  });

  // UG sump (NE corner per Vastu)
  const sumpX2 = plLeft2 + plW2 * 0.82, sumpY2 = plTop2 + plH2 * 0.06;
  dRect(doc, sumpX2 - 6, sumpY2, 14, 11, [195, 238, 255], C.plumb, LW.visible);
  setFont(doc, 4.5, "bold", C.plumb);
  doc.text("UG SUMP", sumpX2 + 1, sumpY2 + 4.5, { align: "center" });
  const plumbR = analysisData?.mepReport?.plumbing;
  setFont(doc, 3.8, "normal", C.plumb);
  doc.text(plumbR?.groundSump ?? "5,000L", sumpX2 + 1, sumpY2 + 8, { align: "center" });
  // Sump depth annotation
  setFont(doc, 3.5, "italic", C.gray);
  doc.text("M20 RCC walls +\nwaterproofing", sumpX2 - 6, sumpY2 + 13);

  // OHT (SW/NW per design)
  const ohtX2 = plLeft2 + plW2 * 0.04, ohtY2 = plTop2 + plH2 * 0.04;
  dRect(doc, ohtX2, ohtY2, 11, 9, [178, 218, 255], C.primary, LW.visible);
  setFont(doc, 4.5, "bold", C.primary);
  doc.text("OHT", ohtX2 + 5.5, ohtY2 + 4.5, { align: "center" });
  setFont(doc, 3.8, "normal", C.primary);
  doc.text(plumbR?.storageTank ?? "2,000L", ohtX2 + 5.5, ohtY2 + 8, { align: "center" });
  setFont(doc, 3.5, "italic", C.gray);
  doc.text("Overhead RCC tank\non MS frame", ohtX2, ohtY2 + 12);

  // Water supply risers / distribution (blue dashed)
  const mainPipeX2 = plLeft2 + plW2 * 0.14;
  setDraw(doc, C.primary, LW.thin);
  doc.setLineDashPattern([3, 2], 0);
  doc.line(mainPipeX2, plTop2 + 2, mainPipeX2, plTop2 + plH2);
  doc.line(mainPipeX2, plTop2 + plH2 * 0.28, plLeft2 + plW2 * 0.92, plTop2 + plH2 * 0.28);
  doc.setLineDashPattern([], 0);
  setFont(doc, 4, "italic", C.primary);
  doc.text("Cold water supply (CPVC 25mm)", mainPipeX2 + 1, plTop2 + plH2 * 0.15);

  // Hot water indication
  setDraw(doc, [200, 70, 50], LW.thin);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.line(mainPipeX2 + 2, plTop2 + plH2 * 0.35, plLeft2 + plW2 * 0.8, plTop2 + plH2 * 0.35);
  doc.setLineDashPattern([], 0);
  setFont(doc, 4, "italic", [200, 70, 50]);
  doc.text("Hot water supply (SWH/geyser)", mainPipeX2 + 2, plTop2 + plH2 * 0.35 - 1.5);

  // Drainage (brown solid)
  const drCol: RGB = [130, 80, 35];
  setDraw(doc, drCol, LW.visible);
  const drainX2 = plLeft2 + plW2 * 0.5, drainY2 = plTop2 + plH2 * 0.65;
  doc.line(plLeft2 + plW2 * 0.05, drainY2, drainX2, drainY2);
  doc.line(drainX2, drainY2, drainX2, plTop2 + plH2);
  setFont(doc, 4, "italic", drCol);
  doc.text("Soil & waste pipe (CPVC 110mm, 1:40 slope)", drainX2 + 2, drainY2 - 1.5);

  // STP/Septic
  dRect(doc, plLeft2 + plW2 * 0.38 - 6, plTop2 + plH2 - 12, 18, 12,
        [200, 178, 155], drCol, LW.visible);
  setFont(doc, 4.5, "bold", drCol);
  doc.text("SEPTIC/STP", plLeft2 + plW2 * 0.38 + 3, plTop2 + plH2 - 5, { align: "center" });
  setFont(doc, 3.5, "normal", C.dark);
  doc.text(plumbR?.sanitationType ?? "2-chamber septic\n(IS 2470 Pt.2)", plLeft2 + plW2 * 0.38 + 3, plTop2 + plH2 - 2, { align: "center" });

  // Wet room markers
  template.rooms.forEach(room => {
    if (!isWetRoom(room.name)) return;
    const rx = plLeft2 + room.x * plScale2, ry = plTop2 + room.y * plScale2;
    const rw = room.width * plScale2, rh = room.length * plScale2;
    if (rw < 4 || rh < 4) return;
    dRect(doc, rx + 1, ry + 1, rw - 2, rh - 2, undefined, C.plumb, LW.thin);
    setFont(doc, 4, "bold", C.plumb);
    doc.text("WET", rx + rw / 2, ry + rh - 3, { align: "center" });
    // Floor drain
    dCircle(doc, rx + rw * 0.5, ry + rh * 0.8, 1.2, drCol, drCol);
    // Water supply tee
    dCircle(doc, rx + rw * 0.2, ry + rh * 0.25, 1, C.primary, C.primary);
  });

  dRect(doc, plLeft2, plTop2, plW2, plH2, undefined, C.wallLine, LW.outline);

  // Plumbing legend
  const plLegY2 = plTop2 + plH2 + 8;
  setFont(doc, 6, "bold", C.dark); doc.text("PLUMBING LEGEND:", plLeft2, plLegY2);
  setDraw(doc, C.primary, LW.thin);
  doc.setLineDashPattern([3, 2], 0);
  doc.line(plLeft2 + 34, plLegY2 + 1, plLeft2 + 46, plLegY2 + 1);
  doc.setLineDashPattern([], 0);
  setFont(doc, 5, "normal", C.dark); doc.text("Cold water supply", plLeft2 + 48, plLegY2 + 2.5);
  setDraw(doc, [200, 70, 50], LW.thin);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.line(plLeft2 + 82, plLegY2 + 1, plLeft2 + 94, plLegY2 + 1);
  doc.setLineDashPattern([], 0);
  doc.text("Hot water", plLeft2 + 96, plLegY2 + 2.5);
  setDraw(doc, drCol, LW.visible);
  doc.line(plLeft2 + 116, plLegY2 + 1, plLeft2 + 128, plLegY2 + 1);
  doc.text("Soil/waste pipe", plLeft2 + 130, plLegY2 + 2.5);

  // Plumbing schedule
  let plSchedY2 = plLegY2 + 10;
  plSchedY2 = sectionHeading(doc, M, plSchedY2, "PLUMBING SPECIFICATIONS  |  IS 1172 | IS 2470 | IS 3114 | IS 12183");
  const plumbSpecs2: [string, string][] = [
    ["Daily Water Demand",      plumbR?.waterDemand    ?? `${Math.round(area / 10 + 100)} L/day  (IS 1172: 135 L/person/day, 5 persons assumed)`],
    ["Overhead Tank (OHT)",     plumbR?.storageTank    ?? `${Math.round(area / 8 + 500)} L  |  ${template.plotWidth >= 40 ? "Twin tanks" : "Single tank"}  |  Ferrocement or MDPE  |  On isolated RCC slab`],
    ["Underground Sump (UGS)",  plumbR?.groundSump     ?? `${Math.round(area / 4 + 2000)} L  |  M20 RCC walls 150mm  |  APP waterproofing  |  2.0m depth`],
    ["Soil Pipe (WC)",          "110mm CPVC/uPVC SWR  |  Slope: 1:40  |  2 & 4-way junctions  |  P-trap: 75mm water seal"],
    ["Waste Pipe (basin/tub)",  "50mm / 75mm CPVC  |  Slope: 1:25  |  Bottle trap: 50mm  |  Floor trap: 75mm C.I."],
    ["Water Supply Pipe",       "25mm CPVC main  |  15mm CPVC branch (IS 12235)  |  Min. pressure: 0.5 bar at top-floor fixtures"],
    ["Sanitation Type",         plumbR?.sanitationType ?? (area > 2000 ? "Package STP (IS 2470 Pt 1) — MBR type" : "2-chamber septic tank (IS 2470 Pt 2) + soak pit")],
    ["Rainwater Harvesting",    `Roof area ~${Math.round(template.plotWidth * template.plotLength * 0.55)} sqft  |  Recharge pit: ${Math.round(template.plotWidth * template.plotLength * 0.55 * 0.7 * 0.075 * 1000)} L/year  |  Mandatory NBC 2016 Cl.10`],
    ["Solar Water Heater",      `ETC 200 L/day recommended  |  South-facing slope  |  Saves ~30% electricity per NBC Energy Chapter`],
    ["Pumping",                 "Submersible 0.5 HP (borewell → UGS)  |  Pressure pump 0.5 HP (UGS → OHT)  |  Float valve control"],
  ];
  plumbSpecs2.forEach(([k, v], i) => {
    const rY = plSchedY2 + i * 5.5;
    if (rY > PH - TB - 5) return;
    dRect(doc, M, rY, CW, 5.5, i % 2 === 0 ? C.light : C.white);
    setFont(doc, 5.8, "bold", C.gray); doc.text(k + ":", M + 1, rY + 3.8, { maxWidth: 50 });
    setFont(doc, 5.8, "normal", C.dark); doc.text(v, M + 52, rY + 3.8, { maxWidth: CW - 53 });
  });

  titleBlock(doc, PW, PH, "Plumbing Layout — Water Supply & Drainage", "P-001", "10/12", template, dateStr);

  // ═══ PAGE 11: HVAC / AC LAYOUT ════════════════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "HVAC / AC LAYOUT & PASSIVE DESIGN STRATEGY  |  DWG M-001  |  ECBC 2017");
  pageBorder(doc, PW, PH, TB);

  const ac_TOP2 = 16, ac_H2 = 82, ac_W2 = CW - 22;
  const acScaleX2 = ac_W2 / template.plotWidth, acScaleY2 = ac_H2 / template.plotLength;
  const acScale2 = Math.min(acScaleX2, acScaleY2) * 0.88;
  const acW2 = template.plotWidth * acScale2, acH2 = template.plotLength * acScale2;
  const acLeft2 = M + 6, acTop2 = ac_TOP2 + 4;

  dRect(doc, acLeft2, acTop2, acW2, acH2, [238, 246, 255], C.wallLine, LW.outline);

  template.rooms.forEach(room => {
    const rx = acLeft2 + room.x * acScale2, ry = acTop2 + room.y * acScale2;
    const rw = room.width * acScale2, rh = room.length * acScale2;
    if (rw < 1 || rh < 1) return;
    dRect(doc, rx, ry, rw, rh, isWetRoom(room.name) ? [240, 252, 255] : [244, 248, 255],
          hexToRgb(room.color ?? "#94a3b8"), LW.hatch);
    setFont(doc, 4, "normal", C.gray);
    doc.text(room.name, rx + rw / 2, ry + rh / 2, { align: "center", maxWidth: rw - 1 });

    if (room.name.toLowerCase().includes("bed") || isLiving(room.name) || room.name.toLowerCase().includes("hall")) {
      dRect(doc, rx + rw * 0.04, ry + 1, rw * 0.92, 3, C.primary, C.dark, LW.thin);
      setFont(doc, 3.5, "bold", C.white); doc.text("SPLIT AC (IDU)", rx + rw / 2, ry + 3, { align: "center" });
    }

    if (isWetRoom(room.name) || isKitchen(room.name)) {
      dCircle(doc, rx + rw - 3, ry + rh - 3, 2, [175, 175, 215], [90, 90, 180], LW.thin);
      setFont(doc, 3.5, "bold", [80, 80, 170]); doc.text("EX", rx + rw - 3, ry + rh - 1.5, { align: "center" });
    }
  });

  // ODUs on terrace
  [0.04, 0.18].forEach(px => {
    dRect(doc, acLeft2 + acW2 * px, acTop2 + acH2 * 0.04, 9, 7, [175, 198, 218], C.dark, LW.visible);
    setFont(doc, 4, "bold", C.dark);
    doc.text("ODU", acLeft2 + acW2 * px + 4.5, acTop2 + acH2 * 0.04 + 4.5, { align: "center" });
  });
  setFont(doc, 4, "italic", C.gray);
  doc.text("Outdoor Units (ODU) — on terrace with vibration isolators & MS frame", acLeft2, acTop2 + acH2 * 0.04 + 10);

  // Prevailing wind arrow
  setDraw(doc, C.primary, LW.thin);
  doc.line(acLeft2 + acW2 * 0.82, acTop2 + acH2 * 0.52, acLeft2 + acW2 * 0.94, acTop2 + acH2 * 0.52);
  doc.triangle(acLeft2 + acW2 * 0.94, acTop2 + acH2 * 0.52, acLeft2 + acW2 * 0.92, acTop2 + acH2 * 0.52 - 1.8, acLeft2 + acW2 * 0.92, acTop2 + acH2 * 0.52 + 1.8, "F");
  setFont(doc, 4.5, "bold", C.primary); doc.text("Prevailing Wind →", acLeft2 + acW2 * 0.79, acTop2 + acH2 * 0.50);

  dRect(doc, acLeft2, acTop2, acW2, acH2, undefined, C.wallLine, LW.outline);

  let hvacY2 = acTop2 + acH2 + 10;
  hvacY2 = sectionHeading(doc, M, hvacY2, "HVAC / THERMAL COMFORT SPECIFICATIONS  |  ECBC 2017  |  BEE Star Rating  |  NBC Part 8");
  const hvac = analysisData?.mepReport?.hvac;
  const hvacSpecs2: [string, string][] = [
    ["Total Cooling Load",    hvac?.coolingLoad ?? `${Math.ceil(area / 550)} TR (ton of refrigeration) — Verify with ASHRAE Manual J room-by-room calc`],
    ["AC Equipment",          "Split AC per conditioned room | Min. 5-star BEE rating | Inverter compressor | R-32 refrigerant"],
    ["Refrigerant Piping",    "Copper suction line (12mm) + liquid line (6mm) | Closed-cell 25mm insulation | Slope towards ODU"],
    ["Condensate Drain",      "PVC 32mm pipe sloped at 1:50 to nearest gully trap | No loop — free-flow drain"],
    ["Passive Strategy 1",    hvac?.passiveStrategies?.[0] ?? `Cross ventilation — windows on opposite walls (N-S axis preferred for ${geoData?.climate ?? "warm climate"})`],
    ["Passive Strategy 2",    hvac?.passiveStrategies?.[1] ?? "Chajjas/sunshades: 600mm on E/W, 450mm S; reduces solar gain by 30% (ECBC)"],
    ["Passive Strategy 3",    hvac?.passiveStrategies?.[2] ?? "AAC block or cavity wall construction for thermal mass | Terrace garden / reflective roof coating"],
    ["Ventilation (NBC)",     hvac?.ventilationNote ?? "Min 10% floor area as window opening (NBC Part 8) | Kitchen: 30 ACH exhaust | Toilets: 10 ACH exhaust"],
    ["ECBC Compliance",       "U-value walls ≤ 0.44 W/m²K | Roof ≤ 0.33 W/m²K | Glazing ≤ 2.0 W/m²K | SHGC ≤ 0.25 | LPD ≤ 7 W/m²"],
    ["Ventilation Schedule",  "Kitchen exhaust: 150mm dia duct, CFM=30×floor area | Toilet exhaust: 100mm PVC duct, 10–15 ACH | Motorised damper"],
  ];
  hvacSpecs2.forEach(([k, v], i) => {
    const rY = hvacY2 + i * 5.5;
    if (rY > PH - TB - 5) return;
    dRect(doc, M, rY, CW, 5.5, i % 2 === 0 ? C.light : C.white);
    setFont(doc, 5.8, "bold", C.gray); doc.text(k + ":", M + 1, rY + 3.8, { maxWidth: 48 });
    setFont(doc, 5.8, "normal", C.dark); doc.text(v, M + 50, rY + 3.8, { maxWidth: CW - 51 });
  });

  titleBlock(doc, PW, PH, "HVAC / AC Layout & Passive Design Strategy", "M-001", "11/12", template, dateStr);

  // ═══ PAGE 12: BOQ SUMMARY + GENERAL NOTES ═════════════════════════════

  doc.addPage();
  pageHeader(doc, PW, "BILL OF QUANTITIES (BOQ) SUMMARY & GENERAL NOTES  |  DWG G-001");
  pageBorder(doc, PW, PH, TB);

  let g = 16;
  g = sectionHeading(doc, M, g, "BILL OF QUANTITIES — SUMMARY  (2024–25 INDIAN MARKET RATES)");

  const boq = analysisData?.boqSummary;
  const builtUpArea = boq?.builtUpAreaSqFt ?? Math.round(area * 0.72);
  const costRange = boq?.estimatedCostRange ?? `₹${Math.round(builtUpArea * 1600 / 100000)}–₹${Math.round(builtUpArea * 2400 / 100000)} lakh`;

  const projCols: [string, string][] = [
    ["Plot Area",      `${area.toLocaleString()} sqft / ${(area * 0.0929).toFixed(0)} m²`],
    ["Built-up Area",  `${builtUpArea.toLocaleString()} sqft / ${(builtUpArea * 0.0929).toFixed(0)} m²`],
    ["No. of Floors",  template.plotLength >= 40 ? "G + 1 (G+1)" : "Ground Floor only"],
    ["Grade",          template.style.includes("luxury") ? "Luxury" : template.style.includes("haveli") || template.style.includes("traditional") ? "Premium" : "Standard"],
    ["Region",         geoData?.region ?? "India"],
    ["Cost Range",     costRange],
  ];
  const pcW = CW / projCols.length;
  dRect(doc, M, g, CW, 13, C.light, C.primary, 0.4);
  projCols.forEach(([k, v], i) => {
    const px = M + i * pcW;
    if (i > 0) dLine(doc, px, g, px, g + 13, C.gray, 0.15);
    setFont(doc, 5, "bold", C.gray); doc.text(k, px + 1, g + 4.5);
    setFont(doc, 6.5, "bold", C.dark); doc.text(v, px + 1, g + 10, { maxWidth: pcW - 2 });
  });
  g += 16;

  // BOQ table
  const majorItems = boq?.majorItems ?? [
    { item: "Earthwork, Excavation & Disposal", quantity: `${Math.round(builtUpArea * 0.08)} cum`, rate: "₹450/cum", amount: `₹${Math.round(builtUpArea * 0.08 * 450 / 100000).toFixed(1)}L` },
    { item: "PCC M15 — foundation bed & plinth filling", quantity: `${Math.round(builtUpArea * 0.04)} cum`, rate: "₹4,500/cum", amount: `₹${Math.round(builtUpArea * 0.04 * 4500 / 100000).toFixed(1)}L` },
    { item: "RCC M20 — columns, beams, slabs (Fe415)", quantity: `${Math.round(builtUpArea * 0.06)} cum`, rate: "₹12,000/cum", amount: `₹${Math.round(builtUpArea * 0.06 * 12000 / 100000).toFixed(1)}L` },
    { item: "Fly-ash Brick Masonry (230mm wall, CM 1:6)", quantity: `${Math.round(builtUpArea * 1.25)} sqft`, rate: "₹75/sqft", amount: `₹${Math.round(builtUpArea * 1.25 * 75 / 100000).toFixed(1)}L` },
    { item: "Plastering — 12mm internal (CM 1:6) + 6mm skim", quantity: `${Math.round(builtUpArea * 2.2)} sqft`, rate: "₹40/sqft", amount: `₹${Math.round(builtUpArea * 2.2 * 40 / 100000).toFixed(1)}L` },
    { item: "Flooring — Vitrified tiles (GF) / wooden laminate (FF)", quantity: `${builtUpArea.toLocaleString()} sqft`, rate: "₹85/sqft avg", amount: `₹${Math.round(builtUpArea * 85 / 100000).toFixed(1)}L` },
    { item: "Doors & Windows — WPC/hardwood doors, uPVC windows", quantity: `${Math.round(template.rooms.length * 1.5)} sets`, rate: "₹25,000/set avg", amount: `₹${Math.round(template.rooms.length * 1.5 * 25000 / 100000).toFixed(1)}L` },
    { item: "Electrical — wiring, DB, fixtures, switches (IS 732)", quantity: `${builtUpArea.toLocaleString()} sqft`, rate: "₹120/sqft", amount: `₹${Math.round(builtUpArea * 120 / 100000).toFixed(1)}L` },
    { item: "Plumbing — supply, drainage, UGS, OHT, fixtures", quantity: `${builtUpArea.toLocaleString()} sqft`, rate: "₹90/sqft", amount: `₹${Math.round(builtUpArea * 90 / 100000).toFixed(1)}L` },
    { item: "Painting — exterior (2-coat Weathershield) + interior", quantity: `${Math.round(builtUpArea * 4.5)} sqft`, rate: "₹22/sqft", amount: `₹${Math.round(builtUpArea * 4.5 * 22 / 100000).toFixed(1)}L` },
    { item: "HVAC / AC — split units, copper piping, ODU platform", quantity: `${Math.ceil(area / 600)} TR`, rate: "₹60,000/TR installed", amount: `₹${Math.round(Math.ceil(area / 600) * 60000 / 100000).toFixed(1)}L` },
    { item: "Compound wall — 230mm brick, 1.8m ht, plaster + gate", quantity: `${Math.round((template.plotWidth + template.plotLength) * 2)} RFT`, rate: "₹850/rft", amount: `₹${Math.round((template.plotWidth + template.plotLength) * 2 * 850 / 100000).toFixed(1)}L` },
    { item: "Miscellaneous / Contingency (5%)", quantity: "Lumpsum", rate: "—", amount: `₹${Math.round(builtUpArea * 0.05 * 1800 / 100000).toFixed(1)}L` },
  ];

  // Table header
  dRect(doc, M, g, CW, 6.5, C.dark);
  setFont(doc, 5.8, "bold", C.white);
  doc.text("S.No.", M + 1, g + 4.5);
  doc.text("DESCRIPTION OF WORK", M + 12, g + 4.5);
  doc.text("QTY", M + 115, g + 4.5);
  doc.text("RATE", M + 135, g + 4.5);
  doc.text("AMOUNT", M + 158, g + 4.5);
  g += 6.5;

  let grandTotal = 0;
  majorItems.forEach((item, i) => {
    const rh2 = 5.5;
    if (g + rh2 > PH - TB - 30) return;
    dRect(doc, M, g, CW, rh2, i % 2 === 0 ? C.light : C.white);
    setFont(doc, 5.8, "normal", C.dark);
    doc.text(String(i + 1), M + 3, g + 3.8, { align: "center" });
    doc.text(item.item, M + 12, g + 3.8, { maxWidth: 100 });
    doc.text(item.quantity, M + 115, g + 3.8, { maxWidth: 18 });
    doc.text(item.rate, M + 135, g + 3.8, { maxWidth: 22 });
    setFont(doc, 5.8, "bold", C.dark);
    doc.text(item.amount, M + 158, g + 3.8);
    g += rh2;
  });

  // Grand total row
  if (g < PH - TB - 20) {
    dRect(doc, M, g, CW, 8, C.primary);
    setFont(doc, 7, "bold", C.white);
    doc.text("ESTIMATED TOTAL CONSTRUCTION COST (APPROX.)", M + 12, g + 5);
    doc.text(costRange, M + 158, g + 5);
    g += 12;
  }

  // General Notes
  if (g < PH - TB - 50) {
    g = sectionHeading(doc, M, g, "GENERAL NOTES, STANDARDS & DISCLAIMERS");
    const gnotes = [
      "1. Rates are 2024–25 all-India average. Actual cost varies ±20–30% by location, specification grade, and market conditions.",
      "2. All structural drawings (foundations, columns, beams, slabs) MUST be signed and stamped by a licensed Structural Engineer (RCC Design).",
      "3. Electrical drawings MUST be approved by a licensed Electrical Engineer and submitted to the local Electrical Inspector (IE Rules 1956).",
      "4. Plumbing drawings to comply with local body (ULB/municipality) norms. Septic tank / STP as per CPHEEO Manual & IS 2470.",
      "5. Building plan approval mandatory from concerned Authority (Gram Panchayat / Town Panchayat / ULB) before commencement of work.",
      "6. Vastu Shastra recommendations in this report are indicative; structural requirements take precedence over Vastu directives.",
      "7. Energy Code: ECBC 2017 compliance is mandatory for buildings > 500 m² in most states. Verify with local SERC / DISCOM.",
      "8. Maintain all structural drawings, soil investigation report, mix design reports, test certificates at site for inspection by authorities.",
      "9. All dimensions in drawings are finished/clear dimensions unless noted as Overall (which includes wall thicknesses).",
      "10. DISCLAIMER: These are AI-generated reference drawings only. They are NOT certified for submission to any local authority or for construction use without review and stamping by licensed professionals under applicable Indian Acts.",
    ];
    setFont(doc, 5.8, "normal", C.dark);
    gnotes.forEach((n, i) => {
      const nY = g + i * 4.8;
      if (nY < PH - TB - 3) {
        dRect(doc, M, nY - 0.5, CW, 4.5, i % 2 === 0 ? C.light : C.white);
        if (i === gnotes.length - 1) {
          setFont(doc, 5.8, "bold", C.accent);
        }
        doc.text(n, M + 2, nY + 3.2, { maxWidth: CW - 4 });
      }
    });
  }

  titleBlock(doc, PW, PH, "Bill of Quantities & General Notes", "G-001", "12/12", template, dateStr);

  // ── Save / open PDF ──────────────────────────────────────────────────
  doc.save("ArchAI_Complete_Drawing_Set.pdf");
}

// Retained for backward compatibility
function _noop(..._args: unknown[]) { /* retained */ }
void _noop;
