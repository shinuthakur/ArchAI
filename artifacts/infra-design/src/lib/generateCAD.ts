/**
 * ArchAI — project-specific CAD concept report generator.
 * The sheet hierarchy and schedules use drafting cues from the user-supplied
 * civil-engineering drawing chapter (pp. 1–5, 67 and 72); no code compliance
 * or engineering design is implied.
 */
import jsPDF from "jspdf";
import { drawConceptElevations, drawRoofStudy, drawRoomDiagram, drawSectionDiagram, drawServiceStudy, drawSewageFlow, drawStructuralGridStudy, drawStructuralSection } from "./cadGraphics";

export type CADProjectContext = {
  sitePlanning: string;
  floorLevels: string;
  openings: string;
  facade: string;
  structure: string;
  foundation: string;
  electrical: string;
  plumbing: string;
  sewage: string;
  roof: string;
};

const supplied = (value?: string) => value?.trim() ? `Provided: ${value.trim().slice(0, 180)}` : "";

type Room = {
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  height?: number;
  color?: string;
};

type InfraElement = { description: string };

export interface PlotScan {
  plotShape?: string;
  roadSidesImageRelative?: string[];
  northSource?: string;
  roadEvidence?: string;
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
    location?: string;
    district?: string;
    localAuthority?: string;
    applicableRegulations?: string[];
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
  projectContext?: Partial<CADProjectContext>;
  costEstimate?: {
    construction: number;
    electrical: number;
    plumbing: number;
    total: number;
    currency: string;
    breakdown: { category: string; amount: number; unit: string }[];
  } | null;
}

/** Same illustrative plot-area pricing basis as the current project Cost tab. */
function illustrativeBudget(plotWidth: number, plotLength: number, style: string) {
  const rates: Record<string, number> = {
    modern: 1800, modern_minimalist: 1900, traditional_indian: 1500,
    traditional_haveli: 1700, compact_urban: 1600, luxury_villa: 2800,
    kerala_traditional: 1650, south_dravidian: 1600, northeast_tribal: 1200,
  };
  const area = plotWidth * plotLength;
  const construction = area * (rates[style] ?? 1600);
  const electrical = area * 120;
  const plumbing = area * 80;
  return {
    construction, electrical, plumbing, total: construction + electrical + plumbing, currency: "INR",
    breakdown: [
      { category: "Foundation & Structure", amount: Math.round(construction * .35), unit: "₹" },
      { category: "Brickwork & Masonry", amount: Math.round(construction * .25), unit: "₹" },
      { category: "Roofing", amount: Math.round(construction * .15), unit: "₹" },
      { category: "Flooring & Finishing", amount: Math.round(construction * .15), unit: "₹" },
      { category: "Doors & Windows", amount: Math.round(construction * .10), unit: "₹" },
      { category: "Electrical Wiring", amount: electrical, unit: "₹" },
      { category: "Plumbing & Pipelines", amount: plumbing, unit: "₹" },
    ],
  };
}

type RGB = [number, number, number];

const PAGE = { width: 210, height: 297, margin: 12, footerTop: 270 };
const COLOR = {
  navy: [28, 47, 84] as RGB,
  blue: [57, 105, 174] as RGB,
  paleBlue: [235, 242, 251] as RGB,
  ink: [35, 42, 52] as RGB,
  muted: [102, 111, 124] as RGB,
  line: [108, 119, 135] as RGB,
  light: [246, 248, 251] as RGB,
  white: [255, 255, 255] as RGB,
  amber: [174, 111, 25] as RGB,
  paleAmber: [255, 248, 231] as RGB,
  green: [44, 116, 79] as RGB,
  road: [227, 231, 237] as RGB,
};

function setText(doc: jsPDF, size: number, color: RGB = COLOR.ink, bold = false) {
  doc.setFont("helvetica", bold ? "bold" : "normal");
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function setStroke(doc: jsPDF, color: RGB = COLOR.line, width = 0.25) {
  doc.setDrawColor(...color);
  doc.setLineWidth(width);
}

function rect(doc: jsPDF, x: number, y: number, width: number, height: number,
              fill?: RGB, stroke: RGB = COLOR.line, lineWidth = 0.25) {
  setStroke(doc, stroke, lineWidth);
  if (fill) {
    doc.setFillColor(...fill);
    doc.rect(x, y, width, height, "FD");
  } else {
    doc.rect(x, y, width, height, "S");
  }
}

function rule(doc: jsPDF, x1: number, y1: number, x2: number, y2: number,
              color: RGB = COLOR.line, width = 0.25) {
  setStroke(doc, color, width);
  doc.line(x1, y1, x2, y2);
}

function wrapped(doc: jsPDF, value: string, x: number, y: number,
                 maxWidth: number, fontSize = 7, color: RGB = COLOR.ink) {
  setText(doc, fontSize, color);
  const lines = doc.splitTextToSize(value || "Not provided", maxWidth) as string[];
  doc.text(lines, x, y);
  return Math.max(1, lines.length);
}

function pageHeader(doc: jsPDF, title: string) {
  rect(doc, 0, 0, PAGE.width, 13, COLOR.navy, COLOR.navy, 0);
  setText(doc, 9, COLOR.white, true);
  doc.text("ArchAI", PAGE.margin, 9);
  setText(doc, 6.5, COLOR.white);
  doc.text(title, PAGE.width - PAGE.margin, 9, { align: "right" });
  rule(doc, PAGE.margin, 17, PAGE.width - PAGE.margin, 17, COLOR.blue, 0.45);
}

function titleBlock(doc: jsPDF, title: string, sheet: string, projectName: string,
                    plotWidth: number, plotLength: number, date: string) {
  const y = PAGE.footerTop;
  rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 18, COLOR.light, COLOR.line, 0.35);
  setText(doc, 7.5, COLOR.navy, true);
  doc.text("ArchAI", PAGE.margin + 3, y + 6);
  setText(doc, 5.5, COLOR.muted);
  doc.text("Project-specific drawing concept", PAGE.margin + 3, y + 11);
  doc.text("DRAFTING AID ONLY — NOT FOR PERMIT OR CONSTRUCTION", PAGE.margin + 3, y + 15.5);
  rule(doc, 77, y, 77, y + 18, COLOR.line, 0.2);
  setText(doc, 6.5, COLOR.ink, true);
  doc.text(projectName, 80, y + 5.5, { maxWidth: 66 });
  setText(doc, 5.5, COLOR.muted);
  doc.text(`${plotWidth} × ${plotLength} ft`, 80, y + 10);
  doc.text(title, 80, y + 15, { maxWidth: 66 });
  rule(doc, 149, y, 149, y + 18, COLOR.line, 0.2);
  setText(doc, 5, COLOR.muted, true);
  doc.text("SHEET", 152, y + 5);
  setText(doc, 8, COLOR.blue, true);
  doc.text(sheet, 152, y + 11);
  setText(doc, 5, COLOR.muted);
  doc.text(date, 152, y + 15);
  rule(doc, 175, y, 175, y + 18, COLOR.line, 0.2);
  setText(doc, 5.2, COLOR.amber, true);
  doc.text("NOT FOR", 178, y + 6);
  doc.text("CONSTRUCTION", 178, y + 11);
  doc.text("OR PERMIT", 178, y + 16);
}

