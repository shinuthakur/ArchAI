import type jsPDF from "jspdf";

export type CADRoom = { name: string; x: number; y: number; width: number; length: number };
type Frame = { x: number; y: number; width: number; height: number };
type Overlay = "electrical" | "plumbing";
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
    if (overlay && w > 12 && h > 12 && (overlay === "electrical" || wet)) {
      const markX = x + w - 4;
      const markY = y + h - 4;
      doc.setFillColor(...blue);
      doc.circle(markX, markY, 2.6, "F");
      label(doc, overlay === "electrical" ? "E" : "W", markX, markY + 0.9, 5, [255, 255, 255], "center");
    }
  });

  dimension(doc, left, top - 6, left + width * scale, top - 6, `${width.toFixed(2)} ft overall`);
  dimension(doc, left - 6, top, left - 6, top + height * scale, `${height.toFixed(2)} ft`, true);
  label(doc, "DASHED OUTLINE = ROOM ENVELOPE / NOT A WALL OR SURVEY", frame.x + 3, frame.y + frame.height - 3, 5, muted);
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
  const first = grade - 36;
  const roof = hasFirstFloor ? first - 36 : first;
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
  label(doc, projectName, frame.x + 5, frame.y + 8, 7, ink);
  label(doc, "SCHEMATIC SECTION - NTS / NO STRUCTURAL MEMBERS OR OPENINGS SHOWN", frame.x + 5, frame.y + frame.height - 3, 5, muted);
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
  doc.setFillColor(248, 249, 251);
  doc.rect(frame.x, frame.y, frame.width, frame.height, "F");
  label(doc, "BEAM / PILLAR / FOUNDATION ASSEMBLY — SYMBOLIC, NTS", frame.x + 5, frame.y + 8, 7, blue);
  stroke(doc, muted, 0.35);
  doc.setLineDashPattern([2, 1], 0);
  doc.line(frame.x + 8, grade, frame.x + frame.width - 8, grade);
  doc.setLineDashPattern([], 0);
  label(doc, "GRADE / FFL: TBD", frame.x + 8, grade + 6, 5.5, muted);
  stroke(doc, ink, 0.65);
  doc.rect(center - 41, frame.y + 30, 82, 6);
  doc.rect(center - 5, frame.y + 36, 10, grade + 3 - (frame.y + 36));
  doc.rect(center - 22, grade + 3, 44, 8);
  label(doc, "BEAM: GRID / SECTION / REBAR TBD", center + 48, frame.y + 35, 5.4, ink);
  label(doc, "PILLAR: POSITION / LOAD / REBAR TBD", center + 10, frame.y + 57, 5.4, ink);
  label(doc, "FOOTING: SIZE / DEPTH / BEARING TBD", center + 27, grade + 9, 5.4, ink);
  label(doc, "Illustrates element relationships only; no members have been located or sized.", frame.x + 5, frame.y + frame.height - 3, 5, muted);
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