/**
 * ArchAI — project-specific CAD concept report generator.
 * The sheet hierarchy and schedules use drafting cues from the user-supplied
 * civil-engineering drawing chapter (pp. 1–5, 67 and 72); no code compliance
 * or engineering design is implied.
 */
import jsPDF from "jspdf";
import { drawConceptElevations, drawRoofStudy, drawRoomDiagram, drawSectionDiagram, drawServiceStudy, drawSewageFlow, drawStructuralGridStudy, drawStructuralSection } from "./cadGraphics";
import { buildCADProject, type CADProjectContext, type CADRoom } from "./cadProject";
export type { CADProjectContext } from "./cadProject";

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
  doc.text("PRELIMINARY COORDINATION", PAGE.margin + 3, y + 15.5);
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
  setText(doc, 5, COLOR.muted);
  doc.text("ArchAI", 178, y + 9);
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

function validScheduleRoom(room: CADRoom, plotWidth: number, plotLength: number) {
  return typeof room.name === "string" && Boolean(room.name.trim()) &&
    [room.x, room.y, room.width, room.length].every(Number.isFinite) &&
    room.x >= 0 && room.y >= 0 && room.width > 0 && room.length > 0 &&
    Number.isFinite(room.width * room.length) &&
    room.x + room.width <= plotWidth &&
    room.y + room.length <= plotLength &&
    (room.height === undefined || (Number.isFinite(room.height) && room.height >= 0));
}

function drawRoomScheduleTable(doc: jsPDF, rooms: CADRoom[], startIndex: number, rowCount: number,
  scheduleTop: number, plotWidth: number, plotLength: number) {
  const colX = [PAGE.margin + 1, PAGE.margin + 11, PAGE.margin + 89, PAGE.margin + 106, PAGE.margin + 128, PAGE.margin + 150, PAGE.margin + 171];
  const headings = ["REF", "ROOM", "LEVEL", "W mm", "L mm", "AREA m²", "HT ft"];
  rect(doc, PAGE.margin, scheduleTop, PAGE.width - PAGE.margin * 2, 7, COLOR.navy, COLOR.navy, 0);
  headings.forEach((heading, i) => {
    setText(doc, 5.5, COLOR.white, true);
    doc.text(heading, colX[i], scheduleTop + 4.8);
  });
  const rowHeight = 6;
  const endIndex = Math.min(rooms.length, startIndex + rowCount);
  for (let index = startIndex; index < endIndex; index += 1) {
    const room = rooms[index];
    const y = scheduleTop + 7 + (index - startIndex) * rowHeight;
    const valid = validScheduleRoom(room, plotWidth, plotLength);
    const unassigned = room.levelId === null || room.levelId === undefined;
    const fill = !valid ? COLOR.paleAmber : unassigned ? COLOR.paleAmber : index % 2 === 0 ? COLOR.light : COLOR.white;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, rowHeight, fill, valid ? COLOR.light : COLOR.amber, 0.1);
    const area = valid ? formatArea(room.width, room.length) : null;
    const roomName = typeof room.name === "string" && room.name.trim() ? room.name : "Unnamed room";
    const values = [
      String(index + 1),
      valid ? roomName : `${roomName} — INVALID INPUT`,
      room.levelId ?? "UNASSIGNED",
      valid ? String(Math.round(room.width * 304.8)) : "INVALID",
      valid ? String(Math.round(room.length * 304.8)) : "INVALID",
      area === null ? "INVALID" : (area * 0.092903).toFixed(2),
      !valid ? "INVALID" : room.height === undefined ? "Not set" : room.height === 0 ? "Open" : String(room.height),
    ];
    values.forEach((value, i) => {
      setText(doc, 5.2, valid && !unassigned ? COLOR.ink : COLOR.amber, i === 2 && unassigned);
      doc.text(value, colX[i], y + 4.1, { maxWidth: i === 1 ? 74 : 19 });
    });
  }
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