function addSheet(doc: jsPDF, title: string, sheet: string, projectName: string,
                  plotWidth: number, plotLength: number, date: string) {
  doc.addPage();
  pageHeader(doc, title);
  titleBlock(doc, title, sheet, projectName, plotWidth, plotLength, date);
}

function sectionTitle(doc: jsPDF, title: string, x = PAGE.margin, y = 25, width = PAGE.width - PAGE.margin * 2) {
  setText(doc, 8, COLOR.navy, true);
  doc.text(title, x, y);
  rule(doc, x, y + 2, x + width, y + 2, COLOR.blue, 0.35);
}

function statusBox(doc: jsPDF, title: string, message: string, y: number) {
  rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 28, COLOR.paleAmber, COLOR.amber, 0.3);
  setText(doc, 7, COLOR.amber, true);
  doc.text(title, PAGE.margin + 4, y + 7);
  wrapped(doc, message, PAGE.margin + 4, y + 14, PAGE.width - PAGE.margin * 2 - 8, 6.5);
}

function graphicScale(doc: jsPDF, x: number, y: number, mmPerFoot: number, label = "Graphic scale (ft)") {
  const barFeet = Math.min(5, 32 / mmPerFoot);
  const barWidth = barFeet * mmPerFoot;
  if (!Number.isFinite(barWidth) || barWidth < 2 || !Number.isFinite(barFeet)) {
    setText(doc, 5.5, COLOR.muted);
    doc.text("NTS — not to scale", x, y);
    return;
  }
  setStroke(doc, COLOR.ink, 0.35);
  doc.setFillColor(...COLOR.ink);
  doc.rect(x, y - 3, barWidth / 2, 2, "F");
  doc.setFillColor(...COLOR.white);
  doc.rect(x + barWidth / 2, y - 3, barWidth / 2, 2, "FD");
  setText(doc, 5.5, COLOR.muted);
  doc.text(label, x, y + 2.5);
  doc.text("0", x, y - 4);
  doc.text(`${barFeet.toFixed(barFeet < 1 ? 1 : 0)} ft`, x + barWidth, y - 4, { align: "right" });
}

function formatArea(width: number, length: number) {
  return width * length;
}

function roomLevel(room: Room): "G" | "F1" {
  return /\[F1\]\s*$/i.test(room.name) ? "F1" : "G";
}

