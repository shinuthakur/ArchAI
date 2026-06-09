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
    plotSummary?: string;
    insights?: string[];
    proTips?: string[];
    vastuNotes?: string;
    materialRec?: string;
    foundationNote?: string;
  } | null;
}

// ── helpers ──────────────────────────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return [148, 163, 184];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

function lighten(rgb: [number, number, number], amount = 0.82): [number, number, number] {
  return [
    Math.round(rgb[0] + (255 - rgb[0]) * amount),
    Math.round(rgb[1] + (255 - rgb[1]) * amount),
    Math.round(rgb[2] + (255 - rgb[2]) * amount),
  ];
}

const PRIMARY_RGB: [number, number, number] = [99, 102, 241];
const DARK_RGB:    [number, number, number] = [17, 24, 39];
const GRAY_RGB:    [number, number, number] = [107, 114, 128];
const LIGHT_RGB:   [number, number, number] = [243, 244, 246];
const RED_RGB:     [number, number, number] = [239, 68, 68];

// ─── main export ─────────────────────────────────────────────────────────────

export function generateCADReport(opts: CADReportOptions): void {
  const { template, soilData, geoData, recommendations, analysisData } = opts;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const PW = 210;
  const PH = 297;
  const M  = 14;          // margin
  const CW = PW - 2 * M;  // content width

  const styleLabel = template.style.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  const dateStr = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 1 — Cover + 2D Blueprint
  // ═══════════════════════════════════════════════════════════════════════════

  // — Header band —
  doc.setFillColor(...PRIMARY_RGB);
  doc.rect(0, 0, PW, 36, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("ArchAI", M, 15);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("AI-Powered Architectural Design & CAD Report", M, 22);
  doc.text(`Generated: ${dateStr}`, M, 28);

  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text(template.name, PW - M, 15, { align: "right" });
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text(`${template.plotWidth} × ${template.plotLength} ft  |  ${template.plotWidth * template.plotLength} sq ft`, PW - M, 22, { align: "right" });
  doc.text(styleLabel, PW - M, 28, { align: "right" });

  // — Metadata strip —
  doc.setFillColor(...LIGHT_RGB);
  doc.rect(0, 36, PW, 18, "F");

  const meta: [string, string][] = [
    ["REGION",  geoData?.region ?? "—"],
    ["STATE",   geoData?.state  ?? "—"],
    ["CLIMATE", geoData?.climate ?? "—"],
    ["SOIL",    soilData?.label ?? "Standard"],
    ["FOUNDATION", soilData ? soilData.foundation.split(" ").slice(0, 3).join(" ") + "…" : "Standard footing"],
  ];
  const colW = CW / meta.length;
  meta.forEach(([key, val], i) => {
    const x = M + i * colW;
    doc.setFontSize(6);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...GRAY_RGB);
    doc.text(key, x, 42);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...DARK_RGB);
    doc.text(val, x, 49, { maxWidth: colW - 2 });
  });

  // — 2D Floor Plan section heading —
  const fpSectionY = 60;
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DARK_RGB);
  doc.text("2D ARCHITECTURAL FLOOR PLAN — BLUEPRINT WITH DIMENSIONS", M, fpSectionY);

  doc.setDrawColor(...PRIMARY_RGB);
  doc.setLineWidth(0.4);
  doc.line(M, fpSectionY + 1, PW - M, fpSectionY + 1);

  // — Floor plan drawing —
  const FP_TOP  = fpSectionY + 5;
  const FP_MAXW = CW - 22;   // leave room for right dimension
  const FP_MAXH = 112;

  const scaleX = FP_MAXW / template.plotWidth;
  const scaleY = FP_MAXH / template.plotLength;
  const scale  = Math.min(scaleX, scaleY) * 0.95;  // 5% padding

  const fpW   = template.plotWidth  * scale;
  const fpH   = template.plotLength * scale;
  const fpLeft = M + (FP_MAXW - fpW) / 2;

  // Grid lines (light)
  doc.setDrawColor(220, 220, 230);
  doc.setLineWidth(0.15);
  for (let gx = 0; gx <= template.plotWidth; gx += 5) {
    const lx = fpLeft + gx * scale;
    if (lx <= fpLeft + fpW) doc.line(lx, FP_TOP, lx, FP_TOP + fpH);
  }
  for (let gy = 0; gy <= template.plotLength; gy += 5) {
    const ly = FP_TOP + gy * scale;
    if (ly <= FP_TOP + fpH) doc.line(fpLeft, ly, fpLeft + fpW, ly);
  }

  // Plot boundary fill
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...DARK_RGB);
  doc.setLineWidth(0);
  doc.rect(fpLeft, FP_TOP, fpW, fpH, "F");

  // Draw rooms
  template.rooms.forEach(room => {
    const rx = fpLeft + room.x * scale;
    const ry = FP_TOP  + room.y * scale;
    const rw = room.width  * scale;
    const rh = room.length * scale;

    if (rw < 0.5 || rh < 0.5) return;

    const baseRgb = hexToRgb(room.color ?? "#94a3b8");
    const fillRgb = lighten(baseRgb, 0.78);

    // Filled rect
    doc.setFillColor(...fillRgb);
    doc.setDrawColor(...baseRgb);
    doc.setLineWidth(0.35);
    doc.rect(rx, ry, rw, rh, "FD");

    // Color accent strip on left edge
    doc.setFillColor(...baseRgb);
    doc.rect(rx, ry, Math.min(1.5, rw * 0.1), rh, "F");

    // Room name
    const nameFontSize = Math.max(4.5, Math.min(7.5, rw / (room.name.length * 0.55), rh / 2.5));
    doc.setFontSize(nameFontSize);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...DARK_RGB);

    // Abbreviate if too narrow
    let label = room.name;
    if (rw < 12 || rh < 8) {
      // Use first word or abbreviation
      label = room.name.split(/[\s(/]/)[0];
    }

    const cx = rx + rw / 2;
    const cy = ry + rh / 2;
    doc.text(label, cx, cy - (rh > 10 ? 2 : 0), { align: "center", maxWidth: rw - 1.5 });

    // Dimension sub-label
    if (rh > 8 && rw > 8) {
      doc.setFontSize(Math.max(4, nameFontSize - 1.5));
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...GRAY_RGB);
      doc.text(`${room.width}×${room.length} ft`, cx, cy + 2.5, { align: "center" });
    }
  });

  // Plot boundary (drawn last so it's on top)
  doc.setDrawColor(30, 30, 40);
  doc.setLineWidth(0.7);
  doc.rect(fpLeft, FP_TOP, fpW, fpH, "S");

  // — Dimension lines —
  doc.setDrawColor(...DARK_RGB);
  doc.setLineWidth(0.25);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DARK_RGB);

  // Width dimension (below plot)
  const dY = FP_TOP + fpH + 5;
  doc.line(fpLeft, dY, fpLeft + fpW, dY);
  doc.line(fpLeft, dY - 1.5, fpLeft, dY + 1.5);
  doc.line(fpLeft + fpW, dY - 1.5, fpLeft + fpW, dY + 1.5);
  doc.text(`${template.plotWidth} ft`, fpLeft + fpW / 2, dY + 3.5, { align: "center" });

  // Length dimension (right of plot)
  const dX = fpLeft + fpW + 5;
  doc.line(dX, FP_TOP, dX, FP_TOP + fpH);
  doc.line(dX - 1.5, FP_TOP, dX + 1.5, FP_TOP);
  doc.line(dX - 1.5, FP_TOP + fpH, dX + 1.5, FP_TOP + fpH);
  doc.text(`${template.plotLength} ft`, dX + 2, FP_TOP + fpH / 2, { align: "left" });

  // North arrow
  const nX = fpLeft + fpW + 14;
  const nY = FP_TOP + 9;
  doc.setDrawColor(...DARK_RGB);
  doc.setLineWidth(0.4);
  doc.line(nX, nY + 5, nX, nY);
  doc.line(nX, nY, nX - 2, nY + 4);
  doc.line(nX, nY, nX + 2, nY + 4);
  doc.setFontSize(6.5);
  doc.setFont("helvetica", "bold");
  doc.text("N", nX, nY - 1.5, { align: "center" });

  // Scale indicator
  doc.setFontSize(5.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...GRAY_RGB);
  doc.text(`Scale: 1 mm = ${(1 / scale).toFixed(2)} ft`, fpLeft, FP_TOP + fpH + 10);

  // — Room Schedule Table —
  const TS_TOP = FP_TOP + fpH + 15;
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...DARK_RGB);
  doc.text("ROOM SCHEDULE", M, TS_TOP);

  const tcols = [
    { label: "#",           x: M,      w: 8  },
    { label: "Room / Space",x: M + 8,  w: 68 },
    { label: "Width (ft)",  x: M + 76, w: 25 },
    { label: "Length (ft)", x: M + 101,w: 25 },
    { label: "Area (sq ft)",x: M + 126,w: 28 },
    { label: "Height (ft)", x: M + 154,w: 22 },
  ];

  const TH_Y = TS_TOP + 3;
  doc.setFillColor(...PRIMARY_RGB);
  doc.rect(M, TH_Y, CW, 6, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(6.5);
  doc.setFont("helvetica", "bold");
  tcols.forEach(c => doc.text(c.label, c.x + 1, TH_Y + 4));

  let totalArea = 0;
  template.rooms.forEach((room, i) => {
    const rY = TH_Y + 6 + i * 5.5;
    if (rY > PH - 14) return;

    const area = Math.round(room.width * room.length * 10) / 10;
    totalArea += area;

    const baseRgb = hexToRgb(room.color ?? "#94a3b8");
    const fillRgb = i % 2 === 0 ? LIGHT_RGB : ([255, 255, 255] as [number, number, number]);

    doc.setFillColor(...fillRgb);
    doc.rect(M, rY, CW, 5.5, "F");

    // Color swatch
    doc.setFillColor(...baseRgb);
    doc.rect(M, rY, 2, 5.5, "F");

    doc.setTextColor(...DARK_RGB);
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.text(String(i + 1),           tcols[0].x + 4, rY + 3.8, { align: "center" });
    doc.text(room.name,               tcols[1].x + 1, rY + 3.8, { maxWidth: tcols[1].w - 2 });
    doc.text(String(room.width),      tcols[2].x + 1, rY + 3.8);
    doc.text(String(room.length),     tcols[3].x + 1, rY + 3.8);
    doc.setFont("helvetica", "bold");
    doc.text(String(area),            tcols[4].x + 1, rY + 3.8);
    doc.setFont("helvetica", "normal");
    doc.text(String(room.height ?? 10), tcols[5].x + 1, rY + 3.8);
  });

  // Total row
  const totalY = TH_Y + 6 + template.rooms.length * 5.5;
  if (totalY < PH - 14) {
    doc.setFillColor(230, 232, 255);
    doc.rect(M, totalY, CW, 5.5, "F");
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRIMARY_RGB);
    doc.text("TOTAL BUILT-UP AREA", tcols[1].x + 1, totalY + 3.8);
    doc.text(String(Math.round(totalArea)) + " sq ft", tcols[4].x + 1, totalY + 3.8);
    doc.setTextColor(...GRAY_RGB);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(5.5);
    doc.text(`(${(totalArea * 0.0929).toFixed(1)} m²)`, tcols[4].x + 1, totalY + 7.5);
  }

  // Footer page 1
  _pageFooter(doc, PW, PH, 1, template.name);

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 2 — Foundation + Structural + MEP Notes
  // ═══════════════════════════════════════════════════════════════════════════

  doc.addPage();
  _pageHeader(doc, PW, M, "Geotechnical, Structural & MEP Report", template.name);

  let y2 = 30;

  // — Geotechnical —
  if (soilData) {
    y2 = _sectionHeading(doc, M, y2, "GEOTECHNICAL & FOUNDATION ANALYSIS");

    doc.setFillColor(...LIGHT_RGB);
    doc.rect(M, y2, CW, 6, "F");
    doc.setFillColor(...PRIMARY_RGB);
    doc.rect(M, y2, 3, 6, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text("CRITICAL: Read foundation requirements before construction begins", M + 5, y2 + 4);
    y2 += 8;

    const soilFields: [string, string][] = [
      ["Soil Type",             soilData.label],
      ["Recommended Foundation",soilData.foundation],
      ["Foundation Depth",      soilData.depth],
      ["Bearing Capacity",      soilData.bearing],
      ["Cost Impact",           soilData.costImpact],
    ];

    soilFields.forEach(([k, v]) => {
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...GRAY_RGB);
      doc.text(k + ":", M, y2);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...DARK_RGB);
      const lines = doc.splitTextToSize(v, CW - 52) as string[];
      doc.text(lines, M + 52, y2);
      y2 += Math.max(6, lines.length * 4.5);
    });

    y2 += 2;

    // Description
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(...GRAY_RGB);
    const descLines = doc.splitTextToSize(soilData.description, CW) as string[];
    doc.text(descLines, M, y2);
    y2 += descLines.length * 4.5 + 4;

    // Warnings
    if (soilData.warnings.length > 0) {
      doc.setFillColor(255, 243, 243);
      doc.rect(M, y2, CW, soilData.warnings.length * 6 + 6, "F");
      doc.setFillColor(...RED_RGB);
      doc.rect(M, y2, 3, soilData.warnings.length * 6 + 6, "F");

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...RED_RGB);
      doc.text("Foundation Warnings", M + 5, y2 + 4);
      y2 += 7;

      soilData.warnings.forEach(w => {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(139, 20, 20);
        doc.setFontSize(7);
        const wLines = doc.splitTextToSize(`• ${w}`, CW - 8) as string[];
        doc.text(wLines, M + 5, y2);
        y2 += wLines.length * 4.5;
      });
      y2 += 6;
    }
  }

  // — Structural Notes —
  if (recommendations?.structural?.length) {
    y2 = _sectionHeading(doc, M, y2, "STRUCTURAL NOTES & SPECIFICATIONS");
    recommendations.structural.forEach(note => {
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...DARK_RGB);
      const lines = doc.splitTextToSize(`• ${note}`, CW - 4) as string[];
      doc.text(lines, M, y2);
      y2 += lines.length * 4.5 + 1;
    });
    y2 += 5;
  }

  // — Electrical —
  if (recommendations?.electrical?.length) {
    if (y2 > PH - 60) { doc.addPage(); _pageHeader(doc, PW, M, "Electrical & Plumbing Plan", template.name); y2 = 30; }
    y2 = _sectionHeading(doc, M, y2, "ELECTRICAL PLAN");
    recommendations.electrical.forEach(el => {
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...DARK_RGB);
      const lines = doc.splitTextToSize(`• ${el.description}`, CW - 4) as string[];
      doc.text(lines, M, y2);
      y2 += lines.length * 4.5 + 1;
    });
    y2 += 5;
  }

  // — Plumbing —
  if (recommendations?.plumbing?.length) {
    if (y2 > PH - 60) { doc.addPage(); _pageHeader(doc, PW, M, "Plumbing Plan", template.name); y2 = 30; }
    y2 = _sectionHeading(doc, M, y2, "PLUMBING & SANITATION ROUTES");
    recommendations.plumbing.forEach(pl => {
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...DARK_RGB);
      const lines = doc.splitTextToSize(`• ${pl.description}`, CW - 4) as string[];
      doc.text(lines, M, y2);
      y2 += lines.length * 4.5 + 1;
    });
  }

  _pageFooter(doc, PW, PH, 2, template.name);

  // ═══════════════════════════════════════════════════════════════════════════
  // PAGE 3 — AI Architect Report (if available)
  // ═══════════════════════════════════════════════════════════════════════════

  if (analysisData) {
    doc.addPage();
    _pageHeader(doc, PW, M, "AI Architect Analysis Report", template.name);

    let y3 = 30;

    // Scores
    if (analysisData.spaceScore || analysisData.vastuScore || analysisData.lightScore) {
      y3 = _sectionHeading(doc, M, y3, "DESIGN QUALITY SCORES");

      const scores = [
        { label: "Space Efficiency",  value: analysisData.spaceScore ?? 0,  color: PRIMARY_RGB },
        { label: "Vastu Compliance",   value: analysisData.vastuScore ?? 0,  color: [16, 185, 129] as [number,number,number] },
        { label: "Natural Light",      value: analysisData.lightScore ?? 0,  color: [245, 158, 11] as [number,number,number] },
      ];

      scores.forEach((s, i) => {
        const bx = M + i * (CW / 3);
        const bw = CW / 3 - 4;
        const scoreH = 16;

        doc.setFillColor(...LIGHT_RGB);
        doc.rect(bx, y3, bw, scoreH, "F");

        // Score bar
        const barW = (s.value / 100) * (bw - 4);
        doc.setFillColor(...s.color);
        doc.rect(bx + 2, y3 + scoreH - 5, barW, 3, "F");
        doc.setFillColor(220, 220, 230);
        doc.rect(bx + 2 + barW, y3 + scoreH - 5, bw - 4 - barW, 3, "F");

        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...s.color);
        doc.text(String(s.value), bx + bw / 2, y3 + 10, { align: "center" });

        doc.setFontSize(6.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...DARK_RGB);
        doc.text(s.label, bx + bw / 2, y3 + 15, { align: "center" });
      });

      y3 += 22;
    }

    // Plot Summary
    if (analysisData.plotSummary) {
      y3 = _sectionHeading(doc, M, y3, "AI PLOT ANALYSIS");
      doc.setFontSize(8);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(...DARK_RGB);
      const sumLines = doc.splitTextToSize(analysisData.plotSummary, CW) as string[];
      doc.text(sumLines, M, y3);
      y3 += sumLines.length * 5 + 5;
    }

    // Insights
    if (analysisData.insights?.length) {
      y3 = _sectionHeading(doc, M, y3, "KEY INSIGHTS");
      analysisData.insights.forEach(ins => {
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...DARK_RGB);
        const lines = doc.splitTextToSize(`✓  ${ins}`, CW - 4) as string[];
        doc.text(lines, M, y3);
        y3 += lines.length * 4.5 + 1;
      });
      y3 += 4;
    }

    // Pro Tips
    if (analysisData.proTips?.length) {
      if (y3 > PH - 70) { doc.addPage(); _pageHeader(doc, PW, M, "AI Expert Tips & Recommendations", template.name); y3 = 30; }
      y3 = _sectionHeading(doc, M, y3, "EXPERT ARCHITECT TIPS");
      analysisData.proTips.forEach((tip, i) => {
        doc.setFillColor(255, 251, 235);
        const tipLines = doc.splitTextToSize(tip, CW - 14) as string[];
        const tipH = tipLines.length * 4.5 + 4;
        doc.rect(M, y3, CW, tipH, "F");
        doc.setFillColor(245, 158, 11);
        doc.rect(M, y3, 3, tipH, "F");

        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(245, 158, 11);
        doc.text(String(i + 1), M + 5.5, y3 + tipH / 2 + 1, { align: "center" });
        doc.setFont("helvetica", "normal");
        doc.setTextColor(120, 53, 15);
        doc.text(tipLines, M + 11, y3 + 4);
        y3 += tipH + 2;
      });
      y3 += 4;
    }

    // Foundation Note
    if (analysisData.foundationNote) {
      if (y3 > PH - 30) { doc.addPage(); _pageHeader(doc, PW, M, "Foundation Directive", template.name); y3 = 30; }
      y3 = _sectionHeading(doc, M, y3, "FOUNDATION DIRECTIVE — TELL YOUR CONTRACTOR");
      doc.setFillColor(254, 242, 242);
      const fnLines = doc.splitTextToSize(analysisData.foundationNote, CW - 8) as string[];
      const fnH = fnLines.length * 5 + 6;
      doc.rect(M, y3, CW, fnH, "F");
      doc.setFillColor(...RED_RGB);
      doc.rect(M, y3, 3, fnH, "F");
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(139, 20, 20);
      doc.text(fnLines, M + 5, y3 + 5);
      y3 += fnH + 5;
    }

    // Vastu + Material
    if (analysisData.vastuNotes || analysisData.materialRec) {
      if (y3 > PH - 40) { doc.addPage(); _pageHeader(doc, PW, M, "Vastu & Materials", template.name); y3 = 30; }

      if (analysisData.vastuNotes) {
        y3 = _sectionHeading(doc, M, y3, "VASTU SHASTRA GUIDANCE");
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...DARK_RGB);
        const vLines = doc.splitTextToSize(analysisData.vastuNotes, CW) as string[];
        doc.text(vLines, M, y3);
        y3 += vLines.length * 5 + 6;
      }

      if (analysisData.materialRec) {
        y3 = _sectionHeading(doc, M, y3, "MATERIAL RECOMMENDATION");
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...DARK_RGB);
        const mLines = doc.splitTextToSize(analysisData.materialRec, CW) as string[];
        doc.text(mLines, M, y3);
      }
    }

    _pageFooter(doc, PW, PH, 3, template.name);
  }

  // — Disclaimer page footer on every page (already added above) —

  const filename = `ArchAI_CAD_${template.name.replace(/[^a-z0-9]/gi, "_")}_${template.plotWidth}x${template.plotLength}.pdf`;
  doc.save(filename);
}