export function generateCADReport(opts: CADReportOptions): void {
  const { template, soilData, geoData, recommendations, analysisData, plotScan, projectContext, costEstimate } = opts;
  if (!template || !Number.isFinite(template.plotWidth) || !Number.isFinite(template.plotLength) ||
      template.plotWidth <= 0 || template.plotLength <= 0 ||
      !Number.isFinite(template.plotWidth * template.plotLength) ||
      !Array.isArray(template.rooms)) {
    throw new Error("CAD export needs a valid positive plot size and a project room array.");
  }
  const project = buildCADProject(template, projectContext ?? {}, plotScan ?? null);
  const roomLevelSources = project.rooms.map((room) => room.levelSource);
  const uniqueLevelSources = [...new Set(roomLevelSources)];
  const levelSourceSummary = uniqueLevelSources.length ? uniqueLevelSources.join(" + ") : "unspecified";
  const drawableRooms = project.rooms.filter(room =>
    room.levelId !== null && typeof room.name === "string" &&
    [room.x, room.y, room.width, room.length].every(Number.isFinite) &&
    room.width > 0 && room.length > 0 && room.x >= 0 && room.y >= 0 &&
    room.x + room.width <= template.plotWidth + 0.01 &&
    room.y + room.length <= template.plotLength + 0.01
  );
  const groundRooms = drawableRooms.filter(room => room.levelId === "G");
  const roomsAt = (levelId: "G" | "F1" | "F2" | "F3") =>
    drawableRooms.filter(room => room.levelId === levelId);
  const firstRooms = roomsAt("F1");
  const hasFirstFloor = project.levelCount > 1;
  if (!groundRooms.length) {
    project.validation.errors.push("No valid rooms are assigned to the ground floor; ground/site coordination is incomplete.");
  }
  const roomBounds = project.geometry.groundBounds ?? { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  const layoutWidth = roomBounds.maxX - roomBounds.minX;
  const layoutLength = roomBounds.maxY - roomBounds.minY;
  const plotArea = project.geometry.plotAreaSqFt ?? template.plotWidth * template.plotLength;
  const roomArea = project.geometry.sumRoomAreaSqFt ?? 0;
  const overlappingZones = project.validation.overlaps;
  const lastLevel = project.levels[project.levels.length - 1];
  const roofDatumM = project.vertical.roofLevelM ??
    (lastLevel?.elevationM !== null && lastLevel?.elevationM !== undefined &&
      project.vertical.floorToFloorM !== null
      ? lastLevel.elevationM + project.vertical.floorToFloorM
      : null);
  const roofDatumSource = project.vertical.roofLevelM !== null
    ? "user supplied"
    : roofDatumM !== null ? "derived" : "not supplied";
  const mainRoomRows = 24;
  const continuationRoomRows = 36;
  const roomScheduleContinuationCount = Math.max(0,
    Math.ceil((project.rooms.length - mainRoomRows) / continuationRoomRows));
  const extraFloorPages = Math.max(0, project.levelCount - 2);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const validationSections: { title: string; items: string[] }[] = [
    { title: "VALIDATION ERRORS", items: project.validation.errors.length ? project.validation.errors : ["No validation errors."] },
    { title: "VALIDATION WARNINGS", items: project.validation.warnings.length ? project.validation.warnings : ["No validation warnings."] },
    {
      title: "EXACT ROOM OVERLAPS",
      items: [
        `Total pairwise overlap area: ${project.geometry.overlapAreaSqFt.toFixed(2)} sq ft.`,
        ...(overlappingZones.length
          ? overlappingZones.map(overlap => `${overlap.first} / ${overlap.second} — ${overlap.levelId}, ${overlap.areaSqFt.toFixed(2)} sq ft`)
          : ["No same-floor overlaps detected."]),
      ],
    },
    {
      title: "INPUT PROVENANCE / GEOMETRY",
      items: [
        "Plot size: selected template; room coordinates: current project room inputs, including any editor changes.",
        project.geometry.layoutAutoFitted
          ? "Layout auto-fit applied to room coordinates and plan dimensions using supplied setback envelope; plan dimensions/areas are scaled derived schematic values, not measured dimensions."
          : "Layout auto-fit not applied; scheduled room dimensions use project room inputs.",
        `Room level assignment source by input: ${levelSourceSummary}.`,
        project.site.roadSource === "unknown"
          ? "Road side: unknown / not verified."
          : `Road side: ${project.site.roadSource} input (${project.site.roadSide}).`,
        `Setbacks: N ${projectContext?.setbackNorthFt ?? "not supplied"} / S ${projectContext?.setbackSouthFt ?? "not supplied"} / E ${projectContext?.setbackEastFt ?? "not supplied"} / W ${projectContext?.setbackWestFt ?? "not supplied"} ft.`,
        `Vertical inputs: ground FFL ${project.vertical.groundFFLM ?? "not supplied"} m; floor-to-floor ${project.vertical.floorToFloorM ?? "not supplied"} m; roof datum ${roofDatumM === null ? "not supplied" : `${roofDatumM} m (${roofDatumSource})`}.`,
        `Opening sizes: door ${project.openings.doorWidthMm ?? "not supplied"} × ${project.openings.doorHeightMm ?? "not supplied"} mm; window ${project.openings.windowWidthMm ?? "not supplied"} × ${project.openings.windowHeightMm ?? "not supplied"} mm. Positions remain unprovided.`,
        "Coordination export only; no engineered foundation, MEP or permit readiness is represented.",
      ],
    },
  ];
  const validationLinesPerPage = 58;
  const validationPageLines: string[][] = [[]];
  setText(doc, 6, COLOR.ink);
  let currentValidationSection = "";
  const startValidationPage = () => {
    validationPageLines.push([]);
    currentValidationSection = "";
  };
  const addValidationSectionHeader = (title: string) => {
    if (currentValidationSection === title) return;
    if (validationPageLines[validationPageLines.length - 1].length >= validationLinesPerPage) startValidationPage();
    validationPageLines[validationPageLines.length - 1].push(`§${title}`);
    currentValidationSection = title;
  };
  validationSections.forEach((section) => section.items.forEach((item) => {
    const wrappedLines = doc.splitTextToSize(item, PAGE.width - PAGE.margin * 2 - 8) as string[];
    addValidationSectionHeader(section.title);
    wrappedLines.forEach((line) => {
      if (validationPageLines[validationPageLines.length - 1].length >= validationLinesPerPage) {
        startValidationPage();
        addValidationSectionHeader(section.title);
      }
      validationPageLines[validationPageLines.length - 1].push(line);
    });
  }));
  const validationPageCount = validationPageLines.length;
  const pageCount = 14 + roomScheduleContinuationCount + extraFloorPages + validationPageCount;
  const validationStartPage = 15 + roomScheduleContinuationCount + extraFloorPages;
  const sheetNumber = (base: number) => base <= 4 ? base :
    base <= 6 ? base + roomScheduleContinuationCount :
      base + roomScheduleContinuationCount + extraFloorPages;
  const sheetTag = (base: number) => `${String(sheetNumber(base)).padStart(2, "0")}/${pageCount}`;
  const levelLabel = project.levelCount === 1 ? "G" : `G+${project.levelCount - 1}`;
  const criticalGeometryError = project.validation.errors.length > 0;
  if (costEstimate && (![costEstimate.total, costEstimate.construction, costEstimate.electrical, costEstimate.plumbing]
    .every((amount) => Number.isFinite(amount) && amount >= 0))) {
    throw new Error("CAD export received an invalid cost estimate. Check the project's pricing data.");
  }

  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const plotScanData = plotScan ?? null;
  const structural = analysisData?.structuralReport;
  const electrical = analysisData?.mepReport?.electrical;
  const plumbing = analysisData?.mepReport?.plumbing;
  const hvac = analysisData?.mepReport?.hvac;
  const boq = analysisData?.boqSummary;
  const compliance = analysisData?.codeCompliance;
  // Sheet 01 — project cover and index.
  rect(doc, 0, 0, PAGE.width, 58, COLOR.navy, COLOR.navy, 0);
  rect(doc, 0, 58, PAGE.width, 2.5, COLOR.blue, COLOR.blue, 0);
  setText(doc, 27, COLOR.white, true);
  doc.text("ArchAI", PAGE.margin, 25);
  setText(doc, 9, COLOR.white);
  doc.text("Project-specific architectural concept drawing set", PAGE.margin, 37);
  setText(doc, 6.5, COLOR.white);
  doc.text("Drafting cues: user-supplied chapter pp. 1–5, 67 & 72. This is not code certification.", PAGE.margin, 46);
  setText(doc, 5.8, COLOR.amber, true);
  doc.text("PRELIMINARY COORDINATION ONLY — NOT FOR PERMIT OR CONSTRUCTION", PAGE.margin, 54);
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
    ["ROAD / ORIENTATION", project.site.roadSide
      ? `${project.site.roadSide.toUpperCase()} road; schematic north-up`
      : "North unknown"],
    ["ROOMS / LEVELS", `${project.rooms.length} / ${levelLabel} (${levelSourceSummary})`],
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
  const indexRows: [string, string, string][] = [
    ["A-001", "Cover sheet & drawing index", sheetTag(1)],
    ["A-002", "Site plan — plot boundary / survey inputs", sheetTag(2)],
    ["A-003", "Project room layout concept", sheetTag(3)],
    ["A-004", "Room & opening coordination schedule", sheetTag(4)],
    ...(roomScheduleContinuationCount > 0
      ? [[
        "A-004C",
        `Room schedule continuations (${roomScheduleContinuationCount} sheets)`,
        `${String(5).padStart(2, "0")}-${String(4 + roomScheduleContinuationCount).padStart(2, "0")}/${pageCount}`,
      ] as [string, string, string]]
      : []),
    ["A-005", hasFirstFloor ? "F1 room layout — schematic" : "Facade study — ground-only project", sheetTag(5)],
    ["A-006", "Front / side elevations & section study", sheetTag(6)],
    ...project.levels.slice(2).map((level, index) =>
      [`A-00${7 + index}`, `${level.label} room layout — schematic`,
        `${String(7 + roomScheduleContinuationCount + index).padStart(2, "0")}/${pageCount}`] as [string, string, string]),
    ["S-001", "Beam / pillar reference grid study", sheetTag(7)],
    ["S-002", "Foundation plan / assembly study", sheetTag(8)],
    ["E-001", "Electrical service connection study", sheetTag(9)],
    ["P-001", "Plumbing / wet-zone connection study", sheetTag(10)],
    ["D-001", "Sewage / drainage connection concept", sheetTag(11)],
    ["R-001", "Roof planning / drainage inputs", sheetTag(12)],
    ["M-001", "Ventilation / HVAC zone study", sheetTag(13)],
    ["G-001", "Project budget & verification checklist", sheetTag(14)],
    [`G-002${validationPageCount > 1 ? "+" : ""}`,
      validationPageCount > 1 ? `Validation & provenance (${validationPageCount} sheets)` : "Validation & input provenance",
      validationPageCount > 1
        ? `${String(validationStartPage).padStart(2, "0")}-${String(validationStartPage + validationPageCount - 1).padStart(2, "0")}/${pageCount}`
        : `${String(validationStartPage).padStart(2, "0")}/${pageCount}`],
  ];
  indexRows.forEach(([number, title, pageRef], index) => {
    const rowHeight = Math.min(5.6, 82 / indexRows.length);
    const y = 105 + index * rowHeight;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, rowHeight - 0.2, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.light, 0.1);
    const textY = y + Math.min(3.9, rowHeight - 1.4);
    setText(doc, Math.min(6, rowHeight * 1.15), COLOR.blue, true);
    doc.text(number, PAGE.margin + 2, textY);
    setText(doc, Math.min(6.2, rowHeight * 1.15), COLOR.ink);
    doc.text(title, PAGE.margin + 25, textY, { maxWidth: PAGE.width - PAGE.margin * 2 - 62 });
    setText(doc, 5.5, COLOR.muted);
    doc.text(pageRef, PAGE.width - PAGE.margin - 2, y + rowHeight - 1.2, { align: "right" });
  });
  statusBox(doc, criticalGeometryError ? "PRELIMINARY COORDINATION — NOT READY" : "SCOPE",
    `${criticalGeometryError ? `${project.validation.errors.length} geometry/input error(s); ` : ""}Full errors, warnings, exact overlaps and input provenance are on G-002${validationPageCount > 1 ? " and continuation sheets" : ""}. Project levels: ${levelLabel}.`, 194);
  sectionTitle(doc, "PROJECT CONTEXT / DESIGN BASIS", PAGE.margin, 232);
  wrapped(doc, `Location: ${geoData?.location || "TBD"}  |  District: ${geoData?.district || "TBD"}  |  State: ${geoData?.state || "TBD"}  |  Local authority: ${geoData?.localAuthority || "TBD"}.`, PAGE.margin, 239, 185, 6);
  wrapped(doc, `Review basis: ${geoData?.applicableRegulations?.join("; ") || "Local code basis to be confirmed"}. ${Object.values(projectContext || {}).filter(Boolean).length} additional context field(s) supplied; AI analysis notes are unverified.`, PAGE.margin, 250, 185, 6);
  titleBlock(doc, "Cover Sheet & Drawing Index", sheetTag(1), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 02 — plot dimensions and surveyed context only.
  addSheet(doc, "SITE PLAN — PLOT / CONTEXT INPUTS", sheetTag(2), template.name, template.plotWidth, template.plotLength, date);
  const siteX = 30, siteY = 35, siteMaxW = 105, siteMaxH = 118;
  const siteScale = Math.min(siteMaxW / template.plotWidth, siteMaxH / template.plotLength);
  const siteW = template.plotWidth * siteScale;
  const siteH = template.plotLength * siteScale;
  const siteLeft = siteX + (siteMaxW - siteW) / 2;
  const siteTop = siteY + (siteMaxH - siteH) / 2;
  rect(doc, siteLeft, siteTop, siteW, siteH, COLOR.light, COLOR.ink, 0.6);
  const setbackEnvelope = project.site.envelope;
  if (setbackEnvelope) {
    const envelopeX = siteLeft + setbackEnvelope.x * siteScale;
    const envelopeY = siteTop + setbackEnvelope.y * siteScale;
    setStroke(doc, COLOR.blue, 0.5);
    doc.setLineDashPattern([1.5, 1], 0);
    doc.rect(envelopeX, envelopeY, setbackEnvelope.width * siteScale, setbackEnvelope.length * siteScale);
    doc.setLineDashPattern([], 0);
    setText(doc, 5.5, COLOR.blue, true);
    doc.text(`BUILDABLE ENVELOPE ${setbackEnvelope.width.toFixed(2)} × ${setbackEnvelope.length.toFixed(2)} ft`,
      envelopeX + setbackEnvelope.width * siteScale / 2, envelopeY + setbackEnvelope.length * siteScale / 2,
      { align: "center", maxWidth: Math.max(8, setbackEnvelope.width * siteScale - 2) });
  } else if (project.geometry.groundBounds) {
    const envelopeX = siteLeft + roomBounds.minX * siteScale;
    const envelopeY = siteTop + roomBounds.minY * siteScale;
    setStroke(doc, COLOR.blue, 0.5);
    doc.setLineDashPattern([1.5, 1], 0);
    doc.rect(envelopeX, envelopeY, layoutWidth * siteScale, layoutLength * siteScale);
    doc.setLineDashPattern([], 0);
    setText(doc, 5.5, COLOR.blue, true);
    doc.text("GROUND ROOM EXTENTS — NOT BUILDABLE ENVELOPE",
      envelopeX + layoutWidth * siteScale / 2, envelopeY + layoutLength * siteScale / 2,
      { align: "center", maxWidth: Math.max(8, layoutWidth * siteScale - 2) });
  }
  setText(doc, 5, COLOR.muted, true);
  doc.text("PLOT DIMENSIONS / NOT A SURVEYED BOUNDARY", siteLeft + siteW / 2, siteTop + 8, { align: "center", maxWidth: siteW - 2 });
  const roadSide = project.site.roadSide;
  if (roadSide) {
    setText(doc, 6, COLOR.navy, true);
    doc.text("N ↑", siteLeft + siteW - 2, Math.max(25, siteTop - 3), { align: "right" });
  }
  if (roadSide) {
    const roadBand = 4;
    const roadRect = roadSide === "north"
      ? [siteLeft, siteTop - roadBand, siteW, roadBand]
      : roadSide === "south"
        ? [siteLeft, siteTop + siteH, siteW, roadBand]
        : roadSide === "west"
          ? [siteLeft - roadBand, siteTop, roadBand, siteH]
          : [siteLeft + siteW, siteTop, roadBand, siteH];
    rect(doc, roadRect[0], roadRect[1], roadRect[2], roadRect[3], COLOR.road, COLOR.line, 0.25);
    setText(doc, 4.8, project.site.roadSource === "explicit" ? COLOR.navy : COLOR.muted, true);
    doc.text(`ROAD — ${project.site.roadSource === "explicit" ? "USER INPUT" : "PLOT SCAN"} (${roadSide.toUpperCase()})`,
      roadSide === "east" ? siteLeft + siteW + 5 : roadSide === "west" ? siteLeft - 5 : siteLeft + siteW / 2,
      roadSide === "north" ? siteTop - 1.5 : roadSide === "south" ? siteTop + siteH + roadBand - 0.5 : siteTop + siteH / 2,
      { align: roadSide === "east" ? "left" : roadSide === "west" ? "right" : "center" });
  } else {
    setText(doc, 6, COLOR.muted, true);
    doc.text("Road side not verified", siteLeft + siteW / 2, siteTop + siteH / 2, { align: "center" });
  }
  if (project.site.entranceSide && roadSide) {
    const side = project.site.entranceSide;
    const entranceX = side === "west" ? siteLeft : side === "east" ? siteLeft + siteW : siteLeft + siteW / 2;
    const entranceY = side === "north" ? siteTop : side === "south" ? siteTop + siteH : siteTop + siteH / 2;
    doc.setFillColor(...COLOR.green);
    doc.circle(entranceX, entranceY, 2.1, "F");
    setText(doc, 4.8, COLOR.green, true);
    doc.text(`ENTRANCE ${side.toUpperCase()}`, entranceX + (side === "west" ? 3 : side === "east" ? -3 : 0),
      entranceY + (side === "north" ? 5 : side === "south" ? -3 : 1.5),
      { align: side === "east" ? "right" : "center" });
  }
  if (project.site.roadSource !== "explicit" && plotScanData?.roadSidesImageRelative?.length) {
    setText(doc, 6, COLOR.blue, true);
    doc.text(`ROAD(S) IN IMAGE: ${plotScanData.roadSidesImageRelative.join(", ").toUpperCase()}`, 30, 169, { maxWidth: 102 });
  }
  setText(doc, 6, COLOR.ink, true);
  doc.text(`${template.plotWidth} ft`, siteLeft + siteW / 2, siteTop + siteH + 12, { align: "center" });
  doc.text(`${template.plotLength} ft`, siteLeft + siteW + 5, siteTop + siteH / 2, { angle: 90, align: "center" });
  setText(doc, 5, COLOR.muted, true);
  doc.text(roadSide
    ? "NORTH UP — SCHEMATIC ASSUMPTION; ROOM GRID NOT GEOREFERENCED"
    : "NORTH UNKNOWN — TEMPLATE GRID NOT GEOREFERENCED",
    siteLeft, siteTop + siteH + 19, { maxWidth: siteMaxW });
  graphicScale(doc, siteLeft, siteTop + siteH + 23, siteScale);
  sectionTitle(doc, "SITE DATA / UNVERIFIED", 145, 36, 53);
  const neighbour = (side: "north" | "south" | "east" | "west") =>
    project.site.roadSide === side
      ? `Road — ${project.site.roadSource === "explicit" ? "explicit user input" : "plot scan"}`
      : plotScanData?.surroundings?.[side] ?? "Not provided";
  const neighbourData: [string, string][] = roadSide
    ? [
      ["North neighbour", neighbour("north")],
      ["South neighbour", neighbour("south")],
      ["East neighbour", neighbour("east")],
      ["West neighbour", neighbour("west")],
    ]
    : [[
      "Adjacent context — direction unverified",
      Object.values(plotScanData?.surroundings ?? {}).filter(Boolean).join("; ") || "Not provided",
    ]];
  const siteData: [string, string][] = [
    ["Plot shape", plotScanData?.plotShape ?? "Not surveyed"],
    ["Road direction / source", roadSide ? `${roadSide.toUpperCase()} / ${project.site.roadSource}` : "Not verified"],
    ["Topography", plotScanData?.topography ?? "Not surveyed"],
    ...neighbourData,
    ["Setbacks / envelope", project.site.setbacks
      ? `N ${project.site.setbacks.north} / S ${project.site.setbacks.south} / E ${project.site.setbacks.east} / W ${project.site.setbacks.west} ft`
      : projectContext?.setbackNorthFt !== undefined || projectContext?.setbackSouthFt !== undefined ||
        projectContext?.setbackEastFt !== undefined || projectContext?.setbackWestFt !== undefined
        ? "Partial setbacks supplied; missing values not inferred."
        : supplied(projectContext?.sitePlanning) || (compliance?.setbacks ? `AI note: ${compliance.setbacks}` : "Not supplied")],
    ["Ground room extents", project.geometry.groundBounds ? "Dashed extents; not wall or surveyed footprint" : "No assigned ground-floor room extents"],
    ...(project.site.entranceSide
      ? [["Entrance side", roadSide ? project.site.entranceSide.toUpperCase() : `${project.site.entranceSide.toUpperCase()} input; not plotted`] as [string, string]]
      : []),
  ];
  siteData.forEach(([key, value], index) => {
    const y = 44 + index * 18;
    setText(doc, 5.8, COLOR.muted, true);
    doc.text(key, 145, y);
    wrapped(doc, value, 145, y + 5, 53, 5.7);
    if (index < siteData.length - 1) rule(doc, 145, y + 11, 198, y + 11, COLOR.light, 0.3);
  });
  statusBox(doc, "SURVEY / PLANNING COORDINATION", `The room grid uses template coordinates and is not georeferenced. ${roadSide ? "North-up is a schematic diagram assumption based on the cardinal road input." : "North is unknown; no north arrow is shown."} Verify plot corners, orientation, setbacks, ground levels, road width and authority rules before setting out.`, 222);
  titleBlock(doc, "Site Plan — Plot / Context Inputs", sheetTag(2), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 03 — dynamic plan from the provided room geometry.
  addSheet(doc, "PROJECT ROOM LAYOUT — SCHEMATIC", sheetTag(3), template.name, template.plotWidth, template.plotLength, date);
  const planScale = drawRoomDiagram(doc, groundRooms, project.rooms,
    { x: 23, y: 33, width: 164, height: 173 }, "architectural", project.geometry.layoutAutoFitted);
  setText(doc, 6.5, COLOR.navy, true);
  doc.text(project.geometry.groundBounds
    ? `Ground room extents: ${layoutWidth.toFixed(2)} × ${layoutLength.toFixed(2)} ft${project.geometry.layoutAutoFitted ? " (auto-fit derived)" : ""}`
    : "No ground-floor room assignment supplied.", PAGE.margin, 220);
  setText(doc, 5.8, COLOR.muted);
  doc.text("Room zones follow assigned G-level coordinates. Opening positions, wall construction and circulation are not established here.", PAGE.margin, 227, { maxWidth: PAGE.width - PAGE.margin * 2 });
  graphicScale(doc, PAGE.margin, 240, planScale);
  setText(doc, 5.8, COLOR.muted);
  doc.text("Review normalized room levels and full validation on G-002.", 65, 242);
  if (overlappingZones.length) {
    setText(doc, 5.8, COLOR.amber);
    doc.text(`${overlappingZones.length} same-level room overlap(s); see exact pairs and areas on G-002.`, PAGE.margin, 250);
  }
  titleBlock(doc, "Project Room Layout — Schematic", sheetTag(3), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 04 — all supplied rooms, plus an explicit opening-data gap.
  addSheet(doc, "ROOM & OPENING COORDINATION SCHEDULE", sheetTag(4), template.name, template.plotWidth, template.plotLength, date);
  sectionTitle(doc, "OPENING SIZE SCHEDULE — POSITIONS NOT PROVIDED", PAGE.margin, 26);
  const openingRows = [
    ["Door", project.openings.doorWidthMm, project.openings.doorHeightMm],
    ["Window", project.openings.windowWidthMm, project.openings.windowHeightMm],
  ] as const;
  openingRows.forEach(([kind, width, height], index) => {
    const y = 31 + index * 10;
    rect(doc, PAGE.margin, y, PAGE.width - PAGE.margin * 2, 8.5, index % 2 === 0 ? COLOR.light : COLOR.white, COLOR.line, 0.15);
    setText(doc, 5.8, COLOR.ink, true);
    doc.text(kind, PAGE.margin + 3, y + 5.5);
    setText(doc, 5.8, COLOR.ink);
    doc.text(width === null ? "Not supplied" : `${width} mm`, PAGE.margin + 49, y + 5.5);
    doc.text(height === null ? "Not supplied" : `${height} mm`, PAGE.margin + 92, y + 5.5);
    setText(doc, 5.5, COLOR.muted);
    doc.text("Position: not supplied", PAGE.margin + 137, y + 5.5);
  });
  setText(doc, 5, COLOR.muted, true);
  doc.text("TYPE", PAGE.margin + 3, 30);
  doc.text("WIDTH", PAGE.margin + 49, 30);
  doc.text("HEIGHT", PAGE.margin + 92, 30);
  doc.text("LOCATION", PAGE.margin + 137, 30);
  sectionTitle(doc, `ROOM SCHEDULE — ${project.geometry.layoutAutoFitted ? "W/L/AREA AUTO-FIT DERIVED" : "PROJECT INPUT DIMENSIONS"}`,
    PAGE.margin, 56);
  const scheduleTop = 62;
  drawRoomScheduleTable(doc, project.rooms, 0, mainRoomRows, scheduleTop,
    template.plotWidth, template.plotLength);
  const openingSizes = [
    project.openings.doorWidthMm !== null || project.openings.doorHeightMm !== null
      ? `Door user-supplied size: ${project.openings.doorWidthMm ?? "not supplied"} × ${project.openings.doorHeightMm ?? "not supplied"} mm`
      : "Door size: not supplied",
    project.openings.windowWidthMm !== null || project.openings.windowHeightMm !== null
      ? `Window user-supplied size: ${project.openings.windowWidthMm ?? "not supplied"} × ${project.openings.windowHeightMm ?? "not supplied"} mm`
      : "Window size: not supplied",
  ].join(". ");
  statusBox(doc, "OPENINGS / ZONE COORDINATION",
    `${openingSizes}. Opening positions, counts and fire ratings remain unprovided. ${overlappingZones.length
      ? `${overlappingZones.length} same-floor overlap(s); all pairs and areas are listed on G-002.`
      : "No same-level zone overlaps found."} ${project.geometry.layoutAutoFitted
      ? "Displayed room dimensions are auto-fit derived from the template and setback envelope; verify by survey."
      : "Room dimensions are project inputs converted from feet; confirm by survey."}`, 222);
  titleBlock(doc, "Room & Opening Coordination Schedule", sheetTag(4), template.name, template.plotWidth, template.plotLength, date);

  for (let continuation = 0; continuation < roomScheduleContinuationCount; continuation += 1) {
    const startIndex = mainRoomRows + continuation * continuationRoomRows;
    const endIndex = Math.min(project.rooms.length, startIndex + continuationRoomRows);
    const sheet = 5 + continuation;
    addSheet(doc, "ROOM SCHEDULE — CONTINUED", `${String(sheet).padStart(2, "0")}/${pageCount}`,
      template.name, template.plotWidth, template.plotLength, date);
    sectionTitle(doc, `ROOM SCHEDULE CONTINUED — ROOMS ${startIndex + 1}–${endIndex}`,
      PAGE.margin, 26);
    drawRoomScheduleTable(doc, project.rooms, startIndex, continuationRoomRows, 34,
      template.plotWidth, template.plotLength);
    titleBlock(doc, "Room & Opening Schedule — Continued", `04C${continuation + 1}`,
      template.name, template.plotWidth, template.plotLength, date);
  }

  // Sheet 05 — normalized first-floor room assignments.
  addSheet(doc, hasFirstFloor ? "F1 ROOM LAYOUT — SCHEMATIC" : "FACADE STUDY — GROUND-ONLY PROJECT",
    sheetTag(5), template.name, template.plotWidth, template.plotLength, date);
  if (hasFirstFloor && firstRooms.length) {
    const upperBounds = firstRooms.reduce((bounds, room) => ({
      minX: Math.min(bounds.minX, room.x), minY: Math.min(bounds.minY, room.y),
      maxX: Math.max(bounds.maxX, room.x + room.width), maxY: Math.max(bounds.maxY, room.y + room.length),
    }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
    const upperWidth = upperBounds.maxX - upperBounds.minX;
    const upperLength = upperBounds.maxY - upperBounds.minY;
    const upperScale = drawRoomDiagram(doc, firstRooms, project.rooms,
      { x: 23, y: 33, width: 164, height: 173 }, "architectural", project.geometry.layoutAutoFitted);
    setText(doc, 6.5, COLOR.navy, true);
    doc.text(`F1 room extents: ${upperWidth.toFixed(2)} × ${upperLength.toFixed(2)} ft${project.geometry.layoutAutoFitted ? " (auto-fit derived)" : ""}`, PAGE.margin, 220);
    graphicScale(doc, PAGE.margin, 239, upperScale);
    setText(doc, 5.8, COLOR.muted);
    doc.text(`F1 rooms use normalized project assignments${project.geometry.layoutAutoFitted ? "; shown dimensions are auto-fit derived" : ""}. Verify stairs, terraces, wall construction and opening locations.`, PAGE.margin, 227,
      { maxWidth: PAGE.width - PAGE.margin * 2 });
    statusBox(doc, "PRELIMINARY FLOOR COORDINATION", `Room zones are assigned, but no structural slab, facade, opening placement or roof detail is established. ${project.geometry.layoutAutoFitted ? "Plan dimensions are auto-fit derived, not measured." : "Dimensions are project inputs, not a measured survey."}`, 242);
  } else if (hasFirstFloor) {
    setText(doc, 8, COLOR.amber, true);
    doc.text("No rooms are assigned to F1.", PAGE.margin, 48);
    wrapped(doc, "The project declares an upper level, but its room assignments are absent or unresolved. See validation on G-002.", PAGE.margin, 58, 180, 7);
  } else {
    drawConceptElevations(doc, { x: PAGE.margin, y: 34, width: PAGE.width - PAGE.margin * 2, height: 160 },
      layoutWidth, project.levelCount, template.style);
    statusBox(doc, "FACADE DATA TO COMPLETE", [projectContext?.floorLevels, projectContext?.openings, projectContext?.facade].some(Boolean)
      ? `Provided context: ${[projectContext?.floorLevels, projectContext?.openings, projectContext?.facade].filter(Boolean).join("; ").slice(0, 260)}. Verify before drafting measured elevation geometry.`
      : "Provide intended storeys, surveyed ground datum, floor/ceiling levels, opening schedule, facade brief, materials and orientation to turn this coordination diagram into a measured elevation.", 208);
  }
  titleBlock(doc, hasFirstFloor ? "F1 Room Layout — Schematic" : "Facade Study — Ground-Only Project",
    sheetTag(5), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 06 — visible facade studies and section, without invented construction dimensions.
  addSheet(doc, "FRONT / SIDE ELEVATIONS & SECTION STUDY", sheetTag(6), template.name, template.plotWidth, template.plotLength, date);
  drawConceptElevations(doc, { x: PAGE.margin, y: 29, width: PAGE.width - PAGE.margin * 2, height: 106 },
    layoutWidth, project.levelCount, template.style);
  sectionTitle(doc, "LONGITUDINAL SECTION STUDY — NTS", PAGE.margin, 144);
  drawSectionDiagram(doc, { x: PAGE.margin, y: 148, width: PAGE.width - PAGE.margin * 2, height: 78 },
    project.levels, { ...project.vertical, roofLevelM: roofDatumM, roofDatumSource }, template.name);
  wrapped(doc, [supplied(projectContext?.floorLevels), supplied(projectContext?.openings),
    supplied(projectContext?.facade)].filter(Boolean).join("  |  ") ||
    `${project.vertical.groundFFLM === null ? "Ground FFL not supplied" : "Ground FFL supplied"}; floor elevations derive from project inputs where possible. Elevation motifs follow selected style and are not measured.`,
    PAGE.margin, 233, 184, 5.5, COLOR.muted);
  const openingDimensionNote = project.openings.doorWidthMm !== null || project.openings.doorHeightMm !== null ||
    project.openings.windowWidthMm !== null || project.openings.windowHeightMm !== null
    ? "Supplied opening sizes are listed on A-004; positions are still unprovided. "
    : "Opening sizes and positions are not supplied. ";
  statusBox(doc, "ELEVATION / SECTION COORDINATION", `${openingDimensionNote}Confirm facade orientation and section cut. Elevation motifs are stylized and not dimensioned; section vertical spacing is diagrammatic.`, 239);
  titleBlock(doc, "Elevations & Section Study", sheetTag(6), template.name, template.plotWidth, template.plotLength, date);

  // Additional normalized level plans are inserted after A-006.
  project.levels.slice(2).forEach((level, index) => {
    const sheet = 7 + roomScheduleContinuationCount + index;
    const levelRooms = roomsAt(level.id);
    addSheet(doc, `${level.label.toUpperCase()} ROOM LAYOUT — SCHEMATIC`,
      `${String(sheet).padStart(2, "0")}/${pageCount}`, template.name, template.plotWidth, template.plotLength, date);
    if (levelRooms.length) {
      const levelScale = drawRoomDiagram(doc, levelRooms, project.rooms,
        { x: 23, y: 33, width: 164, height: 173 }, "architectural", project.geometry.layoutAutoFitted);
      const bounds = levelRooms.reduce((b, room) => ({
        minX: Math.min(b.minX, room.x), minY: Math.min(b.minY, room.y),
        maxX: Math.max(b.maxX, room.x + room.width), maxY: Math.max(b.maxY, room.y + room.length),
      }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
      setText(doc, 6.5, COLOR.navy, true);
      doc.text(`${level.id} room extents: ${(bounds.maxX - bounds.minX).toFixed(2)} × ${(bounds.maxY - bounds.minY).toFixed(2)} ft${project.geometry.layoutAutoFitted ? " (auto-fit derived)" : ""}`, PAGE.margin, 220);
      graphicScale(doc, PAGE.margin, 239, levelScale);
      wrapped(doc, `Rooms use normalized ${level.id} assignments. Floor elevation: ${level.elevationM === null ? "not supplied/derived" : `${level.elevationM.toFixed(2)} m`}.${project.geometry.layoutAutoFitted ? " Room dimensions are auto-fit derived." : ""}`,
        65, 227, 130, 5.8, COLOR.muted);
    } else {
      setText(doc, 8, COLOR.amber, true);
      doc.text(`No rooms are assigned to ${level.id}.`, PAGE.margin, 48);
      wrapped(doc, `The project declares ${level.label}, but its room assignments are absent or unresolved. See G-002 validation summary.`,
        PAGE.margin, 58, 180, 7);
    }
    titleBlock(doc, `${level.label} Room Layout — Schematic`, `${String(sheet).padStart(2, "0")}/${pageCount}`,
      template.name, template.plotWidth, template.plotLength, date);
  });

  // Sheet 07 — spatial basis for structural grid coordination, without fabricated columns.
  addSheet(doc, "BEAM / PILLAR REFERENCE GRID STUDY", sheetTag(7), template.name, template.plotWidth, template.plotLength, date);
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
  titleBlock(doc, "Beam / Pillar Reference Grid Study", sheetTag(7), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 08 — reference plan and symbolic assembly; footing locations are not invented.
  addSheet(doc, "FOUNDATION PLAN / ASSEMBLY STUDY", sheetTag(8), template.name, template.plotWidth, template.plotLength, date);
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
  titleBlock(doc, "Foundation Plan / Assembly Study", sheetTag(8), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 09 — spatial electrical coordination without invented circuits.
  addSheet(doc, "ELECTRICAL SERVICE CONNECTION STUDY", sheetTag(9), template.name, template.plotWidth, template.plotLength, date);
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
  titleBlock(doc, "Electrical Service Connection Study", sheetTag(9), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 10 — wet-zone coordination, not invented routes.
  addSheet(doc, "PLUMBING / WET-ZONE CONNECTION STUDY", sheetTag(10), template.name, template.plotWidth, template.plotLength, date);
  drawServiceStudy(doc, groundRooms, { x: 23, y: 32, width: 164, height: 121 }, "plumbing");
  wrapped(doc, "W = wet/kitchen room-name cue. Dashed spokes show service relationships only, not pipes, fixtures, supply source, stack positions, gradients or connection locations.", PAGE.margin, 161, 185, 6);
  const wetRoomNames = project.rooms.map((room, index) =>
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
  titleBlock(doc, "Plumbing / Wet-Zone Connection Study", sheetTag(10), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 11 — room-derived sanitary sources and an explicit unlocated outfall.
  addSheet(doc, "SEWAGE / DRAINAGE CONNECTION CONCEPT", sheetTag(11), template.name, template.plotWidth, template.plotLength, date);
  drawRoomDiagram(doc, groundRooms, project.rooms, { x: 23, y: 29, width: 164, height: 120 },
    "plumbing", project.geometry.layoutAutoFitted);
  sectionTitle(doc, "SANITARY FLOW / CONNECTION STUDY", PAGE.margin, 161);
  drawSewageFlow(doc, project.rooms, { x: PAGE.margin, y: 168, width: PAGE.width - PAGE.margin * 2, height: 65 });
  statusBox(doc, "SEWAGE DESIGN DATA TO COMPLETE", supplied(projectContext?.sewage) ||
    "Verify fixture counts, stacks, chamber locations, pipe sizes, invert levels, grades and the authority-approved sewer or on-site sanitation connection.", 238);
  titleBlock(doc, "Sewage / Drainage Connection Concept", sheetTag(11), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 12 — roof envelope projected from known room extents, never a designed roof shape.
  addSheet(doc, "ROOF PLANNING / DRAINAGE INPUTS", sheetTag(12), template.name, template.plotWidth, template.plotLength, date);
  drawRoofStudy(doc, groundRooms, { x: PAGE.margin, y: 30, width: PAGE.width - PAGE.margin * 2, height: 167 },
    projectContext?.roof || projectContext?.facade);
  sectionTitle(doc, "ROOF / WATER MANAGEMENT REGISTER", PAGE.margin, 208);
  wrapped(doc, supplied(projectContext?.roof) || supplied(projectContext?.facade) ||
    "Roof material, slope, ridge, parapet, outlet locations, rainwater routes and waterproofing are not supplied.", PAGE.margin, 218, 185, 6.3);
  statusBox(doc, "ROOF DESIGN DATA TO COMPLETE", "Coordinate the roof assembly and load-bearing structure with verified floor levels, slope and rainwater disposal. The dashed outline is the room envelope, not a designed roof edge.", 238);
  titleBlock(doc, "Roof Planning / Drainage Inputs", sheetTag(12), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 13 — graphical ventilation zone study plus climate inputs, not equipment design.
  addSheet(doc, "VENTILATION / HVAC ZONE STUDY", sheetTag(13), template.name, template.plotWidth, template.plotLength, date);
  drawServiceStudy(doc, groundRooms, { x: 23, y: 29, width: 164, height: 111 }, "hvac");
  wrapped(doc, "V = habitable-room ventilation review cue. Dashed spokes are not ducts, refrigerant piping, exhaust paths or located units.", PAGE.margin, 146, 185, 5.8);
  const climateInputs: [string, string][] = [
    ["Project climate", geoData?.climate ?? "Not supplied"],
    ["Cooling load", hvac?.coolingLoad ?? "Not calculated"],
    ["Passive design notes", hvac?.passiveStrategies?.join("; ") ?? "Not supplied"],
    ["Ventilation notes", hvac?.ventilationNote ?? "Not supplied"],
    ["Equipment / duct routes", "Not selected or placed"],
    ["Openings / solar exposure", project.openings.doorWidthMm !== null ||
      project.openings.doorHeightMm !== null || project.openings.windowWidthMm !== null ||
      project.openings.windowHeightMm !== null
      ? "Sizes supplied where listed on A-004; positions / orientation / solar exposure not assessed"
      : "Opening sizes / positions not supplied; solar exposure not assessed"],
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
  titleBlock(doc, "Ventilation / HVAC Zone Study", sheetTag(13), template.name, template.plotWidth, template.plotLength, date);

  // Sheet 14 — the same illustrative budget displayed in the project's Cost tab.
  addSheet(doc, "PROJECT BUDGET & VERIFICATION CHECKLIST", sheetTag(14), template.name, template.plotWidth, template.plotLength, date);
  rect(doc, PAGE.margin, 27, PAGE.width - PAGE.margin * 2, 34, COLOR.paleBlue, COLOR.blue, 0.3);
  setText(doc, 7, COLOR.blue, true);
  doc.text("GEOMETRY TOTALS — NORMALIZED PROJECT MODEL", PAGE.margin + 4, 35);
  wrapped(doc, `Plot area: ${plotArea.toLocaleString()} ft² (${(plotArea * 0.092903).toFixed(2)} m²). Ground room extents: ${project.geometry.groundBounds ? `${layoutWidth.toFixed(2)} × ${layoutLength.toFixed(2)} ft${project.geometry.layoutAutoFitted ? " (auto-fit derived)" : ""}` : "not available"}. ${project.rooms.length} room(s).`, PAGE.margin + 4, 43, PAGE.width - PAGE.margin * 2 - 8, 6.2);
  wrapped(doc, `Sum of scheduled room-zone areas across ${levelLabel}: ${roomArea.toFixed(2)} ft² (${(roomArea * 0.092903).toFixed(2)} m²). ${overlappingZones.length} same-floor overlap(s); not a built-up-area measurement or site coverage.${project.geometry.layoutAutoFitted ? " Room sizes/areas are auto-fit derived schematic values." : ""}`, PAGE.margin + 4, 53, PAGE.width - PAGE.margin * 2 - 8, 6.2);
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
  statusBox(doc, criticalGeometryError ? "NOT READY — VALIDATION DETAILS ON G-002" : "VALIDATION DETAILS ON G-002",
    `${project.validation.errors.length} error(s), ${project.validation.warnings.length} warning(s), ${overlappingZones.length} overlap(s). See G-002${validationPageCount > 1 ? " and continuation sheets" : ""} for every issue, overlap pair/area, and input provenance. Preliminary coordination only; no engineered foundation, MEP or permit readiness is represented.`,
    239);
  titleBlock(doc, "Project Budget & Verification Checklist", sheetTag(14), template.name, template.plotWidth, template.plotLength, date);

  validationPageLines.forEach((lines, index) => {
    const pageNumber = validationStartPage + index;
    const sheetId = `G-${String(index + 2).padStart(3, "0")}`;
    const title = index === 0 ? "VALIDATION & INPUT PROVENANCE" : "VALIDATION & INPUT PROVENANCE — CONTINUED";
    addSheet(doc, title, `${String(pageNumber).padStart(2, "0")}/${pageCount}`,
      template.name, template.plotWidth, template.plotLength, date);
    let y = 29;
    lines.forEach((line) => {
      if (line.startsWith("§")) {
        y += 1;
        setText(doc, 7, COLOR.navy, true);
        doc.text(line.slice(1), PAGE.margin, y);
        rule(doc, PAGE.margin, y + 1.5, PAGE.width - PAGE.margin, y + 1.5, COLOR.blue, 0.25);
        y += 6;
      } else {
        setText(doc, 6, COLOR.ink);
        doc.text(line, PAGE.margin + 3, y);
        y += 3.3;
      }
    });
    titleBlock(doc, "Validation & Input Provenance", sheetId, template.name,
      template.plotWidth, template.plotLength, date);
  });

  if (doc.getNumberOfPages() !== pageCount) {
    throw new Error(`CAD report sheet count is ${doc.getNumberOfPages()}, expected ${pageCount}.`);
  }
  doc.save("ArchAI_Complete_Drawing_Set.pdf");
}