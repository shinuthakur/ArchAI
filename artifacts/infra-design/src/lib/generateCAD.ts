/**
 * ArchAI — project-specific CAD concept report generator.
 * The sheet hierarchy and schedules use drafting cues from the user-supplied
 * civil-engineering drawing chapter (pp. 1–5, 67 and 72); no code compliance
 * or engineering design is implied.
 */
import jsPDF from "jspdf";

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
  const { template, soilData, geoData, recommendations, analysisData, plotScan } = opts;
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

  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const plotScanData = plotScan ?? null;
  const structural = analysisData?.structuralReport;
  const electrical = analysisData?.mepReport?.electrical;
  const plumbing = analysisData?.mepReport?.plumbing;
  const hvac = analysisData?.mepReport?.hvac;
  const boq = analysisData?.boqSummary;
  const cardinalMatches = (plotScanData?.roadFacing ?? "").match(/\b(north|south|east|west)\b/gi) ?? [];
  const cardinalRoad = cardinalMatches.length === 1 ? cardinalMatches[0].toLowerCase() : "";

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
    ["REGION", geoData?.region ?? "Not provided"],
    ["CLIMATE", geoData?.climate ?? "Not provided"],
    ["SOIL INPUT", soilData?.label ?? "Not investigated"],
    ["ROAD / ORIENTATION", plotScanData?.roadFacing ?? "Not verified"],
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
    ["A-006", "Elevation / section coordination inputs"],
    ["S-001", "Structural coordination inputs — not designed"],
    ["S-002", "Geotechnical / foundation inputs — not designed"],
    ["E-001", "Electrical coordination — indicative inputs only"],
    ["P-001", "Plumbing coordination — indicative inputs only"],
    ["M-001", "Climate / HVAC inputs — not engineered"],
    ["G-001", "Project quantities & verification checklist"],
  ];
  indexRows.forEach(([number, title], index) => {
    const y = 107 + index * 6.6;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 6.3, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.light, 0.1);
    setText(doc, 6, COLOR.blue, true);
    doc.text(number, PAGE.margin + 2, y + 4.3);
    setText(doc, 6.2, COLOR.ink);
    doc.text(title, PAGE.margin + 25, y + 4.3);
    setText(doc, 5.5, COLOR.muted);
    doc.text(`${String(index + 1).padStart(2, "0")}/12`, PAGE.width - PAGE.margin - 2, y + 4.3, { align: "right" });
  });
  statusBox(doc, "SCOPE", `Room geometry and plot dimensions come from project input. ${hasFirstFloor ? "G and F1 rooms are identified by template labels; floor heights are unverified." : "No upper-floor layout was supplied."} Setbacks, openings, structural and MEP design are not inferred.`, 194);
  titleBlock(doc, "Cover Sheet & Drawing Index", "01/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 02 — plot dimensions and surveyed context only.
  addSheet(doc, "SITE PLAN — PLOT / CONTEXT INPUTS", "02/12", template.name, template.plotWidth, template.plotLength, date);
  const siteX = 30, siteY = 35, siteMaxW = 105, siteMaxH = 118;
  const siteScale = Math.min(siteMaxW / template.plotWidth, siteMaxH / template.plotLength);
  const siteW = template.plotWidth * siteScale;
  const siteH = template.plotLength * siteScale;
  const siteLeft = siteX + (siteMaxW - siteW) / 2;
  const siteTop = siteY + (siteMaxH - siteH) / 2;
  rect(doc, siteLeft, siteTop, siteW, siteH, COLOR.light, COLOR.ink, 0.6);
  if (cardinalRoad) {
    setText(doc, 5.2, COLOR.blue, true);
    const centerX = siteLeft + siteW / 2;
    const centerY = siteTop + siteH / 2;
    if (cardinalRoad === "north") doc.text("ROAD (SCAN INPUT)", centerX, siteTop - 3, { align: "center" });
    if (cardinalRoad === "south") doc.text("ROAD (SCAN INPUT)", centerX, siteTop + siteH + 6, { align: "center" });
    if (cardinalRoad === "east") doc.text("ROAD (SCAN INPUT)", siteLeft + siteW + 8, centerY, { angle: 90, align: "center" });
    if (cardinalRoad === "west") doc.text("ROAD (SCAN INPUT)", siteLeft - 8, centerY, { angle: 90, align: "center" });
    setText(doc, 5.5, COLOR.muted, true);
    doc.text("N", siteLeft + siteW + 6, siteTop + 4);
  } else {
    setText(doc, 6, COLOR.muted, true);
    doc.text("Orientation not verified", siteLeft + siteW / 2, siteTop + siteH / 2, { align: "center" });
  }
  setText(doc, 6, COLOR.ink, true);
  doc.text(`${template.plotWidth} ft`, siteLeft + siteW / 2, siteTop + siteH + 12, { align: "center" });
  doc.text(`${template.plotLength} ft`, siteLeft + siteW + 5, siteTop + siteH / 2, { angle: 90, align: "center" });
  graphicScale(doc, siteLeft, siteTop + siteH + 23, siteScale);
  sectionTitle(doc, "SITE DATA — SOURCE VALUES ARE UNVERIFIED", 145, 36, 53);
  const siteData: [string, string][] = [
    ["Plot shape", plotScanData?.plotShape ?? "Not surveyed"],
    ["Road facing", plotScanData?.roadFacing ?? "Not provided"],
    ["Topography", plotScanData?.topography ?? "Not surveyed"],
    ["North side", plotScanData?.surroundings?.north ?? "Not provided"],
    ["South side", plotScanData?.surroundings?.south ?? "Not provided"],
    ["East side", plotScanData?.surroundings?.east ?? "Not provided"],
    ["West side", plotScanData?.surroundings?.west ?? "Not provided"],
    ["Setbacks / FAR", "Verify under local by-laws"],
    ["Building placement", "Not located on plot"],
  ];
  siteData.forEach(([key, value], index) => {
    const y = 44 + index * 18;
    setText(doc, 5.8, COLOR.muted, true);
    doc.text(key, 145, y);
    wrapped(doc, value, 145, y + 5, 53, 5.7);
    if (index < siteData.length - 1) rule(doc, 145, y + 11, 198, y + 11, COLOR.light, 0.3);
  });
  statusBox(doc, "SITE SURVEY REQUIRED", "This sheet shows the supplied rectangular plot dimensions only. Boundary survey, levels, orientation, adjoining conditions, setbacks and any building footprint must be verified before planning.", 222);
  titleBlock(doc, "Site Plan — Plot / Context Inputs", "02/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 03 — dynamic plan from the provided room geometry.
  addSheet(doc, "PROJECT ROOM LAYOUT — SCHEMATIC", "03/12", template.name, template.plotWidth, template.plotLength, date);
  const planX = 35, planY = 34, planMaxW = 133, planMaxH = 171;
  const planScale = Math.min(planMaxW / layoutWidth, planMaxH / layoutLength);
  const planW = layoutWidth * planScale;
  const planH = layoutLength * planScale;
  const planLeft = planX + (planMaxW - planW) / 2;
  const planTop = planY + (planMaxH - planH) / 2;
  groundRooms.forEach((room) => {
    const x = planLeft + (room.x - roomBounds.minX) * planScale;
    const y = planTop + (room.y - roomBounds.minY) * planScale;
    const w = room.width * planScale;
    const h = room.length * planScale;
    rect(doc, x, y, w, h, COLOR.light, COLOR.ink, 0.5);
    setText(doc, Math.max(4.5, Math.min(7, Math.min(w / Math.max(room.name.length * 0.5, 1), h / 4))), COLOR.ink, true);
    doc.text(room.name, x + w / 2, y + h / 2 - 1, { align: "center", maxWidth: Math.max(2, w - 2) });
    setText(doc, 4.6, COLOR.muted);
    doc.text(`${room.width} × ${room.length} ft`, x + w / 2, y + h / 2 + 3, { align: "center" });
    setText(doc, 5.5, COLOR.blue, true);
    doc.text(String(template.rooms.indexOf(room) + 1), x + 1.5, y + 4);
  });
  setText(doc, 6.5, COLOR.navy, true);
  doc.text(`Room-layout envelope: ${layoutWidth.toFixed(2)} × ${layoutLength.toFixed(2)} ft`, PAGE.margin, 220);
  setText(doc, 5.8, COLOR.muted);
  doc.text("Room locations and dimensions follow supplied coordinates. Boundaries are schematic; no wall build-up, openings or structural grid is specified.", PAGE.margin, 227, { maxWidth: PAGE.width - PAGE.margin * 2 });
  graphicScale(doc, PAGE.margin, 240, planScale);
  setText(doc, 5.8, COLOR.muted);
  doc.text("Furniture, doors, windows, levels and section locations are not provided.", 65, 242);
  if (overlappingZones.length) {
    setText(doc, 5.8, COLOR.amber);
    doc.text(`${overlappingZones.length} same-level zone overlap(s) need coordination; areas are not net built-up area.`, PAGE.margin, 250);
  }
  titleBlock(doc, "Project Room Layout — Schematic", "03/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 04 — all supplied rooms, plus an explicit opening-data gap.
  addSheet(doc, "ROOM & OPENING COORDINATION SCHEDULE", "04/12", template.name, template.plotWidth, template.plotLength, date);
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
  titleBlock(doc, "Room & Opening Coordination Schedule", "04/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 05 — only a separately labelled first-floor input can become an upper-floor plan.
  addSheet(doc, hasFirstFloor ? "FIRST-FLOOR ROOM LAYOUT — SCHEMATIC" : "FACADE STUDY — VERTICAL DATA NOT PROVIDED",
    "05/12", template.name, template.plotWidth, template.plotLength, date);
  if (hasFirstFloor) {
    const upperBounds = firstRooms.reduce((bounds, room) => ({
      minX: Math.min(bounds.minX, room.x), minY: Math.min(bounds.minY, room.y),
      maxX: Math.max(bounds.maxX, room.x + room.width), maxY: Math.max(bounds.maxY, room.y + room.length),
    }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
    const upperWidth = upperBounds.maxX - upperBounds.minX;
    const upperLength = upperBounds.maxY - upperBounds.minY;
    const upperScale = Math.min(133 / upperWidth, 171 / upperLength);
    const upperLeft = 35 + (133 - upperWidth * upperScale) / 2;
    const upperTop = 34 + (171 - upperLength * upperScale) / 2;
    firstRooms.forEach(room => {
      const x = upperLeft + (room.x - upperBounds.minX) * upperScale;
      const y = upperTop + (room.y - upperBounds.minY) * upperScale;
      const w = room.width * upperScale, h = room.length * upperScale;
      rect(doc, x, y, w, h, COLOR.paleBlue, COLOR.ink, 0.5);
      setText(doc, 5.5, COLOR.ink, true);
      doc.text(room.name.replace(/\s*\[F1\]\s*$/i, ""), x + w / 2, y + h / 2 - 1,
        { align: "center", maxWidth: Math.max(2, w - 2) });
      setText(doc, 4.8, COLOR.muted);
      doc.text(`${room.width} × ${room.length} ft`, x + w / 2, y + h / 2 + 3,
        { align: "center", maxWidth: Math.max(2, w - 2) });
      setText(doc, 5.5, COLOR.blue, true);
      doc.text(String(template.rooms.indexOf(room) + 1), x + 1.5, y + 4);
    });
    setText(doc, 6.5, COLOR.navy, true);
    doc.text(`F1 room-layout envelope: ${upperWidth.toFixed(2)} × ${upperLength.toFixed(2)} ft`, PAGE.margin, 220);
    graphicScale(doc, PAGE.margin, 239, upperScale);
    setText(doc, 5.8, COLOR.muted);
    doc.text("Upper level inferred only from [F1] room labels. Verify floor datum, stairs, terraces, walls and openings.", PAGE.margin, 227,
      { maxWidth: PAGE.width - PAGE.margin * 2 });
    statusBox(doc, "NOT A CONSTRUCTION FLOOR PLAN", "The [F1] labels supply room zones but no structural slab, facade, opening or roof detail. Dimensions are template input, not a measured building survey.", 242);
  } else {
    rect(doc, PAGE.margin + 5, 34, PAGE.width - PAGE.margin * 2 - 10, 82, COLOR.light, COLOR.line, 0.3);
    setText(doc, 11, COLOR.navy, true);
    doc.text("ELEVATION NOT GENERATED", PAGE.width / 2, 54, { align: "center" });
    wrapped(doc, "The submitted project data contains no verified ground levels, opening schedule, roof form or facade specification.", PAGE.margin + 17, 69, PAGE.width - PAGE.margin * 2 - 34, 7);
    wrapped(doc, `Room-layout envelope width for coordination only: ${layoutWidth.toFixed(2)} ft (${(layoutWidth * 0.3048).toFixed(2)} m). This is not a facade dimension.`, PAGE.margin + 17, 87, PAGE.width - PAGE.margin * 2 - 34, 7);
    statusBox(doc, "INPUTS REQUIRED", "Provide intended storeys, surveyed ground datum, floor/ceiling levels, opening schedule, facade brief, materials and orientation before preparing elevations.", 132);
  }
  titleBlock(doc, hasFirstFloor ? "First-floor Room Layout — Schematic" : "Facade Study — Vertical Data Not Provided",
    "05/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 06 — section / elevation coordination checklist.
  addSheet(doc, "ELEVATION / SECTION — INPUTS REQUIRED", "06/12", template.name, template.plotWidth, template.plotLength, date);
  const verticalInputs: [string, string][] = [
    ["Storeys / roof form", hasFirstFloor ? "G + F1 room labels supplied; roof form unverified" : "Not supplied"],
    ["Finished floor and ground levels", "Not surveyed / not supplied"],
    ["Floor-to-floor and ceiling heights", "Room heights may be supplied; floor-to-floor levels not verified"],
    ["Door / window openings and levels", "Not supplied"],
    ["Section cut location and direction", "To be agreed with project architect"],
    ["Facade materials / assemblies", "Not specified"],
    ["Local planning / accessibility rules", "Verify with local authority"],
  ];
  sectionTitle(doc, "VERTICAL COORDINATION INPUTS", PAGE.margin, 28);
  verticalInputs.forEach(([label, value], index) => {
    const y = 38 + index * 21;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 18, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 6.5, COLOR.ink, true);
    doc.text(label, PAGE.margin + 4, y + 7);
    wrapped(doc, value, PAGE.margin + 4, y + 13, PAGE.width - PAGE.margin * 2 - 8, 6, COLOR.muted);
  });
  statusBox(doc, "NO VERTICAL SECTION IS IMPLIED BY THE ROOM PLAN", "Coordinate section location and all vertical dimensions with the architect. Structural elements and construction details require separate professional design.", 202);
  titleBlock(doc, "Elevation / Section Inputs Required", "06/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 07 — only project-supplied structural coordination inputs.
  addSheet(doc, "STRUCTURAL COORDINATION — NOT A DESIGN", "07/12", template.name, template.plotWidth, template.plotLength, date);
  const structuralInputs: [string, string][] = [
    ["Structural system", structural?.recommendedSystem ?? recommendations?.structural?.join("; ") ?? "Not supplied"],
    ["Column / beam grid", structural?.columnGrid ?? "Not supplied"],
    ["Beam / slab information", [structural?.beamSizes, structural?.slabThickness].filter(Boolean).join("; ") || "Not supplied"],
    ["Materials / seismic criteria", [structural?.steelGrade, structural?.seismicDesign].filter(Boolean).join("; ") || "Not supplied"],
    ["Foundation concept", structural?.foundationDetail ?? "Not supplied"],
    ["Engineer notes", structural?.engineerNote ?? "Not supplied"],
  ];
  sectionTitle(doc, "STRUCTURAL INPUT REGISTER", PAGE.margin, 28);
  structuralInputs.forEach(([label, value], index) => {
    const y = 38 + index * 22;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 19, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 6.5, COLOR.ink, true);
    doc.text(label, PAGE.margin + 4, y + 7);
    wrapped(doc, value, PAGE.margin + 4, y + 14, PAGE.width - PAGE.margin * 2 - 8, 6, COLOR.muted);
  });
  statusBox(doc, "NOT AN ENGINEERED STRUCTURAL DESIGN", "Any text above is unverified project input. This report does not establish structural grids, loads, member sizes, reinforcement, lateral system, or code basis. Engage a qualified structural engineer.", 187);
  titleBlock(doc, "Structural Coordination Inputs — Not Designed", "07/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 08 — geotechnical and foundation inputs only.
  addSheet(doc, "GEOTECHNICAL / FOUNDATION — NOT A DESIGN", "08/12", template.name, template.plotWidth, template.plotLength, date);
  const groundInputs: [string, string][] = [
    ["Site-specific soil investigation", "Not supplied"],
    ["Groundwater / seasonal variation", "Not supplied"],
    ["Soil label", soilData?.label ?? plotScanData?.soilVisible ?? "Not supplied"],
    ["Bearing value", soilData?.bearing ?? "Not supplied"],
    ["Foundation input", soilData?.foundation ?? "Not supplied"],
    ["Foundation depth input", soilData?.depth ?? "Not supplied"],
    ["Geotechnical hazards", "Not assessed"],
  ];
  sectionTitle(doc, "GEOTECHNICAL INFORMATION REGISTER", PAGE.margin, 28);
  groundInputs.forEach(([label, value], index) => {
    const y = 38 + index * 17;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 14, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 6.5, COLOR.ink, true);
    doc.text(label, PAGE.margin + 4, y + 8);
    wrapped(doc, value, PAGE.margin + 83, y + 8, PAGE.width - PAGE.margin * 2 - 88, 6, COLOR.muted);
  });
  statusBox(doc, "VERIFICATION REQUIRED", "Any soil/foundation text is unverified input, not a site investigation or design recommendation. Obtain a geotechnical report and have a qualified engineer design the foundation for this site and local requirements.", 171);
  titleBlock(doc, "Geotechnical / Foundation Inputs — Not Designed", "08/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 09 — no invented electrical layout or equipment sizing.
  addSheet(doc, "ELECTRICAL COORDINATION — INPUTS ONLY", "09/12", template.name, template.plotWidth, template.plotLength, date);
  const electricalInputs: [string, string][] = [
    ["Connected load", electrical?.connectedLoad ?? "Not calculated"],
    ["Service entrance", electrical?.serviceEntrance ?? "Not specified"],
    ["Circuit notes", electrical?.circuits?.join("; ") ?? "Not supplied"],
    ["Solar potential", electrical?.solarPotential ?? "Not assessed"],
    ["Earthing", electrical?.earthingType ?? "Not specified"],
    ["Room point layout", `${template.rooms.length} supplied rooms; point locations / fixture counts not supplied`],
  ];
  sectionTitle(doc, "ELECTRICAL COORDINATION REGISTER", PAGE.margin, 28);
  electricalInputs.forEach(([label, value], index) => {
    const y = 38 + index * 20;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 17, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 6.5, COLOR.ink, true);
    doc.text(label, PAGE.margin + 4, y + 7);
    wrapped(doc, value, PAGE.margin + 4, y + 13, PAGE.width - PAGE.margin * 2 - 8, 6, COLOR.muted);
  });
  statusBox(doc, "NO ELECTRICAL DESIGN IS PROVIDED", "Device positions, loads, circuiting, conductor / protection sizes, earthing design and applicable code requirements require a qualified electrical designer.", 173);
  titleBlock(doc, "Electrical Coordination — Indicative Inputs Only", "09/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 10 — plumbing coordination and room-name cues only.
  addSheet(doc, "PLUMBING COORDINATION — INPUTS ONLY", "10/12", template.name, template.plotWidth, template.plotLength, date);
  const wetRoomNames = template.rooms.map((room, index) =>
    /bath|toilet|wash|wc|shower|utility/i.test(room.name) ? `${index + 1}: ${room.name}` : "").filter(Boolean);
  const plumbingInputs: [string, string][] = [
    ["Wet-room name matches", wetRoomNames.join(", ") || "No matching room names"],
    ["Daily water demand", plumbing?.waterDemand ?? "Not calculated"],
    ["Storage tank / sump", [plumbing?.storageTank, plumbing?.groundSump].filter(Boolean).join(" / ") || "Not specified"],
    ["Drainage pipe", plumbing?.drainagePipe ?? "Not sized or routed"],
    ["Sanitation", plumbing?.sanitationType ?? "Not specified"],
    ["Site drainage / utilities", "Not surveyed or supplied"],
  ];
  sectionTitle(doc, "PLUMBING COORDINATION REGISTER", PAGE.margin, 28);
  plumbingInputs.forEach(([label, value], index) => {
    const y = 38 + index * 20;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 17, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 6.5, COLOR.ink, true);
    doc.text(label, PAGE.margin + 4, y + 7);
    wrapped(doc, value, PAGE.margin + 4, y + 13, PAGE.width - PAGE.margin * 2 - 8, 6, COLOR.muted);
  });
  statusBox(doc, "FIXTURES / ROUTES NOT PROVIDED", "Room-name matches are only a coordination aid and do not imply fixture locations or counts. Verify site levels, water source, sewer/sanitation connection, fixture schedule and local requirements before design.", 173);
  titleBlock(doc, "Plumbing Coordination — Indicative Inputs Only", "10/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 11 — climate / HVAC inputs, not loads or equipment design.
  addSheet(doc, "CLIMATE / HVAC INPUTS — NOT ENGINEERED", "11/12", template.name, template.plotWidth, template.plotLength, date);
  const climateInputs: [string, string][] = [
    ["Project climate", geoData?.climate ?? "Not supplied"],
    ["Cooling load", hvac?.coolingLoad ?? "Not calculated"],
    ["Passive design notes", hvac?.passiveStrategies?.join("; ") ?? "Not supplied"],
    ["Ventilation notes", hvac?.ventilationNote ?? "Not supplied"],
    ["Equipment / duct routes", "Not selected or placed"],
    ["Openings / solar exposure", "Not supplied or assessed"],
    ["Thermal / energy compliance", "Not assessed"],
  ];
  sectionTitle(doc, "CLIMATE / HVAC COORDINATION REGISTER", PAGE.margin, 28);
  climateInputs.forEach(([label, value], index) => {
    const y = 38 + index * 17;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 14, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 6.5, COLOR.ink, true);
    doc.text(label, PAGE.margin + 4, y + 6);
    wrapped(doc, value, PAGE.margin + 4, y + 11, PAGE.width - PAGE.margin * 2 - 8, 6, COLOR.muted);
  });
  statusBox(doc, "NO HVAC EQUIPMENT OR DUCT ROUTES DESIGNED", "Room loads need verified openings, orientation, occupancy and envelope data. Obtain a qualified HVAC analysis and verify applicable local energy and ventilation requirements.", 171);
  titleBlock(doc, "Climate / HVAC Inputs — Not Engineered", "11/12", template.name, template.plotWidth, template.plotLength, date);

  // Sheet 12 — authentic geometry totals, cost status and review checklist.
  addSheet(doc, "PROJECT QUANTITIES & VERIFICATION CHECKLIST", "12/12", template.name, template.plotWidth, template.plotLength, date);
  rect(doc, PAGE.margin, 27, PAGE.width - PAGE.margin * 2, 34, COLOR.paleBlue, COLOR.blue, 0.3);
  setText(doc, 7, COLOR.blue, true);
  doc.text("GEOMETRY TOTALS — COMPUTED FROM SUPPLIED INPUTS ONLY", PAGE.margin + 4, 35);
  wrapped(doc, `Plot area: ${plotArea.toLocaleString()} ft² (${(plotArea * 0.092903).toFixed(2)} m²). Room-layout envelope: ${layoutWidth.toFixed(2)} × ${layoutLength.toFixed(2)} ft. ${template.rooms.length} room(s).`, PAGE.margin + 4, 43, PAGE.width - PAGE.margin * 2 - 8, 6.2);
  wrapped(doc, `Sum of scheduled room areas across ${hasFirstFloor ? "G + F1" : "the supplied level"}: ${roomArea.toFixed(2)} ft² (${(roomArea * 0.092903).toFixed(2)} m²). ${overlappingZones.length} same-level overlap(s); this is not built-up area or site coverage.`, PAGE.margin + 4, 53, PAGE.width - PAGE.margin * 2 - 8, 6.2);
  sectionTitle(doc, "COST / BOQ STATUS", PAGE.margin, 72);
  wrapped(doc, boq?.estimatedCostRange
    ? `Supplied estimate: ${boq.estimatedCostRange} — user-provided, not checked or endorsed.`
    : "No project-verified estimate, market rate or quantity take-off was supplied; cost is not estimated.", PAGE.margin + 2, 81, PAGE.width - PAGE.margin * 2 - 4, 6.5);
  if (boq?.majorItems?.length) {
    wrapped(doc, `User-provided BOQ lines: ${boq.majorItems.length}; their quantities, rates and amounts are unverified input.`, PAGE.margin + 2, 91, PAGE.width - PAGE.margin * 2 - 4, 6.2);
  }
  sectionTitle(doc, "PRE-DESIGN / REVIEW CHECKLIST", PAGE.margin, 105);
  const checks = [
    "Obtain boundary / level survey; verify dimensions, orientation, road edge and utilities.",
    "Confirm local planning rules, setbacks, coverage, FAR/FSI, access and parking.",
    "Confirm brief, storey count, levels, accessible routes, room and opening schedules.",
    "Complete site-specific geotechnical investigation before foundation design.",
    "Engage qualified professionals for structural, electrical, plumbing, fire and HVAC design.",
    "Verify current locally adopted codes and approvals; historical examples are drafting guidance only.",
    "Independently coordinate all dimensions, symbols, notes and calculations before use.",
  ];
  checks.forEach((line, index) => {
    const y = 113 + index * 9;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 8, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.light, 0.1);
    setText(doc, 6.2, COLOR.ink);
    doc.text(`[ ]  ${line}`, PAGE.margin + 3, y + 5.4, { maxWidth: PAGE.width - PAGE.margin * 2 - 6 });
  });
  statusBox(doc, "NOT A PERMIT SET, ENGINEERING DESIGN, BOQ OR CONSTRUCTION DOCUMENT", "All plans are schematic coordination aids. Obtain professional review, site verification and applicable approvals before any design, permit or construction use.", 184);
  titleBlock(doc, "Project Quantities & Verification Checklist", "12/12", template.name, template.plotWidth, template.plotLength, date);

  if (doc.getNumberOfPages() !== 12) {
    throw new Error(`CAD report sheet count is ${doc.getNumberOfPages()}, expected 12.`);
  }
  doc.save("ArchAI_Complete_Drawing_Set.pdf");
}