// ─── internal helpers ─────────────────────────────────────────────────────────

function _pageHeader(doc: jsPDF, PW: number, M: number, title: string, subtitle: string) {
  doc.setFillColor(...PRIMARY_RGB);
  doc.rect(0, 0, PW, 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(title, M, 13);
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.text(subtitle, PW - M, 13, { align: "right" });
  doc.setFontSize(7);
  doc.text("ArchAI — Architectural Intelligence", M, 19);
}

function _pageFooter(doc: jsPDF, PW: number, PH: number, pageNum: number, projectName: string) {
  doc.setDrawColor(220, 220, 230);
  doc.setLineWidth(0.3);
  doc.line(14, PH - 12, PW - 14, PH - 12);
  doc.setFontSize(6);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...GRAY_RGB);
  doc.text(`ArchAI AI-Powered Architectural Design  |  ${projectName}`, 14, PH - 8);
  doc.text(`Page ${pageNum}`, PW / 2, PH - 8, { align: "center" });
  doc.text("AI-generated for planning purposes only. Engage a licensed structural engineer before construction.", PW - 14, PH - 8, { align: "right" });
  doc.text("archai.replit.app", PW / 2, PH - 4.5, { align: "center" });
}

function _sectionHeading(doc: jsPDF, M: number, y: number, title: string): number {
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PRIMARY_RGB);
  doc.text(title, M, y);
  doc.setDrawColor(...PRIMARY_RGB);
  doc.setLineWidth(0.3);
  doc.line(M, y + 1, M + 180, y + 1);
  return y + 6;
}