export function generateCADReport(opts: CADReportOptions): void {
  const { template, soilData, geoData, recommendations, analysisData, plotScan, projectContext, costEstimate } = opts;
  if (!template || !Number.isFinite(template.plotWidth) || !Number.isFinite(template.plotLength) ||
      template.plotWidth <= 0 || template.plotLength <= 0 ||
      !Number.isFinite(template.plotWidth * template.plotLength) ||
      !Array.isArray(template.rooms) || template.rooms.length === 0) {
    throw new Error("CAD export needs a valid positive plot size and at least one project room.");
  }
  const invalidRoom = template.rooms.find((room) =>
    !room || typeof room.name !== "string" || !room.name.trim() ||
    ![room.x, room.y, room.width, room.length].every(Number.isFinite) ||
    room.x < 0 || room.y < 0 || room.width <= 0 || room.length <= 0 ||
    !Number.isFinite(room.width * room.length) ||
    room.x + room.width > template.plotWidth + 0.01 ||
    room.y + room.length > template.plotLength + 0.01 ||
    (room.height !== undefined && (!Number.isFinite(room.height) || room.height < 0))
  );
  if (invalidRoom) {
    throw new Error(`CAD export found invalid dimensions or a room outside the ${template.plotWidth} × ${template.plotLength} ft plot. Correct the room layout before exporting.`);
  }
  const groundRooms = template.rooms.filter(room => roomLevel(room) === "G");
  const firstRooms = template.rooms.filter(room => roomLevel(room) === "F1");
  if (!groundRooms.length) {
    throw new Error("CAD export needs at least one ground-floor room to establish the site and drawing-set envelope.");
  }
  const hasFirstFloor = firstRooms.length > 0;
  const roomBounds = groundRooms.reduce((bounds, room) => ({
    minX: Math.min(bounds.minX, room.x),
    minY: Math.min(bounds.minY, room.y),
    maxX: Math.max(bounds.maxX, room.x + room.width),
    maxY: Math.max(bounds.maxY, room.y + room.length),
  }), { minX: template.plotWidth, minY: template.plotLength, maxX: 0, maxY: 0 });
  const layoutWidth = roomBounds.maxX - roomBounds.minX;
  const layoutLength = roomBounds.maxY - roomBounds.minY;
  const plotArea = template.plotWidth * template.plotLength;
  const roomArea = template.rooms.reduce((sum, room) => sum + formatArea(room.width, room.length), 0);
  const overlappingZones: string[] = [];
  for (let i = 0; i < template.rooms.length; i += 1) {
    for (let j = i + 1; j < template.rooms.length; j += 1) {
      const a = template.rooms[i], b = template.rooms[j];
      if (roomLevel(a) !== roomLevel(b)) continue;
      if (Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0.01 &&
          Math.min(a.y + a.length, b.y + b.length) - Math.max(a.y, b.y) > 0.01) {
        overlappingZones.push(`${a.name} / ${b.name}`);
      }
    }
  }
  if (!Number.isFinite(roomArea)) {
    throw new Error("CAD export cannot calculate the supplied room-area total because the dimensions exceed a finite range.");
  }
  if (costEstimate && (![costEstimate.total, costEstimate.construction, costEstimate.electrical, costEstimate.plumbing]
    .every((amount) => Number.isFinite(amount) && amount >= 0))) {
    throw new Error("CAD export received an invalid cost estimate. Check the project's pricing data.");
  }

  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const plotScanData = plotScan ?? null;
  const structural = analysisData?.structuralReport;
  const electrical = analysisData?.mepReport?.electrical;
  const plumbing = analysisData?.mepReport?.plumbing;
  const hvac = analysisData?.mepReport?.hvac;
  const boq = analysisData?.boqSummary;
  const compliance = analysisData?.codeCompliance;
  const cardinalMatches = (plotScanData?.roadFacing ?? "").match(/\b(north|south|east|west)\b/gi) ?? [];
  const cardinalRoad = plotScanData?.northSource && plotScanData.northSource !== "not-visible" &&
    cardinalMatches.length === 1 ? cardinalMatches[0].toLowerCase() : "";

  // Sheet 01 — project cover and index.
  rect(doc, 0, 0, PAGE.width, 58, COLOR.navy, COLOR.navy, 0);
  rect(doc, 0, 58, PAGE.width, 2.5, COLOR.blue, COLOR.blue, 0);
  setText(doc, 27, COLOR.white, true);
  doc.text("ArchAI", PAGE.margin, 25);
  setText(doc, 9, COLOR.white);
  doc.text("Project-specific architectural concept drawing set", PAGE.margin, 37);
  setText(doc, 6.5, COLOR.white);
  doc.text("Drafting cues: user-supplied chapter pp. 1–5, 67 & 72. This is not code certification.", PAGE.margin, 46);
  setText(doc, 13, COLOR.white, true);
  doc.text(template.name, PAGE.width - PAGE.margin, 25, { align: "right" });
  setText(doc, 7, COLOR.white);
  doc.text(`${template.plotWidth} × ${template.plotLength} ft  |  ${plotArea.toLocaleString()} ft²`, PAGE.width - PAGE.margin, 35, { align: "right" });
  doc.text(`Generated ${date}  |  Style: ${template.style.replace(/_/g, " ")}`, PAGE.width - PAGE.margin, 44, { align: "right" });
  rect(doc, PAGE.margin, 67, PAGE.width - PAGE.margin * 2, 21, COLOR.light, COLOR.line, 0.2);
  const metadata: [string, string][] = [
    ["LOCATION", geoData?.location || geoData?.region || "Not provided"],
    ["CLIMATE", geoData?.climate ?? "Not provided"],
    ["SOIL INPUT", soilData?.label ?? "Not investigated"],
    ["ROAD / ORIENTATION", cardinalRoad || (plotScanData?.roadSidesImageRelative?.length
      ? `${plotScanData.roadSidesImageRelative.join(", ")} of image` : "Not verified")],
    ["ROOMS / LEVELS", `${template.rooms.length} / ${hasFirstFloor ? "G + F1" : "level unconfirmed"}`],
  ];
  const metadataWidth = (PAGE.width - PAGE.margin * 2) / metadata.length;
  metadata.forEach(([label, value], index) => {
    const x = PAGE.margin + index * metadataWidth;
    if (index > 0) rule(doc, x, 68, x, 87, COLOR.line, 0.2);
    setText(doc, 5, COLOR.muted, true);
    doc.text(label, x + 2, 75);
    wrapped(doc, value, x + 2, 82, metadataWidth - 4, 5.7, COLOR.ink);
  });
  sectionTitle(doc, "DRAWING INDEX", PAGE.margin, 99);
  const indexRows = [
    ["A-001", "Cover sheet & drawing index"],
    ["A-002", "Site plan — plot boundary / survey inputs"],
    ["A-003", "Project room layout concept"],
    ["A-004", "Room & opening coordination schedule"],
    ["A-005", hasFirstFloor ? "First-floor room layout — schematic" : "Facade study — vertical information pending"],
    ["A-006", "Front / side elevations & section study"],
    ["S-001", "Beam / pillar reference grid study"],
    ["S-002", "Foundation plan / assembly study"],
    ["E-001", "Electrical service connection study"],
    ["P-001", "Plumbing / wet-zone connection study"],
    ["D-001", "Sewage / drainage connection concept"],
    ["R-001", "Roof planning / drainage inputs"],
    ["M-001", "Ventilation / HVAC zone study"],
    ["G-001", "Project budget & verification checklist"],
  ];
  indexRows.forEach(([number, title], index) => {
    const y = 106 + index * 5.9;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 5.6, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.light, 0.1);
    setText(doc, 6, COLOR.blue, true);
    doc.text(number, PAGE.margin + 2, y + 3.9);
    setText(doc, 6.2, COLOR.ink);
    doc.text(title, PAGE.margin + 25, y + 3.9);
    setText(doc, 5.5, COLOR.muted);
    doc.text(`${String(index + 1).padStart(2, "0")}/14`, PAGE.width - PAGE.margin - 2, y + 3.9, { align: "right" });
  });
  statusBox(doc, "SCOPE", `Room geometry and plot dimensions come from project input. ${hasFirstFloor ? "G and F1 rooms are identified by template labels; floor heights are unverified." : "No upper-floor layout was supplied."} Setbacks, openings, structural and MEP design are not inferred.`, 194);
  sectionTitle(doc, "PROJECT CONTEXT / DESIGN BASIS", PAGE.margin, 232);
  wrapped(doc, `Location: ${geoData?.location || "TBD"}  |  District: ${geoData?.district || "TBD"}  |  State: ${geoData?.state || "TBD"}  |  Local authority: ${geoData?.localAuthority || "TBD"}.`, PAGE.margin, 239, 185, 6);
  wrapped(doc, `Review basis: ${geoData?.applicableRegulations?.join("; ") || "Local code basis to be confirmed"}. ${Object.values(projectContext || {}).filter(Boolean).length} additional context field(s) supplied; AI analysis notes are unverified.`, PAGE.margin, 250, 185, 6);
  titleBlock(doc, "Cover Sheet & Drawing Index", "01/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 02 — plot dimensions and surveyed context only.
  addSheet(doc, "SITE PLAN — PLOT / CONTEXT INPUTS", "02/14", template.name, template.plotWidth, template.plotLength, date);
  const siteX = 30, siteY = 35, siteMaxW = 105, siteMaxH = 118;
  const siteScale = Math.min(siteMaxW / template.plotWidth, siteMaxH / template.plotLength);
  const siteW = template.plotWidth * siteScale;
  const siteH = template.plotLength * siteScale;
  const siteLeft = siteX + (siteMaxW - siteW) / 2;
  const siteTop = siteY + (siteMaxH - siteH) / 2;
  rect(doc, siteLeft, siteTop, siteW, siteH, COLOR.light, COLOR.ink, 0.6);
  const envelopeX = siteLeft + roomBounds.minX * siteScale;
  const envelopeY = siteTop + roomBounds.minY * siteScale;
  setStroke(doc, COLOR.blue, 0.5);
  doc.setLineDashPattern([1.5, 1], 0);
  doc.rect(envelopeX, envelopeY, layoutWidth * siteScale, layoutLength * siteScale);
  doc.setLineDashPattern([], 0);
  setText(doc, 5.5, COLOR.blue, true);
  doc.text("ROOM ENVELOPE", envelopeX + layoutWidth * siteScale / 2,
    envelopeY + layoutLength * siteScale / 2, { align: "center", maxWidth: layoutWidth * siteScale - 2 });
  setText(doc, 5, COLOR.muted, true);
  doc.text("PLOT DIMENSIONS / NOT A SURVEYED BOUNDARY", siteLeft + siteW / 2, siteTop + 8, { align: "center", maxWidth: siteW - 2 });
  if (cardinalRoad) {
    setText(doc, 6, COLOR.blue, true);
    doc.text(`SCAN ROAD FACING: ${cardinalRoad.toUpperCase()}`, 30, 188, { maxWidth: 105 });
  } else {
    setText(doc, 6, COLOR.muted, true);
    doc.text("Orientation not verified", siteLeft + siteW / 2, siteTop + siteH / 2, { align: "center" });
  }
  if (plotScanData?.roadSidesImageRelative?.length) {
    setText(doc, 6, COLOR.blue, true);
    doc.text(`ROAD(S) IN IMAGE: ${plotScanData.roadSidesImageRelative.join(", ").toUpperCase()}`, 30, 169, { maxWidth: 102 });
  }
  setText(doc, 6, COLOR.ink, true);
  doc.text(`${template.plotWidth} ft`, siteLeft + siteW / 2, siteTop + siteH + 12, { align: "center" });
  doc.text(`${template.plotLength} ft`, siteLeft + siteW + 5, siteTop + siteH / 2, { angle: 90, align: "center" });
  graphicScale(doc, siteLeft, siteTop + siteH + 23, siteScale);
  sectionTitle(doc, "SITE DATA / UNVERIFIED", 145, 36, 53);
  const siteData: [string, string][] = [
    ["Plot shape", plotScanData?.plotShape ?? "Not surveyed"],
    ["Road direction", cardinalRoad || "Image-relative only / TBD"],
    ["Topography", plotScanData?.topography ?? "Not surveyed"],
    ["North side", plotScanData?.surroundings?.north ?? "Not provided"],
    ["South side", plotScanData?.surroundings?.south ?? "Not provided"],
    ["East side", plotScanData?.surroundings?.east ?? "Not provided"],
    ["West side", plotScanData?.surroundings?.west ?? "Not provided"],
    ["Setbacks / FAR", supplied(projectContext?.sitePlanning) || (compliance?.setbacks ? `AI note: ${compliance.setbacks}` : "Confirm with local authority")],
    ["Room coordinates", "Dashed envelope from template; not a footprint or setback"],
  ];
  siteData.forEach(([key, value], index) => {
    const y = 44 + index * 18;
    setText(doc, 5.8, COLOR.muted, true);
    doc.text(key, 145, y);
    wrapped(doc, value, 145, y + 5, 53, 5.7);
    if (index < siteData.length - 1) rule(doc, 145, y + 11, 198, y + 11, COLOR.light, 0.3);
  });
  statusBox(doc, "SURVEY / PLANNING COORDINATION", "The dashed room envelope uses template coordinates; it is not a wall or approved footprint. Verify plot corners, orientation, setbacks, ground levels, road width and authority rules before setting out.", 222);
  titleBlock(doc, "Site Plan — Plot / Context Inputs", "02/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 03 — dynamic plan from the provided room geometry.
  addSheet(doc, "PROJECT ROOM LAYOUT — SCHEMATIC", "03/14", template.name, template.plotWidth, template.plotLength, date);
  const planScale = drawRoomDiagram(doc, groundRooms, template.rooms, { x: 23, y: 33, width: 164, height: 173 }, "architectural");
  setText(doc, 6.5, COLOR.navy, true);
  doc.text(`Room-layout envelope: ${layoutWidth.toFixed(2)} × ${layoutLength.toFixed(2)} ft`, PAGE.margin, 220);
  setText(doc, 5.8, COLOR.muted);
  doc.text("Room zones follow supplied coordinates. Blue ticks and arcs show opening ideas only; no wall, door swing, window size or circulation is verified.", PAGE.margin, 227, { maxWidth: PAGE.width - PAGE.margin * 2 });
  graphicScale(doc, PAGE.margin, 240, planScale);
  setText(doc, 5.8, COLOR.muted);
  doc.text("Opening, level and section locations must be verified.", 65, 242);
  if (overlappingZones.length) {
    setText(doc, 5.8, COLOR.amber);
    doc.text(`${overlappingZones.length} same-level zone overlap(s) need coordination; areas are not net built-up area.`, PAGE.margin, 250);
  }
  titleBlock(doc, "Project Room Layout — Schematic", "03/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 04 — all supplied rooms, plus an explicit opening-data gap.
  addSheet(doc, "ROOM & OPENING COORDINATION SCHEDULE", "04/14", template.name, template.plotWidth, template.plotLength, date);
  sectionTitle(doc, "ROOM SCHEDULE — SUPPLIED DIMENSIONS", PAGE.margin, 26);
  const scheduleTop = 33;
  const colX = [PAGE.margin + 1, PAGE.margin + 11, PAGE.margin + 89, PAGE.margin + 106, PAGE.margin + 128, PAGE.margin + 150, PAGE.margin + 171];
  const headings = ["REF", "ROOM", "LEVEL", "W mm", "L mm", "AREA m²", "HT ft"];
  rect(doc, PAGE.margin, scheduleTop, PAGE.width - PAGE.margin * 2, 7, COLOR.navy, COLOR.navy, 0);
  headings.forEach((heading, i) => {
    setText(doc, 5.5, COLOR.white, true);
    doc.text(heading, colX[i], scheduleTop + 4.8);
  });
  const rowHeight = Math.min(6, (PAGE.footerTop - 51) / Math.max(template.rooms.length, 1));
  template.rooms.forEach((room, index) => {
    const y = scheduleTop + 7 + index * rowHeight;
    if (y + rowHeight > PAGE.footerTop - 9) return;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, rowHeight, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.light, 0.1);
    const area = formatArea(room.width, room.length);
    const values = [
      String(index + 1), room.name, roomLevel(room),
      String(Math.round(room.width * 304.8)), String(Math.round(room.length * 304.8)),
      (area * 0.092903).toFixed(2),
      room.height === undefined ? "Not set" : room.height === 0 ? "Open" : String(room.height),
    ];
    values.forEach((value, i) => {
      setText(doc, Math.max(4.2, Math.min(6, rowHeight)), COLOR.ink);
      doc.text(value, colX[i], y + Math.min(rowHeight - 1, 4.1), { maxWidth: i === 1 ? 74 : 19 });
    });
  });
  statusBox(doc, "OPENINGS / ZONE COORDINATION", `Door/window sizes, locations and fire ratings were not supplied. ${overlappingZones.length ? `${overlappingZones.length} overlapping same-level zone(s) need review; room-area sums double-count overlaps.` : "No same-level zone overlaps found."} Dimensions above are converted from template feet; confirm from survey.`, 222);
  titleBlock(doc, "Room & Opening Coordination Schedule", "04/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 05 — only a separately labelled first-floor input can become an upper-floor plan.
  addSheet(doc, hasFirstFloor ? "FIRST-FLOOR ROOM LAYOUT — SCHEMATIC" : "FACADE STUDY — VERTICAL DATA NOT PROVIDED",
    "05/14", template.name, template.plotWidth, template.plotLength, date);
  if (hasFirstFloor) {
    const upperBounds = firstRooms.reduce((bounds, room) => ({
      minX: Math.min(bounds.minX, room.x), minY: Math.min(bounds.minY, room.y),
      maxX: Math.max(bounds.maxX, room.x + room.width), maxY: Math.max(bounds.maxY, room.y + room.length),
    }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
    const upperWidth = upperBounds.maxX - upperBounds.minX;
    const upperLength = upperBounds.maxY - upperBounds.minY;
    const upperScale = drawRoomDiagram(doc, firstRooms, template.rooms, { x: 23, y: 33, width: 164, height: 173 }, "architectural");
    setText(doc, 6.5, COLOR.navy, true);
    doc.text(`F1 room-layout envelope: ${upperWidth.toFixed(2)} × ${upperLength.toFixed(2)} ft`, PAGE.margin, 220);
    graphicScale(doc, PAGE.margin, 239, upperScale);
    setText(doc, 5.8, COLOR.muted);
    doc.text("Upper level inferred only from [F1] room labels. Verify floor datum, stairs, terraces, walls and openings.", PAGE.margin, 227,
      { maxWidth: PAGE.width - PAGE.margin * 2 });
    statusBox(doc, "NOT A CONSTRUCTION FLOOR PLAN", "The [F1] labels supply room zones but no structural slab, facade, opening or roof detail. Dimensions are template input, not a measured building survey.", 242);
  } else {
    drawConceptElevations(doc, { x: PAGE.margin, y: 34, width: PAGE.width - PAGE.margin * 2, height: 160 },
      layoutWidth, hasFirstFloor, template.style);
    statusBox(doc, "FACADE DATA TO COMPLETE", [projectContext?.floorLevels, projectContext?.openings, projectContext?.facade].some(Boolean)
      ? `Provided context: ${[projectContext?.floorLevels, projectContext?.openings, projectContext?.facade].filter(Boolean).join("; ").slice(0, 260)}. Verify before drafting measured elevation geometry.`
      : "Provide intended storeys, surveyed ground datum, floor/ceiling levels, opening schedule, facade brief, materials and orientation to turn this coordination diagram into a measured elevation.", 208);
  }
  titleBlock(doc, hasFirstFloor ? "First-floor Room Layout — Schematic" : "Facade Study — Vertical Data Not Provided",
    "05/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 06 — visible facade studies and section, without invented construction dimensions.
  addSheet(doc, "FRONT / SIDE ELEVATIONS & SECTION STUDY", "06/14", template.name, template.plotWidth, template.plotLength, date);
  drawConceptElevations(doc, { x: PAGE.margin, y: 29, width: PAGE.width - PAGE.margin * 2, height: 106 },
    layoutWidth, hasFirstFloor, template.style);
  sectionTitle(doc, "LONGITUDINAL SECTION STUDY — NTS", PAGE.margin, 144);
  drawSectionDiagram(doc, { x: PAGE.margin, y: 148, width: PAGE.width - PAGE.margin * 2, height: 78 },
    hasFirstFloor, template.name);
  wrapped(doc, [supplied(projectContext?.floorLevels), supplied(projectContext?.openings),
    supplied(projectContext?.facade)].filter(Boolean).join("  |  ") ||
    "Levels, facade finishes and opening schedule not provided. Elevation motifs follow the selected style only.",
    PAGE.margin, 233, 184, 5.5, COLOR.muted);
  statusBox(doc, "ELEVATION / SECTION ITEMS TO COMPLETE", "Confirm facade orientation, surveyed levels, roof assembly, window and door positions, facade materials and section cut. Style studies are not measured building elevations.", 239);
  titleBlock(doc, "Elevations & Section Study", "06/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 07 — spatial basis for structural grid coordination, without fabricated columns.
  addSheet(doc, "BEAM / PILLAR REFERENCE GRID STUDY", "07/14", template.name, template.plotWidth, template.plotLength, date);
  drawStructuralGridStudy(doc, groundRooms, { x: 23, y: 29, width: 164, height: 116 });
  wrapped(doc, "Dashed axes follow supplied room edges as coordination references only. Intersections do not designate pillars, beams or footings; engineering positions and load paths are unknown.", PAGE.margin, 150, 185, 6);
  const structuralInputs: [string, string][] = [
    ["Structural system", structural?.recommendedSystem ?? recommendations?.structural?.join("; ") ?? "Not supplied"],
    ["Column / beam grid", supplied(projectContext?.structure) || (structural?.columnGrid ? `AI note: ${structural.columnGrid}` : "Not supplied")],
    ["Beam / slab information", [structural?.beamSizes, structural?.slabThickness].filter(Boolean).join("; ") || "Not supplied"],
    ["Materials / seismic criteria", [structural?.steelGrade, structural?.seismicDesign].filter(Boolean).join("; ") || "Not supplied"],
    ["Foundation concept", supplied(projectContext?.foundation) || (structural?.foundationDetail ? `AI note: ${structural.foundationDetail}` : "Not supplied")],
    ["Engineer notes", structural?.engineerNote ?? "Not supplied"],
  ];
  sectionTitle(doc, "STRUCTURAL INPUT REGISTER", PAGE.margin, 160);
  structuralInputs.forEach(([label, value], index) => {
    const y = 166 + index * 11.5;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 10.5, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 5.8, COLOR.ink, true);
    doc.text(label, PAGE.margin + 3, y + 4.5);
    wrapped(doc, value, PAGE.margin + 63, y + 4.5, 119, 5.3, COLOR.muted);
  });
  statusBox(doc, "STRUCTURAL DESIGN ITEMS TO COMPLETE", "Complete the load model, beam and pillar positions, member and reinforcement schedules, foundation design and seismic checks before issue for construction.", 237);
  titleBlock(doc, "Beam / Pillar Reference Grid Study", "07/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 08 — reference plan and symbolic assembly; footing locations are not invented.
  addSheet(doc, "FOUNDATION PLAN / ASSEMBLY STUDY", "08/14", template.name, template.plotWidth, template.plotLength, date);
  drawStructuralGridStudy(doc, groundRooms, { x: PAGE.margin, y: 29, width: 90, height: 98 });
  drawStructuralSection(doc, { x: PAGE.margin + 92, y: 29, width: 94, height: 98 });
  wrapped(doc, "Reference axes do not place footings. No foundation positions or loads have been calculated.", PAGE.margin, 133, 185, 5.5, COLOR.muted);
  const groundInputs: [string, string][] = [
    ["Site-specific soil investigation", "Not supplied"],
    ["Groundwater / seasonal variation", "Not supplied"],
    ["Soil label", soilData?.label ?? plotScanData?.soilVisible ?? "Not supplied"],
    ["Bearing value", soilData?.bearing ?? "Not supplied"],
    ["Foundation input", supplied(projectContext?.foundation) || soilData?.foundation || "Not supplied"],
    ["Foundation depth input", soilData?.depth ?? "Not supplied"],
    ["Geotechnical hazards", "Not assessed"],
  ];
  sectionTitle(doc, "GEOTECHNICAL INFORMATION REGISTER", PAGE.margin, 137);
  groundInputs.forEach(([label, value], index) => {
    const y = 144 + index * 11.5;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 10.5, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 5.8, COLOR.ink, true);
    doc.text(label, PAGE.margin + 3, y + 4.5);
    wrapped(doc, value, PAGE.margin + 83, y + 4.5, PAGE.width - PAGE.margin * 2 - 88, 5.3, COLOR.muted);
  });
  statusBox(doc, "FOUNDATION DESIGN ITEMS TO COMPLETE", "The diagram shows relationships, not verified sizes. Confirm strata, bearing capacity, groundwater and settlements; coordinate footing geometry and reinforcement with site-specific calculations.", 237);
  titleBlock(doc, "Foundation Plan / Assembly Study", "08/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 09 — spatial electrical coordination without invented circuits.
  addSheet(doc, "ELECTRICAL SERVICE CONNECTION STUDY", "09/14", template.name, template.plotWidth, template.plotLength, date);
  drawServiceStudy(doc, groundRooms, { x: 23, y: 32, width: 164, height: 121 }, "electrical");
  wrapped(doc, "E = room requiring point review. Dashed spokes connect rooms to an unknown service origin conceptually; they are not cable routes, circuits, outlets or DB locations.", PAGE.margin, 161, 185, 6);
  const electricalInputs: [string, string][] = [
    ["Connected load", electrical?.connectedLoad ?? "Not calculated"],
    ["Service entrance", electrical?.serviceEntrance ?? "Not specified"],
    ["Circuit notes", supplied(projectContext?.electrical) || electrical?.circuits?.join("; ") || "Not supplied"],
    ["Earthing", electrical?.earthingType ?? "Not specified"],
  ];
  sectionTitle(doc, "ELECTRICAL INPUT REGISTER (AI NOTES, NOT A VERIFIED LOAD SCHEDULE)", PAGE.margin, 174);
  electricalInputs.forEach(([label, value], index) => {
    const y = 180 + index * 13;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 11, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 6, COLOR.ink, true);
    doc.text(label, PAGE.margin + 3, y + 5);
    wrapped(doc, value, PAGE.margin + 46, y + 5, 134, 5.8, COLOR.muted);
  });
  statusBox(doc, "ELECTRICAL DESIGN DATA TO COMPLETE", "Verify point locations and fixture counts by room; calculate connected demand, circuits, distribution, cable and protection sizes, service entry and earthing before any installation drawing is issued.", 239);
  titleBlock(doc, "Electrical Service Connection Study", "09/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 10 — wet-zone coordination, not invented routes.
  addSheet(doc, "PLUMBING / WET-ZONE CONNECTION STUDY", "10/14", template.name, template.plotWidth, template.plotLength, date);
  drawServiceStudy(doc, groundRooms, { x: 23, y: 32, width: 164, height: 121 }, "plumbing");
  wrapped(doc, "W = wet/kitchen room-name cue. Dashed spokes show service relationships only, not pipes, fixtures, supply source, stack positions, gradients or connection locations.", PAGE.margin, 161, 185, 6);
  const wetRoomNames = template.rooms.map((room, index) =>
    /bath|toilet|wash|wc|shower|utility/i.test(room.name) ? `${index + 1}: ${room.name}` : "").filter(Boolean);
  const plumbingInputs: [string, string][] = [
    ["Wet-room name matches", wetRoomNames.join(", ") || "No matching room names"],
    ["Daily water demand", plumbing?.waterDemand ?? "Not calculated"],
    ["Storage tank / sump", [plumbing?.storageTank, plumbing?.groundSump].filter(Boolean).join(" / ") || "Not specified"],
    ["Drainage pipe", plumbing?.drainagePipe ?? "Not sized or routed"],
    ["Sanitation / routing", supplied(projectContext?.plumbing) || plumbing?.sanitationType || "Not specified"],
  ];
  sectionTitle(doc, "PLUMBING INPUT REGISTER (AI NOTES / ROOM NAME CUES)", PAGE.margin, 174);
  plumbingInputs.forEach(([label, value], index) => {
    const y = 180 + index * 10.8;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 9.6, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 5.8, COLOR.ink, true);
    doc.text(label, PAGE.margin + 3, y + 4.2);
    wrapped(doc, value, PAGE.margin + 49, y + 4.2, 131, 5.3, COLOR.muted);
  });
  statusBox(doc, "PLUMBING DESIGN DATA TO COMPLETE", "Confirm water source, fixtures, tank/sump locations, pipe sizes, drainage gradients and sewer or on-site sanitation connection. The W markers are not fixture placements.", 238);
  titleBlock(doc, "Plumbing / Wet-Zone Connection Study", "10/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 11 — room-derived sanitary sources and an explicit unlocated outfall.
  addSheet(doc, "SEWAGE / DRAINAGE CONNECTION CONCEPT", "11/14", template.name, template.plotWidth, template.plotLength, date);
  drawRoomDiagram(doc, groundRooms, template.rooms, { x: 23, y: 29, width: 164, height: 120 }, "plumbing");
  sectionTitle(doc, "SANITARY FLOW / CONNECTION STUDY", PAGE.margin, 161);
  drawSewageFlow(doc, template.rooms, { x: PAGE.margin, y: 168, width: PAGE.width - PAGE.margin * 2, height: 65 });
  statusBox(doc, "SEWAGE DESIGN DATA TO COMPLETE", supplied(projectContext?.sewage) ||
    "Verify fixture counts, stacks, chamber locations, pipe sizes, invert levels, grades and the authority-approved sewer or on-site sanitation connection.", 238);
  titleBlock(doc, "Sewage / Drainage Connection Concept", "11/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 12 — roof envelope projected from known room extents, never a designed roof shape.
  addSheet(doc, "ROOF PLANNING / DRAINAGE INPUTS", "12/14", template.name, template.plotWidth, template.plotLength, date);
  drawRoofStudy(doc, groundRooms, { x: PAGE.margin, y: 30, width: PAGE.width - PAGE.margin * 2, height: 167 },
    projectContext?.roof || projectContext?.facade);
  sectionTitle(doc, "ROOF / WATER MANAGEMENT REGISTER", PAGE.margin, 208);
  wrapped(doc, supplied(projectContext?.roof) || supplied(projectContext?.facade) ||
    "Roof material, slope, ridge, parapet, outlet locations, rainwater routes and waterproofing are not supplied.", PAGE.margin, 218, 185, 6.3);
  statusBox(doc, "ROOF DESIGN DATA TO COMPLETE", "Coordinate the roof assembly and load-bearing structure with verified floor levels, slope and rainwater disposal. The dashed outline is the room envelope, not a designed roof edge.", 238);
  titleBlock(doc, "Roof Planning / Drainage Inputs", "12/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 13 — graphical ventilation zone study plus climate inputs, not equipment design.
  addSheet(doc, "VENTILATION / HVAC ZONE STUDY", "13/14", template.name, template.plotWidth, template.plotLength, date);
  drawServiceStudy(doc, groundRooms, { x: 23, y: 29, width: 164, height: 111 }, "hvac");
  wrapped(doc, "V = habitable-room ventilation review cue. Dashed spokes are not ducts, refrigerant piping, exhaust paths or located units.", PAGE.margin, 146, 185, 5.8);
  const climateInputs: [string, string][] = [
    ["Project climate", geoData?.climate ?? "Not supplied"],
    ["Cooling load", hvac?.coolingLoad ?? "Not calculated"],
    ["Passive design notes", hvac?.passiveStrategies?.join("; ") ?? "Not supplied"],
    ["Ventilation notes", hvac?.ventilationNote ?? "Not supplied"],
    ["Equipment / duct routes", "Not selected or placed"],
    ["Openings / solar exposure", "Not supplied or assessed"],
    ["Thermal / energy compliance", "Not assessed"],
  ];
  sectionTitle(doc, "CLIMATE / HVAC COORDINATION REGISTER", PAGE.margin, 158);
  climateInputs.forEach(([label, value], index) => {
    const y = 164 + index * 10;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 9, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 5.8, COLOR.ink, true);
    doc.text(label, PAGE.margin + 3, y + 4.2);
    wrapped(doc, value, PAGE.margin + 67, y + 4.2, 113, 5.3, COLOR.muted);
  });
  statusBox(doc, "NO HVAC EQUIPMENT OR DUCT ROUTES DESIGNED", "Room loads need verified openings, orientation, occupancy and envelope data. Verify the ventilation and energy criteria before selecting units, exhausts or duct routes.", 239);
  titleBlock(doc, "Ventilation / HVAC Zone Study", "13/14", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 14 — the same illustrative budget displayed in the project's Cost tab.
  addSheet(doc, "PROJECT BUDGET & VERIFICATION CHECKLIST", "14/14", template.name, template.plotWidth, template.plotLength, date);
  rect(doc, PAGE.margin, 27, PAGE.width - PAGE.margin * 2, 34, COLOR.paleBlue, COLOR.blue, 0.3);
  setText(doc, 7, COLOR.blue, true);
  doc.text("GEOMETRY TOTALS — COMPUTED FROM SUPPLIED INPUTS ONLY", PAGE.margin + 4, 35);
  wrapped(doc, `Plot area: ${plotArea.toLocaleString()} ft² (${(plotArea * 0.092903).toFixed(2)} m²). Room-layout envelope: ${layoutWidth.toFixed(2)} × ${layoutLength.toFixed(2)} ft. ${template.rooms.length} room(s).`, PAGE.margin + 4, 43, PAGE.width - PAGE.margin * 2 - 8, 6.2);
  wrapped(doc, `Sum of scheduled room areas across ${hasFirstFloor ? "G + F1" : "the supplied level"}: ${roomArea.toFixed(2)} ft² (${(roomArea * 0.092903).toFixed(2)} m²). ${overlappingZones.length} same-level overlap(s); this is not built-up area or site coverage.`, PAGE.margin + 4, 53, PAGE.width - PAGE.margin * 2 - 8, 6.2);
  const validEstimate = costEstimate ?? illustrativeBudget(template.plotWidth, template.plotLength, template.style);
  const money = (amount: number) => `${validEstimate.currency || "INR"} ${Math.round(amount).toLocaleString("en-IN")}`;
  sectionTitle(doc, "ILLUSTRATIVE COST ESTIMATE", PAGE.margin, 71);
  rect(doc, PAGE.margin, 78, PAGE.width - PAGE.margin * 2, 32, COLOR.paleBlue, COLOR.blue, 0.25);
  setText(doc, 7, COLOR.navy, true);
  doc.text(`TOTAL: ${money(validEstimate.total)}`, PAGE.margin + 4, 86, { maxWidth: 174 });
  wrapped(doc, `Construction ${money(validEstimate.construction)}  |  Electrical ${money(validEstimate.electrical)}  |  Plumbing ${money(validEstimate.plumbing)}`,
    PAGE.margin + 4, 95, 177, 6.3);
  wrapped(doc, "Same illustrative plot-area budget as the Cost tab; not a tender quote, built-up area take-off or current local market pricing.", PAGE.margin + 4, 104, 177, 5.7, COLOR.muted);
  sectionTitle(doc, "CATEGORY BREAKDOWN / BOQ BASIS", PAGE.margin, 119);
  const budgetLines = validEstimate.breakdown?.slice(0, 7) ?? [];
  if (budgetLines.length) {
    budgetLines.forEach((item, index) => {
      const y = 126 + index * 7.5;
      rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 7, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.1);
      setText(doc, 6.2, COLOR.ink);
      doc.text(item.category, PAGE.margin + 3, y + 4.8, { maxWidth: 120 });
      doc.text(item.unit === "₹" ? money(item.amount) : `${item.amount} ${item.unit}`, PAGE.width - PAGE.margin - 3, y + 4.8, { align: "right", maxWidth: 56 });
    });
  } else {
    wrapped(doc, boq?.majorItems?.length
      ? `${boq.majorItems.length} AI-generated BOQ item(s) exist, but measured quantities and approved rates are not available.`
      : "A priced project breakdown is not available for this project tier.", PAGE.margin + 3, 135, 180, 6.3);
  }
  wrapped(doc, "Cost and quantities require a measured building design and local quotations; roof, sewage, structure and services remain preliminary.", PAGE.margin + 2, 186, 182, 5.8, COLOR.muted);
  sectionTitle(doc, "PRE-DESIGN / REVIEW CHECKLIST", PAGE.margin, 200);
  const checks = [
    "Obtain boundary / level survey; verify dimensions, orientation, road edge and utilities.",
    "Confirm local planning rules, setbacks, coverage, FAR/FSI, access and parking.",
    "Verify storeys, openings, roof construction, levels and accessible routes.",
    "Resolve soil investigation and structural, electrical, water and sewer engineering.",
    "Check measured quantities, local rates, adopted codes and authority approvals.",
  ];
  checks.forEach((line, index) => {
    const y = 207 + index * 6.2;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 5.8, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.light, 0.1);
    setText(doc, 6.2, COLOR.ink);
    doc.text(`[ ]  ${line}`, PAGE.margin + 3, y + 4.2, { maxWidth: PAGE.width - PAGE.margin * 2 - 6 });
  });
  statusBox(doc, "NOT A PERMIT OR CONSTRUCTION DOCUMENT", "Drawings and budget are project-specific preliminary coordination aids. Verify site, drawings, quantities, calculations and applicable approvals before design, permit or construction use.", 240);
  titleBlock(doc, "Project Budget & Verification Checklist", "14/14", template.name, template.plotWidth, template.plotLength, date);

  if (doc.getNumberOfPages() !== 14) {
    throw new Error(`CAD report sheet count is ${doc.getNumberOfPages()}, expected 14.`);
  }
  doc.save("ArchAI_Complete_Drawing_Set.pdf");
}