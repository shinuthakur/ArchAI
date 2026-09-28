import type jsPDF from "jspdf";

export type CADRoom = { name: string; x: number; y: number; width: number; length: number };
type Frame = { x: number; y: number; width: number; height: number };
type Overlay = "architectural" | "electrical" | "plumbing" | "hvac";
type RGB = readonly [number, number, number];

const blue = [44, 87, 150] as const;
const ink = [43, 52, 65] as const;
const muted = [104, 114, 130] as const;

function stroke(doc: jsPDF, color: RGB, width = 0.25) {
  doc.setDrawColor(...color);
  doc.setLineWidth(width);
}

function label(doc: jsPDF, text: string, x: number, y: number, size = 6, color: RGB = ink, align: "left" | "center" | "right" = "left") {
  doc.setTextColor(...color);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(size);
  doc.text(text, x, y, { align });
}

function dimension(doc: jsPDF, x1: number, y1: number, x2: number, y2: number, text: string, vertical = false) {
  stroke(doc, muted, 0.18);
  doc.line(x1, y1, x2, y2);
  if (vertical) {
    doc.line(x1 - 2, y1, x1 + 2, y1);
    doc.line(x2 - 2, y2, x2 + 2, y2);
    label(doc, text, x1 - 3, (y1 + y2) / 2, 5.5, ink, "center");
  } else {
    doc.line(x1, y1 - 2, x1, y1 + 2);
    doc.line(x2, y2 - 2, x2, y2 + 2);
    label(doc, text, (x1 + x2) / 2, y1 - 2.5, 5.5, ink, "center");
  }
}

function boundsOf(rooms: CADRoom[]) {
  return rooms.reduce((b, room) => ({
    minX: Math.min(b.minX, room.x),
    minY: Math.min(b.minY, room.y),
    maxX: Math.max(b.maxX, room.x + room.width),
    maxY: Math.max(b.maxY, room.y + room.length),
  }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
}

/** Diagram of supplied room zones, never a wall, door, column or fixture design. */
export function drawRoomDiagram(doc: jsPDF, rooms: CADRoom[], allRooms: CADRoom[],
  frame: Frame, overlay?: Overlay): number {
  if (!rooms.length) return 0;
  const b = boundsOf(rooms);
  const width = b.maxX - b.minX;
  const height = b.maxY - b.minY;
  const scale = Math.min((frame.width - 22) / width, (frame.height - 22) / height);
  const left = frame.x + 14 + (frame.width - 22 - width * scale) / 2;
  const top = frame.y + 13 + (frame.height - 22 - height * scale) / 2;

  doc.setFillColor(250, 251, 253);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  stroke(doc, muted, 0.3);
  doc.setLineDashPattern([1.6, 1.3], 0);
  doc.rect(left, top, width * scale, height * scale);
  doc.setLineDashPattern([], 0);

  rooms.forEach((room) => {
    const x = left + (room.x - b.minX) * scale;
    const y = top + (room.y - b.minY) * scale;
    const w = room.width * scale;
    const h = room.length * scale;
    const wet = /bath|toilet|wash|wc|shower|utility/i.test(room.name);
    if (wet) doc.setFillColor(235, 245, 251);
    else doc.setFillColor(248, 249, 251);
    stroke(doc, wet ? blue : ink, 0.55);
    doc.rect(x, y, w, h, "FD");
    const ref = String(allRooms.indexOf(room) + 1).padStart(2, "0");
    const roomTitle = room.name.replace(/\s*\[F1\]\s*$/i, "");
    doc.setFillColor(...blue);
    if (w > 9 && h > 9) {
      doc.circle(x + 3.6, y + 3.7, 2.6, "F");
      label(doc, ref, x + 3.6, y + 4.6, 4.2, [255, 255, 255], "center");
    }
    if (w > 12 && h > 12) {
      const fontSize = Math.min(7, Math.max(4.5, w / (roomTitle.length * 0.55)));
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontSize);
      doc.setTextColor(...ink);
      doc.text(roomTitle, x + w / 2, y + h / 2 - 1, { align: "center", maxWidth: w - 2 });
      label(doc, `${room.width} x ${room.length} ft`, x + w / 2, y + h / 2 + 4, 4.8, muted, "center");
    } else if (w > 6 && h > 6) {
      label(doc, ref, x + w / 2, y + h / 2, 4.6, ink, "center");
    }
    if (overlay === "architectural" && w > 19 && h > 16) {
      // Opening cues are intentionally inside the zone, not breaks in a claimed wall.
      stroke(doc, blue, 0.9);
      doc.line(x + w / 2 - 3, y + 1.3, x + w / 2 + 3, y + 1.3);
      stroke(doc, muted, 0.25);
      doc.line(x + 1.5, y + h - 4, x + 1.5, y + h - 1.5);
      doc.circle(x + 1.5, y + h - 4, 2.5, "S");
    }
    if (overlay && overlay !== "architectural" && w > 12 && h > 12 &&
        (overlay === "electrical" || overlay === "hvac" || wet)) {
      const markX = x + w - 4;
      const markY = y + h - 4;
      doc.setFillColor(...blue);
      doc.circle(markX, markY, 2.6, "F");
      label(doc, overlay === "electrical" ? "E" : overlay === "hvac" ? "V" : "W",
        markX, markY + 0.9, 5, [255, 255, 255], "center");
    }
  });

  dimension(doc, left, top - 6, left + width * scale, top - 6, `${width.toFixed(2)} ft overall`);
  dimension(doc, left - 6, top, left - 6, top + height * scale, `${height.toFixed(2)} ft`, true);
  label(doc, overlay === "architectural"
    ? "BLUE / ARC MARKS = OPENING IDEAS ONLY / NOT PLACED DOORS OR WINDOWS"
    : "DASHED OUTLINE = ROOM ENVELOPE / NOT A WALL OR SURVEY",
    frame.x + 3, frame.y + frame.height - 3, 5, muted);
  return scale;
}

/** Diagrammatic building section: levels and openings are intentionally not dimensioned. */
export function drawSectionDiagram(doc: jsPDF, frame: Frame, hasFirstFloor: boolean, projectName: string) {
  const left = frame.x + 18;
  const right = frame.x + frame.width - 18;
  const grade = frame.y + frame.height - 17;
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  stroke(doc, muted, 0.45);
  doc.line(frame.x + 6, grade, frame.x + frame.width - 6, grade);
  label(doc, "GROUND DATUM: TBD", frame.x + 7, grade + 5, 5.5, muted);
  const levelGap = Math.min(36, (frame.height - 35) / (hasFirstFloor ? 2 : 1));
  const first = grade - levelGap;
  const roof = hasFirstFloor ? first - levelGap : first;
  stroke(doc, ink, 0.65);
  doc.line(left, grade - 3, right, grade - 3);
  if (hasFirstFloor) doc.line(left, first, right, first);
  stroke(doc, blue, 0.4);
  doc.setLineDashPattern([2, 1], 0);
  doc.line(left, roof, right, roof);
  doc.setLineDashPattern([], 0);
  doc.line(left + 7, grade - 3, left + 7, first);
  doc.line(right - 7, grade - 3, right - 7, first);
  if (hasFirstFloor) {
    doc.line(left + 7, first, left + 7, roof);
    doc.line(right - 7, first, right - 7, roof);
  }
  label(doc, hasFirstFloor ? "FIRST FLOOR - room zones supplied" : "ROOF / PARAPET PROFILE: TBD",
    (left + right) / 2, hasFirstFloor ? roof + 17 : roof - 7, 6, ink, "center");
  label(doc, "GROUND FLOOR - room zones supplied", (left + right) / 2, first + 17, 6, ink, "center");
  label(doc, "ROOF ASSEMBLY / LEVEL: TBD", frame.x + frame.width - 4, roof - 4, 5, blue, "right");
  if (hasFirstFloor) label(doc, "FFL / FLOOR-TO-FLOOR: TBD", frame.x + frame.width - 4, first - 3, 5, blue, "right");
  label(doc, "FOUNDATION / BEARING: TBD", frame.x + frame.width - 4, grade + 5, 5, blue, "right");
  label(doc, projectName, frame.x + 5, frame.y + 7, 6, ink);
  label(doc, "SCHEMATIC SECTION - NTS / NO STRUCTURAL MEMBERS OR OPENINGS SHOWN", frame.x + 5, frame.y + frame.height - 3, 5, muted);
}

/** Style-led massing diagrams: elevations are illustrative, with no measured vertical design. */
export function drawConceptElevations(doc: jsPDF, frame: Frame, widthFt: number,
  hasFirstFloor: boolean, style: string) {
  const traditional = /traditional|haveli|kerala|dravidian|tribal/i.test(style);
  const luxury = /luxury|villa|haveli/i.test(style);
  const compact = /compact|urban|minimalist/i.test(style);
  const roofKind = traditional ? "SLOPING ROOF STUDY" : "FLAT / PARAPET STUDY";
  const panelW = (frame.width - 12) / 2;
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  [
    { x: frame.x + 4, name: "FRONT FACADE STUDY", count: 3 },
    { x: frame.x + panelW + 8, name: "SIDE FACADE STUDY", count: 2 },
  ].forEach(({ x, name, count }) => {
    const w = panelW - 8;
    const base = frame.y + frame.height - 19;
    const top = frame.y + 30;
    label(doc, name, x, frame.y + 9, 6.2, blue);
    stroke(doc, ink, 0.5);
    doc.rect(x + 4, top, w - 8, base - top);
    if (traditional) {
      doc.line(x - 1, top + 1, x + w / 2, top - 9);
      doc.line(x + w / 2, top - 9, x + w + 1, top + 1);
      doc.line(x - 1, top + 3, x + w + 1, top + 3);
    } else {
      doc.rect(x + 1, top - 5, w - 2, 5);
      if (luxury) {
        stroke(doc, blue, 0.5);
        doc.line(x + 2, top + 7, x + w - 2, top + 7);
      }
    }
    if (hasFirstFloor) {
      stroke(doc, muted, 0.25);
      doc.line(x + 4, (top + base) / 2, x + w - 4, (top + base) / 2);
    }
    const floors = hasFirstFloor ? 2 : 1;
    for (let floor = 0; floor < floors; floor += 1) {
      const zoneBottom = base - floor * (base - top) / floors;
      const zoneTop = base - (floor + 1) * (base - top) / floors;
      for (let i = 0; i < count; i += 1) {
        const center = x + 8 + (i + .5) * (w - 16) / count;
        const openingW = Math.min(luxury ? 11 : compact ? 6 : 8, (w - 16) / (count * 1.7));
        const openingH = Math.min(12, (zoneBottom - zoneTop) * .48);
        if (floor === 0 && i === Math.floor(count / 2) && name.startsWith("FRONT")) {
          doc.setFillColor(traditional ? 187 : 145, traditional ? 149 : 173, traditional ? 105 : 196);
          stroke(doc, ink, .28);
          doc.rect(center - openingW / 2, zoneBottom - openingH - 2, openingW, openingH + 2, "FD");
        } else {
          doc.setFillColor(230, 241, 250);
          stroke(doc, blue, 0.25);
          doc.rect(center - openingW / 2, zoneBottom - openingH - 5, openingW, openingH, "FD");
          if (traditional) doc.line(center - openingW / 2 - 1, zoneBottom - 5, center + openingW / 2 + 1, zoneBottom - 5);
        }
      }
    }
    stroke(doc, muted, 0.3);
    doc.line(x, base, x + w, base);
    label(doc, "HEIGHT / OPENINGS: TBD", x + w / 2, base + 7, 5, muted, "center");
  });
  label(doc, `${style.replace(/_/g, " ").toUpperCase()} / ${roofKind} / ALL OPENINGS ARE STYLE MOTIFS`, frame.x + 5, frame.y + 18, 5.6, muted);
  label(doc, `${widthFt.toFixed(2)} ft room-envelope projection; facade width and orientation unverified`, frame.x + 5,
    frame.y + frame.height - 3, 5, muted);
}

/** Room-edge reference axes, not beams, columns, footing points or load paths. */
export function drawStructuralGridStudy(doc: jsPDF, rooms: CADRoom[], frame: Frame) {
  const b = boundsOf(rooms);
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  const scale = Math.min((frame.width - 29) / w, (frame.height - 30) / h);
  const left = frame.x + 15 + (frame.width - 29 - w * scale) / 2;
  const top = frame.y + 12 + (frame.height - 30 - h * scale) / 2;
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  const axes = (values: number[], min: number, max: number) =>
    [...new Set(values.map(value => Math.round(value * 100) / 100))]
      .filter(value => value >= min && value <= max)
      .sort((a, c) => a - c)
      .filter((_, index, all) => all.length <= 5 || index === 0 || index === all.length - 1 ||
        index % Math.ceil((all.length - 2) / 3) === 0)
      .slice(0, 5);
  const xs = axes([b.minX, b.maxX, ...rooms.flatMap(r => [r.x, r.x + r.width])], b.minX, b.maxX);
  const ys = axes([b.minY, b.maxY, ...rooms.flatMap(r => [r.y, r.y + r.length])], b.minY, b.maxY);
  stroke(doc, muted, 0.25);
  doc.setLineDashPattern([1.2, 1.4], 0);
  doc.rect(left, top, w * scale, h * scale);
  xs.forEach((value, i) => {
    const x = left + (value - b.minX) * scale;
    doc.line(x, top, x, top + h * scale);
    label(doc, String.fromCharCode(65 + i), x, top - 3, 5.8, blue, "center");
  });
  ys.forEach((value, i) => {
    const y = top + (value - b.minY) * scale;
    doc.line(left, y, left + w * scale, y);
    label(doc, String(i + 1), left - 4, y + 1.5, 5.8, blue, "center");
  });
  doc.setLineDashPattern([], 0);
  rooms.forEach((r) => {
    const x = left + (r.x - b.minX) * scale;
    const y = top + (r.y - b.minY) * scale;
    stroke(doc, ink, 0.22);
    doc.rect(x, y, r.width * scale, r.length * scale);
  });
  label(doc, "REFERENCE AXES FROM ROOM EDGES / COLUMN & BEAM LOCATIONS NOT DESIGNED",
    frame.x + 3, frame.y + frame.height - 3, 5, muted);
}

/** Dashed arrows communicate which rooms need services, never their installed routing. */
export function drawServiceStudy(doc: jsPDF, rooms: CADRoom[], frame: Frame,
  kind: "electrical" | "plumbing" | "hvac") {
  const b = boundsOf(rooms);
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  const scale = Math.min((frame.width - 36) / w, (frame.height - 24) / h);
  const left = frame.x + 18 + (frame.width - 36 - w * scale) / 2;
  const top = frame.y + 11 + (frame.height - 24 - h * scale) / 2;
  const originX = frame.x + 7;
  const originY = top + h * scale / 2;
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  stroke(doc, muted, 0.28);
  doc.rect(left, top, w * scale, h * scale);
  rooms.forEach((r) => {
    const x = left + (r.x - b.minX) * scale;
    const y = top + (r.y - b.minY) * scale;
    const rw = r.width * scale;
    const rh = r.length * scale;
    const wet = /bath|toilet|wash|wc|shower|utility|kitchen/i.test(r.name);
    stroke(doc, wet ? blue : muted, 0.18);
    doc.rect(x, y, rw, rh);
    if (rw > 13 && rh > 9) label(doc, r.name.replace(/\s*\[F1\]\s*$/i, "").slice(0, 16),
      x + rw / 2, y + rh / 2, 4.5, ink, "center");
    if (kind === "plumbing" && !wet) return;
    if (kind === "hvac" && wet) return;
    const cx = x + rw / 2;
    const cy = y + rh / 2 + (rh > 13 ? 4 : 1);
    stroke(doc, blue, 0.3);
    doc.setLineDashPattern([1.2, 1], 0);
    doc.line(originX, originY, cx, cy);
    doc.setLineDashPattern([], 0);
    doc.setFillColor(...blue);
    doc.circle(cx, cy, 2.1, "F");
    label(doc, kind === "electrical" ? "E" : kind === "plumbing" ? "W" : "V",
      cx, cy + .7, 4, [255, 255, 255], "center");
    if (rw > 24 && rh > 18) {
      if (kind === "electrical") {
        label(doc, "L?", x + rw * .3, y + rh * .27, 5, blue, "center");
        label(doc, "S?", x + rw * .75, y + rh * .73, 5, blue, "center");
      } else if (kind === "plumbing") {
        label(doc, "D?", x + rw * .72, y + rh * .7, 5, blue, "center");
      } else {
        label(doc, "AIR?", x + rw * .28, y + rh * .28, 5, blue, "center");
      }
    }
  });
  doc.setFillColor(...blue);
  doc.circle(originX, originY, 3.2, "F");
  label(doc, "?", originX, originY + 1, 6, [255, 255, 255], "center");
  label(doc, kind === "electrical" ? "E = REVIEW ZONE / L? LIGHT / S? SOCKET IDEA / ROUTES TBD"
    : kind === "plumbing" ? "W = WET ZONE / D? DRAIN IDEA / SUPPLY & ROUTES TBD"
      : "V = VENTILATION REVIEW / AIR? INLET IDEA / EQUIPMENT TBD",
    frame.x + 3, frame.y + frame.height - 3, 5, muted);
}

/** Facade coordination graphic without invented roof, facade or opening geometry. */
export function drawFacadeCoordination(doc: jsPDF, frame: Frame, envelopeWidthFt: number, style: string) {
  const left = frame.x + 22;
  const right = frame.x + frame.width - 22;
  const top = frame.y + 32;
  const grade = frame.y + frame.height - 27;
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  label(doc, `FACADE STUDY / ${style.replace(/_/g, " ").toUpperCase()}`, frame.x + 5, frame.y + 10, 7, blue);
  label(doc, "PROFILE NOT SUPPLIED - NO ROOF OR OPENINGS INFERRED", frame.x + 5, frame.y + 19, 5.5, muted);
  stroke(doc, ink, 0.55);
  doc.line(frame.x + 6, grade, frame.x + frame.width - 6, grade);
  stroke(doc, muted, 0.3);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.line(left, top, right, top);
  doc.line(left, top, left, grade);
  doc.line(right, top, right, grade);
  doc.setLineDashPattern([], 0);
  label(doc, "ELEVATION HEIGHT: TBD", (left + right) / 2, (top + grade) / 2, 7, ink, "center");
  dimension(doc, left, grade + 8, right, grade + 8, `${envelopeWidthFt.toFixed(2)} ft room envelope (not facade dimension)`);
  label(doc, "GROUND DATUM: TBD", frame.x + 5, frame.y + frame.height - 4, 5, muted);
  label(doc, "NTS / NO SETBACK, ASSEMBLY OR OPENING INFORMATION", frame.x + frame.width - 5, frame.y + frame.height - 4, 5, muted, "right");
}

/** A symbolic assembly study, not a location, size or reinforcement specification. */
export function drawStructuralSection(doc: jsPDF, frame: Frame) {
  const center = frame.x + frame.width / 2;
  const grade = frame.y + frame.height - 19;
  const compact = frame.width < 120;
  const beamHalf = compact ? 25 : 41;
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  label(doc, compact ? "ASSEMBLY / SYMBOLIC, NTS" : "BEAM / PILLAR / FOUNDATION ASSEMBLY — SYMBOLIC, NTS",
    frame.x + 5, frame.y + 8, compact ? 5.5 : 7, blue);
  stroke(doc, muted, 0.35);
  doc.setLineDashPattern([2, 1], 0);
  doc.line(frame.x + 8, grade, frame.x + frame.width - 8, grade);
  doc.setLineDashPattern([], 0);
  label(doc, compact ? "GRADE: TBD" : "GRADE / FFL: TBD",
    frame.x + (compact ? 4 : 8), grade + (compact ? -3 : 6), 5.5, muted);
  stroke(doc, ink, 0.65);
  doc.rect(center - beamHalf, frame.y + 30, beamHalf * 2, 6);
  doc.rect(center - 5, frame.y + 36, 10, grade + 3 - (frame.y + 36));
  doc.rect(center - 22, grade + 3, 44, 8);
  if (compact) {
    label(doc, "BEAM: TBD", frame.x + 4, frame.y + 28, 5, ink);
    label(doc, "PILLAR: TBD", frame.x + frame.width - 4, frame.y + 53, 5, ink, "right");
    label(doc, "FOOTING: TBD", frame.x + frame.width - 4, grade + 15, 5, ink, "right");
    label(doc, "NO SIZES / LOAD PATHS", frame.x + 4, frame.y + frame.height - 3, 5, muted);
  } else {
    label(doc, "BEAM: GRID / SECTION / REBAR TBD", center + 48, frame.y + 35, 5.4, ink);
    label(doc, "PILLAR: POSITION / LOAD / REBAR TBD", center + 10, frame.y + 57, 5.4, ink);
    label(doc, "FOOTING: SIZE / DEPTH / BEARING TBD", center + 27, grade + 9, 5.4, ink);
    label(doc, "Illustrates element relationships only; no members have been located or sized.", frame.x + 5, frame.y + frame.height - 3, 5, muted);
  }
}

/** Diagram of roof design inputs based on the supplied room envelope, not a designed roof. */
export function drawRoofStudy(doc: jsPDF, rooms: CADRoom[], frame: Frame, roofNote?: string) {
  const b = boundsOf(rooms);
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  const scale = Math.min((frame.width - 38) / w, (frame.height - 43) / h);
  const left = frame.x + (frame.width - w * scale) / 2;
  const top = frame.y + 20 + (frame.height - 43 - h * scale) / 2;
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  label(doc, "ROOM-ENVELOPE PROJECTION / NOT A ROOF EDGE", frame.x + 5, frame.y + 8, 6, blue);
  stroke(doc, ink, 0.5);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.rect(left, top, w * scale, h * scale);
  doc.setLineDashPattern([], 0);
  label(doc, roofNote ? "ROOF BRIEF PROVIDED / GEOMETRY UNCONFIRMED" : "ROOF FORM / SLOPE / OUTLETS: TBD",
    left + w * scale / 2, top + h * scale / 2 - 4, 7, ink, "center");
  if (roofNote) {
    doc.setTextColor(...muted);
    doc.setFontSize(6);
    doc.text(roofNote.slice(0, 115), left + w * scale / 2, top + h * scale / 2 + 3,
      { align: "center", maxWidth: w * scale - 12 });
  }
  dimension(doc, left, top - 5, left + w * scale, top - 5, `${w.toFixed(2)} ft room envelope`);
  dimension(doc, left - 6, top, left - 6, top + h * scale, `${h.toFixed(2)} ft`, true);
  label(doc, "NTS / EAVES, PARAPET, DRAINAGE & STRUCTURAL SLAB NOT LOCATED", frame.x + 5, frame.y + frame.height - 3, 5, muted);
}

/** Topology only: the graph contains no pipe routes, gradients or connection locations. */
export function drawSewageFlow(doc: jsPDF, rooms: CADRoom[], frame: Frame) {
  const wet = rooms.filter(room => /bath|toilet|wash|wc|shower|utility|kitchen/i.test(room.name));
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  label(doc, "SANITARY CONNECTION LOGIC / NOT A ROUTING DRAWING", frame.x + 5, frame.y + 9, 7, blue);
  const stages = [
    wet.length ? `${wet.length} wet / kitchen room(s)` : "Fixture source: TBD",
    "TRAP / STACK: TBD",
    "INSPECTION: TBD",
    "OUTFALL: TBD",
  ];
  const gap = 5;
  const boxW = (frame.width - 18 - 3 * gap) / 4;
  const y = frame.y + 28;
  stages.forEach((text, i) => {
    const x = frame.x + 9 + i * (boxW + gap);
    stroke(doc, i === 0 ? blue : muted, 0.4);
    doc.rect(x, y, boxW, 22);
    label(doc, text, x + boxW / 2, y + 12, 5.5, ink, "center");
    if (i < 3) {
      stroke(doc, blue, 0.4);
      doc.line(x + boxW + 1, y + 11, x + boxW + gap - 1, y + 11);
    }
  });
  label(doc, wet.length ? `Room names: ${wet.slice(0, 5).map(room => room.name).join(", ")}${wet.length > 5 ? " …" : ""}` : "No named wet or kitchen rooms supplied.",
    frame.x + 6, frame.y + frame.height - 10, 5.7, muted);
  label(doc, "Pipe sizes, slopes, invert levels and sewer/septic choice require project data.", frame.x + 6, frame.y + frame.height - 5, 5.7, muted);
}