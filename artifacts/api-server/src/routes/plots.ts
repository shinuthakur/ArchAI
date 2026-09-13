import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import fs from "fs";
import {
  generateDynamicTemplate,
  getElectricalRecommendations,
  getPlumbingRecommendations,
  getCostEstimate,
  SOIL_DATA,
} from "../data/templates.js";

const router: IRouter = Router();

// ─── Gemini API Helper ───────────────────────────────────────────────────────
async function callGemini(prompt: string, maxTokens = 4096): Promise<string> {
  const GEMINI_KEY = process.env["GEMINI_API_KEY"];
  if (!GEMINI_KEY) throw new Error("GEMINI_API_KEY not configured");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${GEMINI_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.2 },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    console.error("Gemini API error:", errText);
    throw new Error(`Gemini API error: ${res.status}`);
  }

  const data = await res.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
}

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only image files are allowed"));
  },
});

const uploadStore = new Map<
  string,
  {
    uploadId: string;
    filename: string;
    projectName: string;
    location: string;
    district: string;
    localAuthority: string;
    plotWidth: number;
    plotLength: number;
    plotStyle: string;
    tier: string;
    soilType: string;
    geoRegion: string;
    geoState: string;
    climate: string;
    latitude?: number;
    longitude?: number;
    createdAt: Date;
  }
>();

type RegulatoryProfile = {
  applicableRegulations: string[];
  planningConstraints: string[];
  designRecommendations: string[];
  regionalTerms: string[];
  authorityConfidence: "specific" | "state-level" | "local-input-needed";
};

function getRegulatoryProfile(
  state: string,
  district: string,
  localAuthority: string,
  climate: string,
): RegulatoryProfile {
  const normalizedState = state.toLowerCase();
  const authority = localAuthority.trim() || "Local authority not specified";
  const commonRegulations = [
    "NBC 2016 as adopted by the state and local authority",
    "Applicable BIS structural, electrical, plumbing, accessibility, and rainwater-management standards",
    `${authority} development plan, sanctioned layout, and current residential building permission process`,
  ];
  const commonConstraints = [
    "Verify the road-edge building line/setbacks, plot access, road width, and approved plot boundary from the local authority record; do not infer these from an image.",
    "Check permitted land use, ground coverage, FAR/FSI, height, parking, staircase, ventilation, septic/sewer, rainwater recharge, and utility reservations before construction.",
    "Check overlays that can change the permission path: master-plan zoning, lake/wetland/flood area, coastal/CRZ, heritage, airport, high-tension line, or layout regularisation status.",
  ];

  let stateRegulations = commonRegulations;
  let stateRecommendations = [
    "Use a shaded entrance, protected windows, a simple RCC/masonry grid, and locally available finishes that a small-town contractor can execute.",
  ];
  let regionalTerms = ["sit-out", "verandah", "chajja", "jaali", "courtyard"];
  const authorityConfidence: RegulatoryProfile["authorityConfidence"] = district && localAuthority
    ? "specific"
    : state ? "state-level" : "local-input-needed";

  if (normalizedState.includes("kerala")) {
    stateRegulations = [
      ...commonRegulations,
      "Kerala Municipality Building Rules (KMBR), current amended version, for a Municipality/Corporation jurisdiction",
      "Kerala Panchayat Building Rules (KPBR), current amended version, for a Grama Panchayat jurisdiction",
      "Kerala Municipality/Panchayat Act, local master plan, and road-width/setback schedules where applicable",
    ];
    stateRecommendations = [
      "Use a deep sloped roof or carefully drained terrace, generous eaves, a raised plinth, cross-ventilation, and monsoon-safe rainwater discharge.",
      "Use a Poomukham entrance, Charupadi sit-out, Nalukettu/Nadumuttam courtyard language, laterite or local stone, terracotta, and Mangalore-tile vocabulary only where the plot and budget support it.",
    ];
    regionalTerms = ["Poomukham", "Charupadi", "Nalukettu", "Nadumuttam", "Adukala", "laterite", "Mangalore tile", "monsoon drain"];
  } else if (normalizedState.includes("tamil")) {
    stateRegulations = [
      ...commonRegulations,
      "Tamil Nadu Combined Development and Building Rules (TNCDBR), current amended version",
      "CMDA rules for the Chennai Metropolitan Area or DTCP/local-body rules outside CMDA limits",
      "Relevant Corporation, Municipality, Town Panchayat, or Village Panchayat permission process",
    ];
    stateRecommendations = [
      "Use a shaded Thinnai or sit-out, a durable Kolam threshold, controlled west-facing glazing, ventilated jaali, and a heat-reflective roof/terrace strategy.",
      "Use Athangudi-style tile only as a focused accent, local brick/stone, terracotta, lime-look plaster, and a simple RCC frame for cost control.",
    ];
    regionalTerms = ["Thinnai", "Mutram", "Kolam threshold", "jaali", "Athangudi tile", "terracotta", "chajja"];
  } else if (normalizedState.includes("karnataka")) {
    stateRegulations = [
      ...commonRegulations,
      "Karnataka Town and Country Planning Act, 1961 and applicable current development-control regulations",
      "BBMP/BDA/BMRDA or the relevant City Municipal Council/Town Municipal Council/local planning authority rules",
      "Approved layout conditions, khata/property records, and local building licence process where applicable",
    ];
    stateRecommendations = [
      "Use a practical Jagali or shaded sit-out, deep eaves for monsoon, cross-ventilated openings, and a clear rainwater route away from the plinth.",
      "Use Mangalore-tile roof language, laterite/granite accents, exposed brick or earthy plaster, and simple MS/wood-look screens where locally available.",
    ];
    regionalTerms = ["Jagali", "sit-out", "Mangalore tile", "laterite", "granite", "jaali", "monsoon drain"];
  } else if (normalizedState.includes("andhra")) {
    stateRegulations = [
      ...commonRegulations,
      "Andhra Pradesh Building Rules, current amended version",
      "APCRDA/DTCP Andhra Pradesh or the relevant Corporation, Municipality, Nagar Panchayat, or Gram Panchayat rules",
    ];
    stateRecommendations = [
      "Prioritise shaded verandah, deep chajja, heat-reducing roof treatment, cross-ventilation, durable plinth protection, and a clear surface-water route.",
      "Use an Arugu/verandah threshold, local stone or brick, screened service zones, and restrained terracotta accents.",
    ];
    regionalTerms = ["Arugu", "verandah", "chajja", "jaali", "terracotta", "local stone", "heat-shaded roof"];
  } else if (normalizedState.includes("telangana")) {
    stateRegulations = [
      ...commonRegulations,
      "Telangana Building Rules, current amended version",
      "GHMC/HMDA/DTCP Telangana or the relevant municipal/local planning authority rules",
      "Approved layout, road-widening, parking, and building permission conditions for the site",
    ];
    stateRecommendations = [
      "Use deep chajjas, a shaded west facade, a ventilated stair/service screen, a reflective roof, and hard-wearing plinth protection for hot semi-arid conditions.",
      "Use a compact Arugu/verandah, local granite or stone accent, jaali, terracotta, and a regular RCC frame without decorative structural projections.",
    ];
    regionalTerms = ["Arugu", "verandah", "chajja", "jaali", "granite", "terracotta", "heat-shaded roof"];
  } else if (normalizedState.includes("puducherry") || normalizedState.includes("pondicherry")) {
    stateRegulations = [
      ...commonRegulations,
      "Puducherry Building Bye-laws and applicable local planning authority rules",
      "Coastal/flood/heritage checks where the site falls within a controlled overlay",
    ];
    stateRecommendations = [
      "Use shaded verandah, corrosion-resistant metalwork, monsoon drainage, cross-ventilation, and a restrained coastal palette.",
    ];
    regionalTerms = ["verandah", "thinnai", "kolam threshold", "jaali", "terracotta", "coastal drainage"];
  }

  if (district) {
    commonConstraints.unshift(`District: ${district}; confirm the district-specific master plan, road widening line, and competent approving authority.`);
  }
  if (climate.toLowerCase().includes("humid") || climate.toLowerCase().includes("monsoon")) {
    stateRecommendations.push("Protect exposed steel and balcony edges, slope all wet-area surfaces to drains, and keep rainwater outlets visible and maintainable.");
  }

  return {
    applicableRegulations: stateRegulations,
    planningConstraints: commonConstraints,
    designRecommendations: stateRecommendations,
    regionalTerms,
    authorityConfidence,
  };
}

// ─── IMAGE VISION SCAN (Gemini Vision) ────────────────────────────────────────
router.post("/scan-image", async (req, res) => {
  const { imageBase64, mimeType = "image/jpeg" } = req.body as { imageBase64?: string; mimeType?: string };

  if (typeof imageBase64 !== "string" || imageBase64.length < 100) {
    res.status(400).json({ error: "imageBase64 required" });
    return;
  }

  const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
  if (!allowedMimeTypes.has(mimeType)) {
    res.status(400).json({ error: "Unsupported image type. Use JPEG, PNG, or WebP." });
    return;
  }

  // Accept raw base64 from the client, but also tolerate a data URL from
  // other clients. Reject oversized requests before spending a vision call.
  const cleanBase64 = imageBase64.replace(/^data:image\/[a-z+]+;base64,/, "");
  if (cleanBase64.length > 15_000_000) {
    res.status(413).json({ error: "Image is too large after compression. Please upload a smaller image." });
    return;
  }

  const GEMINI_KEY = process.env["GEMINI_API_KEY"];
  if (!GEMINI_KEY) {
    res.status(500).json({ error: "Gemini API key not configured" });
    return;
  }

  const prompt = `You are ArchAI's plot-survey vision engine. Act as a senior Indian architect, land surveyor, and civil engineer. Analyze the complete image before answering. This may be a satellite image, site photograph, sanctioned-plan scan, hand sketch, or a low-quality drawing.

ACCURACY PROTOCOL:
1. First classify the source image and its usable evidence: image type, visible boundary, legible labels, scale bar, dimension arrows, compass/north arrow, road edges, landmarks, and image quality.
2. Trace the actual plot boundary corner by corner. Distinguish the user's plot from neighboring plots, roads, shadows, vegetation, compound walls, and buildings. Do not treat a roof outline or shadow as a plot boundary.
3. Read written dimensions, survey numbers, scale bars, and orientation marks carefully. If dimensions are not explicitly visible or tied to a reliable scale/reference, return null rather than guessing from pixels. Never manufacture feet from image proportions.
4. Establish north only from a visible north arrow/compass or an explicitly labelled map. If north is unavailable, say so and use image-relative labels only; do not assume the top of the image is north.
5. Identify road access from visible road surface, labels, curb/edge, or a clear access lane. Count road-facing sides only when supported by evidence.
6. For each conclusion, use calibrated uncertainty. Use high confidence only when boundary/orientation/dimensions are clearly supported, medium when some evidence exists, and low when the image is ambiguous.
7. Separate observed facts from professional recommendations. Vastu observations are advisory and must never override measured geometry, local by-laws, geotechnical testing, or a licensed professional's design.
8. Look for Indian site clues: survey stones, boundary pillars, compound walls, utility poles, drainage, benchmark levels, road widths, plot numbers, handwritten dimensions, north arrows, and common feet/metre notation.

Return ONLY valid JSON matching this structure. Use null for unknown numbers, empty arrays for no reliable items, and "not visible" when a text field cannot be established from the image. Do not include markdown or comments:
{
  "plotShape": "<rectangular/square/irregular/L-shaped/triangular/trapezoidal/corner/unknown>",
  "estimatedWidth": <number in feet or null>,
  "estimatedLength": <number in feet or null>,
  "estimatedAreaSqFt": <number or null>,
  "confidence": "<high/medium/low>",
  "dimensionConfidence": "<high/medium/low/none>",
  "dimensionBasis": "<explicit-label/scale-bar/survey-reference/known-object/proportional-estimate/cannot-determine>",
  "dimensionEvidence": "<quote or describe the exact visible dimension, scale, or reference used; do not invent>",
  "roadFacing": "<North/South/East/West/NE/NW/SE/SW/Corner/unknown>",
  "northSource": "<visible-north-arrow/compass/map-label/inferred-from-context/not-visible>",
  "numberOfRoadSides": <integer 0 to 3>,
  "boundaryConfidence": "<high/medium/low>",
  "boundaryDescription": "<how the plot boundary was identified and any ambiguous edges>",
  "surroundings": {
    "north": "<road/compound wall/open plot/building/vegetation/water/other/unknown>",
    "south": "<road/compound wall/open plot/building/vegetation/water/other/unknown>",
    "east": "<road/compound wall/open plot/building/vegetation/water/other/unknown>",
    "west": "<road/compound wall/open plot/building/vegetation/water/other/unknown>"
  },
  "visibleLabels": ["<legible text, survey number, dimension, or map label>"],
  "existingStructures": "<buildings, compound walls, gates, utilities, or other structures actually visible>",
  "vegetation": "<trees, gardens, crops, or open areas actually visible>",
  "topography": "<flat/gently sloped/steeply sloped/undulating/unknown>",
  "soilVisible": "<soil color/type only if visually supported; otherwise not visible>",
  "imageType": "<satellite/aerial/site-photo/blueprint/sketch/hand-drawn/mixed/unknown>",
  "imageQuality": "<excellent/good/fair/poor>",
  "vastuObservation": "<cautious initial observation based only on verified orientation and shape, or orientation not available>",
  "keyObservations": [
    "<most important verified observation>",
    "<second verified observation>",
    "<third verified observation>"
  ],
  "recommendedEntrance": "<direction or side, only if road access and orientation support it; otherwise needs site planning>",
  "plotSuitability": "<excellent/good/average/needs-attention/insufficient-evidence>",
  "warnings": ["<specific uncertainty, access, drainage, boundary, slope, or documentation concern>"],
  "aiSuggestion": "<one practical next action, such as confirming dimensions with a survey or uploading a clearer plan>"
}`;

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${GEMINI_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { inline_data: { mime_type: mimeType, data: cleanBase64 } },
              { text: prompt },
            ],
          }],
          generationConfig: {
            maxOutputTokens: 2048,
            temperature: 0.05,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error("Gemini API error:", errText);
      res.status(500).json({ error: "Image scan failed" });
      return;
    }

    const geminiData = await geminiRes.json() as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    let scan: Record<string, unknown>;
    try {
      // JSON mode normally returns a clean object. The boundary extraction
      // keeps the endpoint resilient to a provider-side fenced response.
      const cleanedText = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const firstBrace = cleanedText.indexOf("{");
      const lastBrace = cleanedText.lastIndexOf("}");
      const jsonText = firstBrace >= 0 && lastBrace > firstBrace
        ? cleanedText.slice(firstBrace, lastBrace + 1)
        : cleanedText;
      const parsed = JSON.parse(jsonText) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Vision response was not a JSON object");
      }
      scan = parsed as Record<string, unknown>;
    } catch {
      scan = {
        plotShape: "unknown",
        estimatedWidth: null,
        estimatedLength: null,
        estimatedAreaSqFt: null,
        imageType: "unknown",
        confidence: "low",
        dimensionConfidence: "none",
        dimensionBasis: "cannot-determine",
        keyObservations: ["The image could not be converted into a reliable structured survey result."],
        warnings: ["Manual dimensions are required. Upload a clearer image with a visible scale or labelled boundaries."],
      };
    }

    // Never pass an invalid dimension into the design form. The model must
    // provide both dimensions and a reliable basis before they are trusted.
    const width = typeof scan.estimatedWidth === "number" ? scan.estimatedWidth : null;
    const length = typeof scan.estimatedLength === "number" ? scan.estimatedLength : null;
    const dimensionConfidence = scan.dimensionConfidence;
    const dimensionBasis = scan.dimensionBasis;
    if (
      width == null || length == null ||
      !Number.isFinite(width) || !Number.isFinite(length) ||
      width <= 0 || length <= 0 ||
      dimensionConfidence === "none" ||
      dimensionBasis === "cannot-determine"
    ) {
      scan.estimatedWidth = null;
      scan.estimatedLength = null;
    }

    res.json({ success: true, scan });
  } catch (err) {
    console.error("Vision scan error:", err);
    res.status(500).json({ error: "Image scan failed" });
  }
});

router.post("/upload", upload.single("image"), (req, res) => {
  const projectName = String(req.body.projectName || "My Home Project").trim();
  const location = String(req.body.location || "").trim();
  const district = String(req.body.district || "").trim();
  const localAuthority = String(req.body.localAuthority || "").trim();
  const plotWidth = parseFloat(req.body.plotWidth) || 20;
  const plotLength = parseFloat(req.body.plotLength) || 40;
  const plotStyle = req.body.plotStyle || "modern";
  const tier = req.body.tier || "free";
  const soilType = req.body.soilType || "loamy";
  const geoRegion = req.body.geoRegion || "North India";
  const geoState = req.body.geoState || "";
  const climate = req.body.climate || "Composite";
  const latitude = req.body.latitude ? parseFloat(req.body.latitude) : undefined;
  const longitude = req.body.longitude ? parseFloat(req.body.longitude) : undefined;

  const uploadId = randomUUID();

  uploadStore.set(uploadId, {
    uploadId,
    filename: req.file?.filename || "no-image",
    projectName,
    location,
    district,
    localAuthority,
    plotWidth,
    plotLength,
    plotStyle,
    tier,
    soilType,
    geoRegion,
    geoState,
    climate,
    latitude,
    longitude,
    createdAt: new Date(),
  });

  res.json({
    uploadId,
    message: "Plot image uploaded successfully",
    plotWidth,
    plotLength,
    plotStyle,
    tier,
  });
});

// ─── FRONT ELEVATION CONCEPT GENERATOR ───────────────────────────────────────
router.post("/:uploadId/front-elevations", async (req, res) => {
  const { uploadId } = req.params;
  const record = uploadStore.get(uploadId);

  if (!record) {
    res.status(404).json({ error: "NOT_FOUND", message: "Upload not found. Please upload again." });
    return;
  }

  const body = req.body as { count?: unknown; plotScan?: unknown };
  const requestedCount = Number(body.count);
  const count = Number.isFinite(requestedCount)
    ? Math.min(Math.max(Math.round(requestedCount), 1), 5)
    : 4;
  const plotScan = body.plotScan && typeof body.plotScan === "object" && !Array.isArray(body.plotScan)
    ? body.plotScan as Record<string, unknown>
    : {};

  const template = generateDynamicTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const regulatoryProfile = getRegulatoryProfile(
    record.geoState,
    record.district,
    record.localAuthority,
    record.climate,
  );
  const roomProgram = template.rooms.slice(0, 10).map((room) => room.name).join(", ");
  const sourceImagePath = record.filename !== "no-image"
    ? path.join(uploadDir, record.filename)
    : null;
  const hasSourceImage = Boolean(sourceImagePath && fs.existsSync(sourceImagePath));

  const directions = [
    {
      style: "contemporary-indian",
      title: "Contemporary Indian",
      intent: "A balanced contemporary Indian home with clean plaster planes, a shaded balcony or sit-out, warm local stone, deep window reveals, and a practical family entry.",
      executionSummary: "A balanced family facade that looks finished without relying on expensive shapes or imported materials.",
      facadeSystem: "RCC frame with 230 mm masonry infill, smooth exterior plaster, one accent wall, and a simple parapet.",
      openings: "Use repeated 4 ft window modules where possible; keep the main door protected by a 3–4 ft chajja.",
      materials: "Exterior weatherproof paint, local stone or textured tile on one feature band, powder-coated MS railing, standard uPVC or aluminium windows.",
      costTier: "Standard family budget",
    },
    {
      style: "climate-responsive",
      title: "Climate Responsive",
      intent: `A climate-responsive facade for ${record.climate}: strong horizontal sunshades, cross-ventilated openings, protected windows, a shaded entrance, and region-appropriate materials.`,
      executionSummary: "A cooler, lower-maintenance front that prioritises shade, ventilation, and protection from heavy rain or heat.",
      facadeSystem: "RCC frame with recessed openings, continuous chajjas, a ventilated stair/service screen, and a roof rainwater edge.",
      openings: "Keep windows on opposite or adjacent walls for cross-ventilation; shade west and south openings more deeply.",
      materials: "Light-colour weatherproof paint, local stone at the plinth, anti-skid exterior tile at steps, and corrosion-resistant metalwork.",
      costTier: "Standard family budget",
    },
    {
      style: "regional-vernacular",
      title: "Regional Vernacular",
      intent: `A refined regional Indian interpretation for ${record.geoRegion}${record.geoState ? `, ${record.geoState}` : ""}, using locally believable proportions, roof language, screens, and materials without becoming decorative or impractical.`,
      executionSummary: "A locally familiar front elevation using climate-suitable roof, screen, and material choices that local masons can reproduce.",
      facadeSystem: "Simple RCC frame with a regional roof or parapet treatment, shaded verandah, and a masonry privacy screen.",
      openings: "Use shaded windows with practical sill heights; keep service openings screened rather than exposed to the road.",
      materials: "Locally available brick, stone, tile, lime-look or earthy exterior paint, and simple MS or timber-look screens.",
      costTier: "Economy to standard family budget",
    },
    {
      style: "modern-premium",
      title: "Modern Premium",
      intent: "A premium but buildable compact-home facade with disciplined massing, one strong material accent, a carefully framed balcony, concealed services, and a clear car/pedestrian entry.",
      executionSummary: "A sharper modern look with one premium accent, while keeping the structure and service layout straightforward.",
      facadeSystem: "Regular RCC frame, one framed balcony or projecting porch, concealed rainwater discharge, and a controlled material palette.",
      openings: "Use a consistent vertical alignment for windows; protect large openings with slab projections or vertical fins.",
      materials: "Exterior paint, limited stone/large-format tile, aluminium or uPVC glazing, MS railing, and durable exterior lighting points.",
      costTier: "Standard to premium family budget",
    },
    {
      style: "cost-conscious",
      title: "Cost Conscious",
      intent: "A cost-conscious elevation using a simple structural grid, repeated window modules, economical plaster and paint, limited cladding, and details that local contractors can execute reliably.",
      executionSummary: "The lowest-complexity option: repeated sizes, less cladding, fewer projections, and easy-to-source finishes.",
      facadeSystem: "Straight RCC frame with a simple parapet, one shallow chajja line, and no unsupported cantilevers or complex curves.",
      openings: "Repeat standard door and window sizes to reduce fabrication waste; keep openings aligned floor to floor.",
      materials: "Exterior weatherproof paint, local tile only at the entrance, standard MS railing, and standard uPVC or aluminium windows.",
      costTier: "Economy family budget",
    },
  ];

  try {
    const { editImages, generateImageBuffer } = await import("@workspace/integrations-openai-ai-server");
    const commonBrief = `This is a plot-specific, self-build front elevation for a real Indian family residence.
Project: ${record.projectName}.
Location hierarchy: ${record.location || "not specified"} → ${record.geoState || "state not specified"} → ${record.district || "district not specified"} → ${record.localAuthority || "local authority not specified"}.
Plot: ${record.plotWidth} ft frontage × ${record.plotLength} ft depth.
Plot shape from scan: ${String(plotScan.plotShape ?? "not verified")}.
Road-facing side: ${String(plotScan.roadFacing ?? "not verified")}.
Number of road sides: ${String(plotScan.numberOfRoadSides ?? "not verified")}.
Climate: ${record.climate}. Region: ${record.geoRegion}${record.geoState ? `, ${record.geoState}` : ""}.
Soil context: ${record.soilType}.
Likely room program: ${roomProgram}.
Visible site context: ${String(plotScan.existingStructures ?? "not verified")}.
Topography: ${String(plotScan.topography ?? "not verified")}.
Applicable regulations: ${regulatoryProfile.applicableRegulations.join(" | ")}.
Planning constraints: ${regulatoryProfile.planningConstraints.join(" | ")}.
South Indian vocabulary to use only where contextually appropriate: ${regulatoryProfile.regionalTerms.join(", ")}.
Regional design recommendations: ${regulatoryProfile.designRecommendations.join(" | ")}.

Design constraints:
- Treat the supplied plot image as site context, not as a floor plan unless it clearly is one.
- Respect the exact frontage and depth; create a facade that can fit this plot and the stated room program.
- Keep columns, beams, balcony slabs, stairs, windows, parapets, rainwater outlets, and service zones structurally plausible.
- Resolve a usable vehicle gate and pedestrian entry on the road-facing edge.
- Use realistic Indian residential construction, not a fantasy mansion or a generic global villa.
- Do not add impossible cantilevers, unsupported floating rooms, excessive glazing, or details that conflict with a compact plot.
- Show a straight-on front architectural visualization in a wide 3:2 composition, at eye level, with the complete building visible.
- Do not show a floor plan, aerial view, side view, interior, people, cars covering the facade, written dimensions, signage, watermark, logo, or illegible text.
- Make the selected direction understandable to a local contractor: clear columns, beams, slab edges, doors, windows, parapet, gate, steps, and service locations.
- Do not invent exact setback, FAR/FSI, coverage, height, or approval numbers; use the jurisdiction context as a design constraint and keep uncertain values out of the image.
- This image is the visual front-elevation choice. The returned builder brief carries the measurements and practical instructions separately.`;

    const jobs = directions.slice(0, count).map(async (direction, index) => {
      const prompt = `${commonBrief}

Facade direction: ${direction.title}.
Design intent: ${direction.intent}

Generate a polished architectural front-elevation concept image. Make the result materially specific, calm, and buildable. Keep the facade composition different from the other directions through its massing, shading, material balance, and opening rhythm, while retaining the same plot constraints.`;

      const imageBuffer = hasSourceImage
        ? await editImages([sourceImagePath!], prompt, undefined, "1536x1024")
        : await generateImageBuffer(prompt, "1536x1024");

      return {
        id: `${uploadId}-elevation-${index + 1}`,
        title: direction.title,
        style: direction.style,
        designIntent: direction.intent,
        executionSummary: direction.executionSummary,
        facadeSystem: direction.facadeSystem,
        openings: direction.openings,
        materials: direction.materials,
        costTier: direction.costTier,
        buildabilityNotes: [
          `Frontage basis: ${record.plotWidth} ft; plot depth: ${record.plotLength} ft.`,
          `Keep the road-side gate, pedestrian entry, parking, and every projection inside the actual site boundary and approved setback.`,
          `Jurisdiction: ${record.localAuthority || "local authority to be confirmed"}; use the applicable regulations and planning constraints in the project brief.`,
          "Before ordering materials, measure the built wall, verify the finished floor level and plinth height, and mark drainage/electrical service points on site.",
        ].join(" "),
        imageDataUrl: `data:image/png;base64,${imageBuffer.toString("base64")}`,
      };
    });

    const results = await Promise.allSettled(jobs);
    const elevations = results
      .filter((result): result is PromiseFulfilledResult<Awaited<(typeof jobs)[number]>> => result.status === "fulfilled")
      .map((result) => result.value);

    if (elevations.length === 0) {
      const firstRejected = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
      console.error("Front elevation generation failed:", firstRejected?.reason);
      const providerMessage = firstRejected?.reason instanceof Error
        ? firstRejected.reason.message
        : String(firstRejected?.reason ?? "");
      if (
        providerMessage.includes("no credits remaining") ||
        providerMessage.includes("insufficient_quota") ||
        (firstRejected?.reason && typeof firstRejected.reason === "object" && "status" in firstRejected.reason && firstRejected.reason.status === 429)
      ) {
        res.status(402).json({
          error: "IMAGE_PROVIDER_NO_CREDITS",
          message: "Image generation needs available OpenAI API credits. Add image/API credit to the connected OpenAI account, then choose Generate again.",
        });
        return;
      }
      res.status(502).json({
        error: "FRONT_ELEVATION_GENERATION_FAILED",
        message: "The front-elevation package could not be generated right now. Try again in a moment.",
      });
      return;
    }

    res.json({
      success: true,
      uploadId,
      generatedCount: elevations.length,
      requestedCount: count,
      elevations,
    });
  } catch (err) {
    console.error("Front elevation generator error:", err);
    res.status(500).json({ error: "Front elevation generation is unavailable right now." });
  }
});

router.get("/:uploadId/design", (req, res) => {
  const { uploadId } = req.params;
  const record = uploadStore.get(uploadId);

  if (!record) {
    res.status(404).json({ error: "NOT_FOUND", message: "Upload not found. Please upload again." });
    return;
  }

  const template = generateDynamicTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const regulatoryProfile = getRegulatoryProfile(
    record.geoState,
    record.district,
    record.localAuthority,
    record.climate,
  );
  const electricalElements = getElectricalRecommendations(template, record.tier);
  const plumbingElements = getPlumbingRecommendations(template, record.tier);
  const costEstimate = getCostEstimate(template, record.tier);

  const soil = SOIL_DATA[record.soilType];
  const foundationRec = soil
    ? `Foundation: ${soil.foundation} (depth: ${soil.depth})`
    : "Foundation: Isolated footing for stable soil conditions";
  const bearingRec = soil
    ? `Bearing capacity: ${soil.bearing} — ${soil.costImpact}`
    : "Bearing capacity: Standard RCC footing design";

  const seismicZoneMap: Record<string, string> = {
    "North India": "Zone IV (High Seismic)", "South India": "Zone II–III (Low–Moderate)",
    "East India": "Zone III–IV", "West India": "Zone III–IV",
    "Northeast India": "Zone V (Very High Seismic)", "Central India": "Zone II–III",
  };
  const seismicZone = seismicZoneMap[record.geoRegion] || "Zone III (Moderate)";

  const structuralRecs = [
    `Plot ${record.plotWidth}×${record.plotLength} ft (${(record.plotWidth * record.plotLength).toFixed(0)} sq ft) — ${template.plotSize} category`,
    foundationRec,
    bearingRec,
    `Region: ${record.geoRegion}${record.geoState ? ` (${record.geoState})` : ""} | Climate: ${record.climate}`,
    `Seismic Design: ${seismicZone} — design per IS 1893:2016`,
    "Structure: RCC frame with M20 concrete and Fe415 TMT steel (min)",
    "Exterior walls: 230 mm fly-ash brick (IS 12894); Interior: 115 mm AAC block",
    "Roof: 125 mm RCC flat slab with 2-coat APP waterproofing membrane",
    "Column size: 230×300 mm (G+1); 300×400 mm (G+2) — verify with structural engineer",
    "Beam: Main 230×450 mm; Secondary 230×300 mm — as per loading",
    ...(soil?.warnings.slice(0, 2) ?? []),
    ...(record.tier === "premium" ? [
      "Earthquake-resistant design: Ductile detailing per IS 13920:2016",
      "Double-glazed uPVC windows for thermal insulation (U-value < 2.0 W/m²K)",
      "Solar PV readiness: 25 mm conduit from roof to DB for future panels",
    ] : []),
  ].filter(Boolean) as string[];

  const soilData = soil ? { type: record.soilType, ...soil } : null;

  const geoData = {
    projectName: record.projectName,
    location: record.location,
    district: record.district,
    localAuthority: record.localAuthority,
    region: record.geoRegion,
    state: record.geoState,
    climate: record.climate,
    latitude: record.latitude,
    longitude: record.longitude,
    applicableRegulations: regulatoryProfile.applicableRegulations,
    planningConstraints: regulatoryProfile.planningConstraints,
    designRecommendations: regulatoryProfile.designRecommendations,
    regionalTerms: regulatoryProfile.regionalTerms,
    authorityConfidence: regulatoryProfile.authorityConfidence,
  };

  res.json({
    uploadId,
    template,
    recommendations: {
      electrical: electricalElements,
      plumbing: plumbingElements,
      structural: structuralRecs,
    },
    soilData,
    geoData,
    costEstimate: record.tier === "free" ? undefined : costEstimate,
    tier: record.tier,
  });
});

// ─── AI ANALYZE — Full Architectural Report ────────────────────────────────
router.post("/:uploadId/analyze", async (req, res) => {
  const { uploadId } = req.params;
  const record = uploadStore.get(uploadId);

  if (!record) {
    res.status(404).json({ error: "NOT_FOUND", message: "Upload not found." });
    return;
  }

  const template = generateDynamicTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const area = record.plotWidth * record.plotLength;
  const areaM2 = (area * 0.0929).toFixed(1);
  const styleLabel = record.plotStyle.replace(/_/g, " ");
  const roomNames = template.rooms.slice(0, 8).map((r) => r.name).join(", ");
  const soil = SOIL_DATA[record.soilType];
  const regulatoryProfile = getRegulatoryProfile(
    record.geoState,
    record.district,
    record.localAuthority,
    record.climate,
  );

  const soilContext = soil
    ? `GEOTECHNICAL DATA:
- Soil: ${soil.label} | Foundation: ${soil.foundation} | Depth: ${soil.depth}
- Bearing capacity: ${soil.bearing} | Cost impact: ${soil.costImpact}
- Key warnings: ${soil.warnings.join("; ")}`
    : `GEOTECHNICAL DATA: Standard soil conditions assumed`;

  const prompt = `You are ArchAI — India's most advanced AI Architect, equivalent to a PhD-qualified practitioner with expertise in architecture, structural engineering, MEP, Vastu, cost estimation, and building codes. Analyze this plot and produce a comprehensive architectural report as VALID JSON ONLY (no markdown, no text outside JSON).

PLOT DETAILS:
- Project: ${record.projectName}
- Location hierarchy: ${record.location || "not provided"} → ${record.geoState || "not provided"} → ${record.district || "not provided"} → ${record.localAuthority || "not provided"}
- Dimensions: ${record.plotWidth} × ${record.plotLength} ft (${area} sq ft / ${areaM2} m²)
- Style: ${styleLabel} | Rooms: ${template.rooms.length} (${roomNames}${template.rooms.length > 8 ? "…" : ""})
- Plot category: ${template.plotSize}
- Region: ${record.geoRegion}${record.geoState ? ` (${record.geoState})` : ""} | Climate: ${record.climate}
- GPS: ${record.latitude != null ? `${record.latitude.toFixed(4)}°N, ${record.longitude?.toFixed(4)}°E` : "not provided"}
${soilContext}

JURISDICTION CONTEXT:
- Applicable regulations: ${regulatoryProfile.applicableRegulations.join(" | ")}
- Planning constraints: ${regulatoryProfile.planningConstraints.join(" | ")}
- Regional design recommendations: ${regulatoryProfile.designRecommendations.join(" | ")}
- South Indian terms to use only when appropriate: ${regulatoryProfile.regionalTerms.join(", ")}
- Do not invent exact local setbacks, FAR/FSI, coverage, height, parking, or approval values. If the authority-specific value is not supplied, say "confirm from the current local authority schedule" and give the user the input needed to verify it.

Return ONLY this exact JSON structure (all fields required, be specific and technical):
{
  "spaceScore": <integer 55-98, realistic for this plot size>,
  "vastuScore": <integer 50-99, based on style and room placements>,
  "lightScore": <integer 55-99, based on orientation and climate>,
  "sustainabilityScore": <integer 40-95, based on climate-responsive design potential>,
  "structuralScore": <integer 60-98, based on soil and plot geometry>,
  "plotSummary": "<3-4 sentences — technical summary covering plot proportions, soil implications, climate context, and design opportunity for ${record.plotWidth}×${record.plotLength} ft in ${record.geoRegion}>",
  "insights": [
    "<insight 1: space efficiency — specific room area ratios, circulation %, built-up vs open>",
    "<insight 2: natural light & ventilation given ${record.climate} climate — orientation, window placement>",
    "<insight 3: structural implication of ${soil?.label ?? "the soil"} on foundation and construction cost>",
    "<insight 4: Vastu compliance — which rooms align, which need adjustment>",
    "<insight 5: sustainability potential — passive strategies suited for ${record.climate} climate>"
  ],
  "structuralReport": {
    "recommendedSystem": "<structural system — RCC frame / load-bearing / steel frame with reason>",
    "columnGrid": "<column spacing recommendation with dimensions e.g. '3.5m × 4.0m grid with 300×300mm columns'>",
    "beamSizes": "<beam depth and width recommendation with IS 456 reference>",
    "slabThickness": "<slab recommendation in mm with span rationale>",
    "foundationDetail": "<very specific foundation type, depth, and why — referencing soil bearing capacity>",
    "seismicDesign": "<IS 1893:2016 zone for this region, design recommendation>",
    "steelGrade": "<recommended steel grade and concrete grade>",
    "warnings": ["<structural warning 1 specific to this soil/region>", "<warning 2>"],
    "engineerNote": "Structural drawings must be signed and sealed by a licensed Structural Engineer (RCC Designer) before submitting to local authority for building permit."
  },
  "mepReport": {
    "electrical": {
      "connectedLoad": "<estimated total connected load in kW for this home size>",
      "serviceEntrance": "<1-phase or 3-phase recommendation with amperage>",
      "circuits": ["<circuit 1: name, load, MCB rating>", "<circuit 2>", "<circuit 3>", "<circuit 4>"],
      "solarPotential": "<kWp potential based on roof area, estimated units/day>",
      "earthingType": "<pipe/plate earthing recommendation per IS 3043>"
    },
    "plumbing": {
      "waterDemand": "<daily demand in litres based on IS 1172 for estimated occupancy>",
      "storageTank": "<overhead tank capacity recommendation>",
      "groundSump": "<underground sump size recommendation>",
      "drainagePipe": "<soil pipe size and slope recommendation>",
      "sanitationType": "<septic tank / STP recommendation based on plot size and region>"
    },
    "hvac": {
      "coolingLoad": "<estimated AC requirement in Tons (TR) for this plot>",
      "passiveStrategies": ["<strategy 1 for ${record.climate} climate>", "<strategy 2>", "<strategy 3>"],
      "ventilationNote": "<natural ventilation potential and mechanical backup if needed>"
    }
  },
  "codeCompliance": {
    "coverageAllowed": "<typical plot coverage % allowed in ${record.geoRegion}>",
    "estimatedCoverage": "<estimated coverage % for this layout>",
    "farFsi": "<typical FAR/FSI for this region and plot category>",
    "setbacks": "<front/side/rear setback requirements for this region>",
    "heightLimit": "<recommended max height before lift/fire NOC is needed>",
    "parkingRequired": "<number of car spaces required for this home size>",
    "rainwaterHarvesting": "<mandatory or recommended based on plot area>",
    "reraNote": "<RERA applicability note for this project scale>"
  },
  "boqSummary": {
    "plotAreaSqFt": ${area},
    "builtUpAreaSqFt": <estimate built-up area based on plot and style>,
    "estimatedCostRange": "<e.g. ₹X lakh – ₹Y lakh for this plot in ${record.geoRegion}>",
    "majorItems": [
      { "item": "Cement (OPC 53)", "quantity": "<qty in bags>", "rate": "₹400/bag", "amount": "<₹ amount>" },
      { "item": "Steel TMT Fe415", "quantity": "<qty in MT>", "rate": "₹62,000/MT", "amount": "<₹ amount>" },
      { "item": "Brick / AAC Block", "quantity": "<qty>", "rate": "<rate>", "amount": "<₹ amount>" },
      { "item": "Sand (M-Sand)", "quantity": "<qty in cft>", "rate": "₹38/cft", "amount": "<₹ amount>" },
      { "item": "Aggregate 20mm", "quantity": "<qty in cft>", "rate": "₹30/cft", "amount": "<₹ amount>" },
      { "item": "Electrical (wiring, DB, fittings)", "quantity": "Lump sum", "rate": "-", "amount": "<₹ amount>" },
      { "item": "Plumbing & Sanitation", "quantity": "Lump sum", "rate": "-", "amount": "<₹ amount>" },
      { "item": "Flooring (vitrified tile)", "quantity": "<sqft>", "rate": "₹85/sqft", "amount": "<₹ amount>" },
      { "item": "Doors & Windows", "quantity": "<no. of units>", "rate": "-", "amount": "<₹ amount>" },
      { "item": "Painting (interior + exterior)", "quantity": "<sqft>", "rate": "₹25/sqft", "amount": "<₹ amount>" }
    ]
  },
  "alternatives": [
    {
      "name": "<layout alternative 1 name>",
      "description": "<2 sentences describing this alternative for this exact ${record.plotWidth}×${record.plotLength} ft plot>",
      "benefit": "<key advantage in 8 words or less>",
      "vastuRating": "<Excellent/Good/Average>",
      "costChange": "<e.g. +5% or -8% or Similar>"
    },
    {
      "name": "<layout alternative 2 name>",
      "description": "<2 sentences>",
      "benefit": "<key advantage>",
      "vastuRating": "<Excellent/Good/Average>",
      "costChange": "<e.g. +10% or Similar>"
    },
    {
      "name": "<layout alternative 3 name>",
      "description": "<2 sentences>",
      "benefit": "<key advantage>",
      "vastuRating": "<Excellent/Good/Average>",
      "costChange": "<e.g. -5% or Similar>"
    }
  ],
  "proTips": [
    "<tip 1: specific architectural tip for ${record.plotWidth}×${record.plotLength} ft ${styleLabel} — with a specific measurement or ratio>",
    "<tip 2: Vastu + orientation tip for ${record.geoRegion} — mention compass direction and room>",
    "<tip 3: CRITICAL foundation tip for ${soil?.label ?? "this soil"} — exact specification for contractor>",
    "<tip 4: MEP planning tip — hide conduits/pipes, DB location, main valve location>",
    "<tip 5: material selection tip for ${record.climate} climate — with INR cost comparison>",
    "<tip 6: cost optimization — where to spend more and where to save, specific to this project>"
  ],
  "vastuNotes": "<comprehensive Vastu analysis — which directions align, which rooms to adjust, main entrance direction, kitchen placement, master bedroom placement — all for this specific ${record.plotWidth}×${record.plotLength} ft layout>",
  "materialRec": "<complete material specification: structural system, masonry type, flooring, roofing, doors/windows — with grade and INR cost per unit for ${record.climate} climate in ${record.geoRegion}>",
  "foundationNote": "<one precise sentence for the contractor: exactly what foundation type, depth, concrete grade, and key precaution for ${soil?.label ?? "this soil"} in ${record.geoRegion}>",
  "sustainabilityTips": [
    "<sustainability tip 1: passive cooling/heating strategy for ${record.climate}>",
    "<tip 2: water conservation — rainwater harvesting sizing for this roof area>",
    "<tip 3: solar PV potential and cost-benefit for ${record.geoRegion}>",
    "<tip 4: green material recommendation with environmental benefit>"
  ]
}`;

  try {
    const rawText = await callGemini(prompt, 4096);
    let analysis: Record<string, unknown>;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      analysis = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch {
      analysis = buildFallbackAnalysis(record, template, soil, area, styleLabel);
    }

    res.json({ uploadId, analysis, template: { name: template.name, style: template.style, plotWidth: record.plotWidth, plotLength: record.plotLength, rooms: template.rooms.length } });
  } catch (err) {
    console.error("Analyze error:", err);
    const analysis = buildFallbackAnalysis(record, template, soil, area, styleLabel);
    res.json({ uploadId, analysis, template: { name: template.name, style: template.style, plotWidth: record.plotWidth, plotLength: record.plotLength, rooms: template.rooms.length }, fallback: true });
  }
});

// ─── BOQ GENERATOR ─────────────────────────────────────────────────────────
router.post("/:uploadId/boq", async (req, res) => {
  const { uploadId } = req.params;
  const record = uploadStore.get(uploadId);

  if (!record) {
    res.status(404).json({ error: "NOT_FOUND" });
    return;
  }

  const template = generateDynamicTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const area = record.plotWidth * record.plotLength;
  const soil = SOIL_DATA[record.soilType];

  const prompt = `You are ArchAI — India's expert quantity surveyor and cost estimator. Generate a detailed Bill of Quantities (BOQ) for this residential project.

PROJECT:
- Plot: ${record.plotWidth}×${record.plotLength} ft (${area} sqft) | Style: ${record.plotStyle.replace(/_/g, " ")}
- Region: ${record.geoRegion}${record.geoState ? ` (${record.geoState})` : ""} | Climate: ${record.climate}
- Soil: ${soil?.label ?? "Standard soil"} | Foundation: ${soil?.foundation ?? "Isolated footing"}
- Rooms: ${template.rooms.length} (${template.rooms.map(r => r.name).join(", ")})
- Estimated built-up area: ${Math.round(area * 0.7)} sqft (assuming 70% coverage)

Return ONLY valid JSON — a complete BOQ with accurate 2024 Indian market rates:
{
  "projectSummary": {
    "plotArea": "${area} sqft",
    "builtUpArea": "<estimate sqft>",
    "numberOfFloors": "<estimate based on plot and style>",
    "constructionGrade": "<Economy / Standard / Premium based on style>",
    "regionCostFactor": "<low/medium/high with note>",
    "estimatedDuration": "<construction timeline in months>"
  },
  "sections": [
    {
      "section": "A — Earthwork & Foundation",
      "items": [
        { "sno": "A1", "description": "Site clearing and grubbing", "unit": "sqft", "qty": <qty>, "rate": "<₹/unit>", "amount": "<₹>" },
        { "sno": "A2", "description": "Excavation for foundation (manual + machine)", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" },
        { "sno": "A3", "description": "Anti-termite treatment (pre-construction, IS 6313)", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "A4", "description": "${soil?.foundation ?? 'Isolated RCC footing'}", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" },
        { "sno": "A5", "description": "PCC M10 lean concrete below footing (75mm)", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" },
        { "sno": "A6", "description": "Backfilling with murrum/sand (compacted layers)", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" }
      ]
    },
    {
      "section": "B — RCC Structure",
      "items": [
        { "sno": "B1", "description": "RCC columns M20 with Fe415 TMT bars", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" },
        { "sno": "B2", "description": "RCC beams M20 with Fe415 TMT bars", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" },
        { "sno": "B3", "description": "RCC slab 125mm M20 with Fe415 TMT bars", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "B4", "description": "Lintel beams over openings", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" },
        { "sno": "B5", "description": "Staircase RCC M20 with MS railing", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" }
      ]
    },
    {
      "section": "C — Masonry",
      "items": [
        { "sno": "C1", "description": "External walls 230mm fly-ash brick CM 1:6", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "C2", "description": "Internal walls 115mm AAC block CM 1:6", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "C3", "description": "DPC (Damp Proof Course) 40mm CM 1:2 + bitumen", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" }
      ]
    },
    {
      "section": "D — Plastering & Finishes",
      "items": [
        { "sno": "D1", "description": "Internal plaster 12mm CM 1:6 + POP putty", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "D2", "description": "External plaster 15mm CM 1:5 + waterproof coat", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "D3", "description": "Ceiling POP false ceiling in living & master bedroom", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" }
      ]
    },
    {
      "section": "E — Waterproofing",
      "items": [
        { "sno": "E1", "description": "Terrace waterproofing — APP membrane + brick bat coba screed", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "E2", "description": "Bathroom waterproofing — 2-coat polyurethane (floor + 200mm walls)", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "E3", "description": "External wall silane-siloxane sealer (2 coats)", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" }
      ]
    },
    {
      "section": "F — Flooring",
      "items": [
        { "sno": "F1", "description": "Vitrified tile 800×800mm (living, dining, bedrooms)", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "F2", "description": "Anti-skid ceramic tile — bathrooms", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "F3", "description": "Kota stone — verandah, staircase, utility", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "F4", "description": "Granite countertop — kitchen (25mm polished)", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" }
      ]
    },
    {
      "section": "G — Doors & Windows",
      "items": [
        { "sno": "G1", "description": "Main entrance door — teak frame, flush panel", "unit": "nos", "qty": 1, "rate": "<₹/unit>", "amount": "<₹>" },
        { "sno": "G2", "description": "Internal bedroom/kitchen doors — sal frame, flush", "unit": "nos", "qty": <qty>, "rate": "<₹/unit>", "amount": "<₹>" },
        { "sno": "G3", "description": "Bathroom doors — WPC/UPVC frame, PVC shutter", "unit": "nos", "qty": <qty>, "rate": "<₹/unit>", "amount": "<₹>" },
        { "sno": "G4", "description": "Windows — powder-coated aluminium sliding with MS grille", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" }
      ]
    },
    {
      "section": "H — Painting",
      "items": [
        { "sno": "H1", "description": "Interior walls — putty 2 coats + primer + 2 coats emulsion", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "H2", "description": "Exterior walls — primer + 2 coats weather-shield acrylic", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "H3", "description": "Ceiling — 2 coats white emulsion", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "H4", "description": "Wood polish — doors, frames (melamine finish)", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" }
      ]
    },
    {
      "section": "I — Electrical",
      "items": [
        { "sno": "I1", "description": "Main distribution board (MCB+RCCB), wiring, conduit", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" },
        { "sno": "I2", "description": "Switches, sockets, MCBs (Legrand/Havells)", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" },
        { "sno": "I3", "description": "Light fittings — LED downlights + fans", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" },
        { "sno": "I4", "description": "External lighting + security lights", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" }
      ]
    },
    {
      "section": "J — Plumbing & Sanitation",
      "items": [
        { "sno": "J1", "description": "CPVC hot + cold water supply piping", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" },
        { "sno": "J2", "description": "PVC drainage and soil piping", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" },
        { "sno": "J3", "description": "Sanitary ware — WCs, washbasins, shower trays", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" },
        { "sno": "J4", "description": "Overhead HDPE water tank (1000–2000L)", "unit": "nos", "qty": 1, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "J5", "description": "Underground sump + motor pump set", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" },
        { "sno": "J6", "description": "Septic tank / STP as per local bylaws", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" }
      ]
    },
    {
      "section": "K — External Works",
      "items": [
        { "sno": "K1", "description": "Compound wall — 230mm brick, plastered both sides", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "K2", "description": "Main gate — MS fabricated (or sliding)", "unit": "nos", "qty": 1, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "K3", "description": "Paving/driveway — interlocking pavers or concrete", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "K4", "description": "Rainwater harvesting pit/tank (as per BBMP/local bylaws)", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" }
      ]
    }
  ],
  "costSummary": {
    "subTotals": [
      { "section": "A — Earthwork & Foundation", "amount": "<₹>" },
      { "section": "B — RCC Structure", "amount": "<₹>" },
      { "section": "C — Masonry", "amount": "<₹>" },
      { "section": "D — Plastering & Finishes", "amount": "<₹>" },
      { "section": "E — Waterproofing", "amount": "<₹>" },
      { "section": "F — Flooring", "amount": "<₹>" },
      { "section": "G — Doors & Windows", "amount": "<₹>" },
      { "section": "H — Painting", "amount": "<₹>" },
      { "section": "I — Electrical", "amount": "<₹>" },
      { "section": "J — Plumbing & Sanitation", "amount": "<₹>" },
      { "section": "K — External Works", "amount": "<₹>" }
    ],
    "totalDirectCost": "<₹ sum of all sections>",
    "contingency5pct": "<₹ 5% of direct cost>",
    "architectFees3pct": "<₹ 3% of direct cost>",
    "grandTotal": "<₹ final project cost>",
    "costPerSqFt": "<₹/sqft of built-up area>",
    "note": "<one sentence note about cost accuracy — market variation, soil conditions, finish grade>"
  },
  "optimizationTips": [
    "<cost saving tip 1 — where to use standard spec without compromising quality>",
    "<tip 2 — material substitution with same or better performance and lower cost>",
    "<tip 3 — construction sequence tip to reduce labour cost or time>",
    "<tip 4 — DIY vs contractor recommendation for specific items>"
  ]
}`;

  try {
    const rawText = await callGemini(prompt, 4096);
    let boq: Record<string, unknown>;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      boq = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch {
      boq = { error: "BOQ generation failed — please retry" };
    }

    res.json({ uploadId, boq });
  } catch (err) {
    console.error("BOQ error:", err);
    res.status(500).json({ error: "BOQ generation failed" });
  }
});

// ─── STRUCTURAL REPORT ─────────────────────────────────────────────────────
router.post("/:uploadId/structural", async (req, res) => {
  const { uploadId } = req.params;
  const record = uploadStore.get(uploadId);

  if (!record) {
    res.status(404).json({ error: "NOT_FOUND" });
    return;
  }

  const template = generateDynamicTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const area = record.plotWidth * record.plotLength;
  const soil = SOIL_DATA[record.soilType];

  const prompt = `You are ArchAI — India's expert AI Structural Engineer. Generate a detailed structural design guidance report for this residential project. Reference IS codes throughout. Return VALID JSON only.

PROJECT:
- Plot: ${record.plotWidth}×${record.plotLength} ft (${area} sqft) | Style: ${record.plotStyle}
- Region: ${record.geoRegion} | Climate: ${record.climate}
- Soil: ${soil?.label ?? "Standard"} | Foundation: ${soil?.foundation ?? "Isolated footing"} | Bearing: ${soil?.bearing ?? "Standard"}
- Soil warnings: ${soil?.warnings.join("; ") ?? "None"}

Return this JSON:
{
  "systemRecommendation": {
    "structuralSystem": "<RCC frame / load-bearing / hybrid — with reason>",
    "concreteGrade": "<M20/M25/M30 — with justification>",
    "steelGrade": "<Fe415/Fe500/Fe500D — with IS 1786 reference>",
    "coverRequirement": "<nominal cover in mm — IS 456 exposure class for this region>"
  },
  "foundationDesign": {
    "type": "<foundation type>",
    "depth": "<depth in ft/m>",
    "size": "<approximate footing size for this plot>",
    "concreteGrade": "<M20/M25>",
    "reinforcement": "<bar size and spacing>",
    "pccBlinding": "M10 PCC 75mm below footing — mandatory",
    "soilImprovement": "<if required — lime stabilization / sand replacement / etc.>",
    "specialPrecaution": "<specific to ${soil?.label ?? 'this soil'}>",
    "isCode": "IS 1904:1986 + ${record.soilType === 'black_cotton' ? 'IS 2911 (Under-reamed piles)' : 'IS 1080:1985'}"
  },
  "columnDesign": {
    "gridSpacing": "<recommended column spacing in metres>",
    "sizeGPlus0": "<column size for ground floor — e.g. 230×300 mm>",
    "sizeGPlus1": "<column size if going G+1 — e.g. 300×400 mm>",
    "sizeGPlus2": "<column size if going G+2>",
    "mainReinforcement": "<bar count and dia — e.g. 4-16mm + 2-12mm>",
    "ties": "<tie bar and spacing per IS 13920 — e.g. 8mm @ 150mm c/c>",
    "lapsplice": "<lap splice length — 50D recommended seismic>",
    "isCode": "IS 456:2000 Cl. 26.5.3 + IS 13920:2016"
  },
  "beamDesign": {
    "mainBeamSpan": "<typical beam span from column grid>",
    "mainBeamSize": "<depth × width in mm>",
    "secondaryBeamSize": "<depth × width in mm>",
    "topReinforcement": "<over support — bar dia and count>",
    "bottomReinforcement": "<midspan — bar dia and count>",
    "stirrups": "<dia and spacing — dense zone vs normal zone per IS 13920>",
    "bendingMoment": "<estimated BM for typical beam — kNm>",
    "shearForce": "<estimated SF at support — kN>",
    "isCode": "IS 456:2000 Cl. 22 + IS 13920:2016 Cl. 6"
  },
  "slabDesign": {
    "type": "<one-way / two-way based on aspect ratio>",
    "thickness": "<slab thickness in mm>",
    "mainBars": "<dia and spacing>",
    "distributionBars": "<dia and spacing>",
    "coverProvided": "<clear cover in mm>",
    "cantileverCheck": "<if balcony/chajja — thickness and reinforcement>",
    "isCode": "IS 456:2000 Cl. 24 (Deflection control)"
  },
  "seismicDesign": {
    "zone": "<seismic zone for ${record.geoRegion} per IS 1893:2016>",
    "zFactor": "<Z value>",
    "importanceFactor": "<I = 1.0 for residential>",
    "responseFactor": "<R = 5 for SMRF>",
    "designPhilosophy": "<strong column - weak beam principle>",
    "ductileDetailingRequired": "<Yes/No based on zone>",
    "shearWallRequired": "<Yes/No based on height and zone>",
    "isCode": "IS 1893:2016 + IS 13920:2016"
  },
  "windDesign": {
    "basicWindSpeed": "<Vb for this region in m/s per IS 875 Part 3>",
    "designWindPressure": "<pz in kN/m²>",
    "criticalElements": "<elements most affected — parapet, roof slab, cantilever>",
    "isCode": "IS 875 Part 3:2015"
  },
  "loadCalculations": {
    "deadLoadSlab": "<kN/m² — slab self weight + finishes + waterproofing>",
    "liveLoadFloor": "<kN/m² per IS 875 Part 2 for residential>",
    "liveLoadRoof": "<kN/m²>",
    "totalLoadOnTypicalColumn": "<kN estimate for this plot>",
    "safetyFactor": "Load factors: 1.5 DL + 1.5 LL (IS 456 Cl. 18)"
  },
  "constructionQualityChecks": [
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" }
  ],
  "warnings": [
    "<critical warning 1 — soil/foundation specific>",
    "<warning 2 — seismic zone specific>",
    "<warning 3 — material quality>",
    "<warning 4 — construction supervision>"
  ],
  "disclaimer": "This structural report is for advisory and preliminary design guidance only. All structural drawings must be prepared and certified by a licensed Structural Engineer (RCC Designer) registered with the State Architects/Engineers Council. Municipal building permits require professionally certified structural drawings."
}`;

  try {
    const rawText = await callGemini(prompt, 3000);
    let structural: Record<string, unknown>;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      structural = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch {
      structural = { error: "Structural report generation failed — please retry" };
    }

    res.json({ uploadId, structural });
  } catch (err) {
    console.error("Structural error:", err);
    res.status(500).json({ error: "Structural report failed" });
  }
});

// ─── FALLBACK ANALYSIS ─────────────────────────────────────────────────────
function buildFallbackAnalysis(
  record: { plotWidth: number; plotLength: number; plotStyle: string; geoRegion: string; climate: string; soilType: string },
  template: { rooms: { name: string }[] },
  soil: { label: string; foundation: string; depth: string; bearing: string; warnings: string[]; costImpact: string } | undefined,
  area: number,
  styleLabel: string,
): Record<string, unknown> {
  return {
    spaceScore: 78,
    vastuScore: 72,
    lightScore: 80,
    sustainabilityScore: 70,
    structuralScore: 82,
    plotSummary: `Your ${record.plotWidth}×${record.plotLength} ft plot in ${record.geoRegion} offers excellent potential for a ${styleLabel} home with ${template.rooms.length} rooms. ${soil ? `The ${soil.label} will require ${soil.foundation}, which adds ${soil.costImpact} to standard costs.` : ""} The ${record.climate} climate calls for careful orientation and passive design strategies.`,
    insights: [
      `${area} sqft plot provides ${Math.round(area * 0.65)} sqft net built-up area after setbacks — efficient planning is key.`,
      `${record.climate} climate: orient longest axis E-W, add chajjas on south windows, avoid west glazing.`,
      soil ? `${soil.label}: ${soil.warnings[0] ?? "Engage a geotechnical engineer before finalising foundations."}` : "Conduct soil test before finalising foundation design.",
      "Vastu-optimal entrance from North or East; kitchen in South-East (Agni corner); master bedroom in South-West.",
      "Passive cooling potential: add 4-ft verandah on south, central courtyard for stack ventilation.",
    ],
    structuralReport: {
      recommendedSystem: "RCC Frame with M20 concrete and Fe415 TMT steel",
      columnGrid: "3.5m × 4.0m grid with 230×300mm columns (G+1)",
      beamSizes: "Main beam 230×450mm; secondary 230×300mm",
      slabThickness: "125mm two-way slab for typical bays",
      foundationDetail: soil ? `${soil.foundation} at ${soil.depth} — mandatory for ${soil.label}` : "Isolated RCC footing at 4ft depth",
      seismicDesign: `IS 1893:2016 — ductile detailing per IS 13920 for ${record.geoRegion}`,
      steelGrade: "Fe415 (IS 1786) for all reinforcement",
      warnings: soil?.warnings.slice(0, 2) ?? ["Engage structural engineer before commencing foundation work"],
      engineerNote: "Structural drawings must be signed by a licensed Structural Engineer before municipal approval.",
    },
    mepReport: {
      electrical: {
        connectedLoad: `${Math.round(template.rooms.length * 1.2)} kW estimated total`,
        serviceEntrance: template.rooms.length > 6 ? "3-phase 63A supply" : "1-phase 40A supply",
        circuits: ["Lighting: 6A MCB per floor", "Power: 16A MCB per room group", "Kitchen: 20A dedicated", "AC: 25A RCBO per unit"],
        solarPotential: `${Math.round(record.plotWidth * record.plotLength * 0.01)} kWp — estimated ${Math.round(record.plotWidth * record.plotLength * 0.04)} units/day`,
        earthingType: "Pipe earthing per IS 3043, < 5Ω resistance",
      },
      plumbing: {
        waterDemand: `${template.rooms.length * 135 * 4} litres/day (IS 1172 estimate)`,
        storageTank: `${Math.round(template.rooms.length * 2 * 500)}L overhead HDPE tank`,
        groundSump: `${Math.round(area * 0.3)} litre underground sump`,
        drainagePipe: "100mm PVC soil pipe, 1:40 slope; 50mm branch drains",
        sanitationType: area > 2000 ? "STP recommended" : "Septic tank + soak pit per IS 2470",
      },
      hvac: {
        coolingLoad: `${Math.round(area * 0.65 / 140)} TR total AC requirement`,
        passiveStrategies: ["Orient longest axis E-W to minimize east/west solar gain", "Add 4ft chajja on south-facing windows", "Use 230mm brick external walls for thermal mass"],
        ventilationNote: "Cross-ventilation possible with N-S windows; mechanical exhaust in bathrooms and kitchen.",
      },
    },
    codeCompliance: {
      coverageAllowed: "60% ground coverage typical for this region",
      estimatedCoverage: `${Math.round((area * 0.6) / area * 100)}% — within limits`,
      farFsi: "FAR 1.5–2.0 typical for residential zone",
      setbacks: "Front: 2m min; Side: 1m min; Rear: 1.5m min (verify with local authority)",
      heightLimit: "G+1 (6m) without lift; G+3 (11m) requires fire NOC",
      parkingRequired: "1 ECS (2.5×5.5m) per residential unit",
      rainwaterHarvesting: area > 200 ? "Mandatory — provide recharge pit or tank" : "Recommended",
      reraNote: area > 500 ? "RERA registration required if selling/renting multiple units" : "Not applicable for single unit",
    },
    boqSummary: {
      plotAreaSqFt: area,
      builtUpAreaSqFt: Math.round(area * 0.65),
      estimatedCostRange: `₹${Math.round(area * 0.65 * 1500 / 100000)} lakh – ₹${Math.round(area * 0.65 * 2000 / 100000)} lakh`,
      majorItems: [
        { item: "Cement OPC 53", quantity: `${Math.round(area * 0.4)} bags`, rate: "₹400/bag", amount: `₹${Math.round(area * 0.4 * 400).toLocaleString("en-IN")}` },
        { item: "Steel TMT Fe415", quantity: `${(area * 0.0025).toFixed(1)} MT`, rate: "₹62,000/MT", amount: `₹${Math.round(area * 0.0025 * 62000).toLocaleString("en-IN")}` },
        { item: "Brick / AAC Block", quantity: `${Math.round(area * 9)} nos`, rate: "₹8/nos", amount: `₹${Math.round(area * 9 * 8).toLocaleString("en-IN")}` },
        { item: "Sand (M-Sand)", quantity: `${Math.round(area * 0.5)} cft`, rate: "₹38/cft", amount: `₹${Math.round(area * 0.5 * 38).toLocaleString("en-IN")}` },
        { item: "Aggregate 20mm", quantity: `${Math.round(area * 0.4)} cft`, rate: "₹30/cft", amount: `₹${Math.round(area * 0.4 * 30).toLocaleString("en-IN")}` },
        { item: "Electrical", quantity: "Lump sum", rate: "-", amount: `₹${Math.round(area * 65 * 0.65).toLocaleString("en-IN")}` },
        { item: "Plumbing & Sanitation", quantity: "Lump sum", rate: "-", amount: `₹${Math.round(area * 50 * 0.65).toLocaleString("en-IN")}` },
        { item: "Flooring (vitrified)", quantity: `${Math.round(area * 0.55)} sqft`, rate: "₹85/sqft", amount: `₹${Math.round(area * 0.55 * 85).toLocaleString("en-IN")}` },
        { item: "Doors & Windows", quantity: `${Math.round(template.rooms.length * 1.5)} units`, rate: "-", amount: `₹${Math.round(template.rooms.length * 1.5 * 15000).toLocaleString("en-IN")}` },
        { item: "Painting", quantity: `${Math.round(area * 0.65 * 2.5)} sqft`, rate: "₹25/sqft", amount: `₹${Math.round(area * 0.65 * 2.5 * 25).toLocaleString("en-IN")}` },
      ],
    },
    alternatives: [
      { name: "Open-Plan Living", description: `Merge living, dining, and kitchen into one grand 28–35 sqft zone. Perfect for the ${record.plotWidth}ft frontage — creates visual width and allows social family interaction.`, benefit: "30% more perceived space", vastuRating: "Good", costChange: "Similar" },
      { name: "Central Courtyard", description: "Add a 10×10 ft open-to-sky central courtyard for natural cross-ventilation and light. Traditional and highly effective for Indian climate.", benefit: "Natural cooling all year", vastuRating: "Excellent", costChange: "+8%" },
      { name: "Double-Storey Optimized", description: "Social spaces ground floor, all bedrooms first floor — maximizes privacy. Reduces footprint by 40% and allows larger garden.", benefit: "More green space", vastuRating: "Good", costChange: "+12%" },
    ],
    proTips: [
      `For ${record.plotWidth}ft frontage, keep the entrance on the shorter side and run rooms lengthwise for better proportions (ideal room width: ${Math.round(record.plotWidth * 0.4)}–${Math.round(record.plotWidth * 0.55)} ft).`,
      `Orient main living room and master bedroom windows to face East for morning sun — avoid west glazing in ${record.climate} climate.`,
      soil ? `Foundation: Tell your contractor — ${soil.foundation} at ${soil.depth}. Use ${soil.bearing} bearing capacity for footing design. ${soil.warnings[0] ?? ""}` : "Conduct plate load test before finalising footing size.",
      "Run all electrical conduits and plumbing rough-in BEFORE plastering — saves 40% rework cost. Mark DB location near entrance.",
      `AAC blocks for internal walls (₹55/block) save 20% vs red brick and reduce dead load by 30% — ideal for ${record.climate} climate.`,
      "Spend on: Foundation (no compromise), waterproofing (APP membrane), and electrical MCBs (Havells/Legrand). Save on: ceiling finish, internal paint brand, tap fittings.",
    ],
    vastuNotes: `For this ${record.plotWidth}×${record.plotLength} ft plot in ${record.geoRegion}: Main entrance preferred on North, East, or NE side. Kitchen strictly in SE (Agni corner) with stove on east wall and sink on north wall. Master bedroom in SW (maximum stability and sleep quality). Puja/prayer room in NE corner of ground floor. Staircase on South or SW side with clockwise ascent. Keep centre of home (Brahmasthan) open — avoid columns or toilets at the exact centre. Underground sump in NE; overhead tank in SW or West.`,
    materialRec: `For ${record.climate} climate: Structure — M20 RCC with Fe415 TMT. Walls — 230mm fly-ash brick (exterior) + 115mm AAC block (interior, ₹55/block). Roof — 125mm RCC flat slab + APP waterproofing membrane + brick bat coba screed. Flooring — 800×800mm vitrified tile (₹85–150/sqft). Windows — powder-coated aluminium sliding (₹450–550/sqft) with MS grille. External paint — Berger WeatherCoat or Asian WeatherProof (2 coats, ₹180/litre).`,
    foundationNote: soil
      ? `Contractor instruction: Construct ${soil.foundation} to a depth of ${soil.depth} in ${soil.label} — do not reduce this depth under any circumstances; use M20 concrete minimum with 50mm clear cover.`
      : "Engage a licensed structural engineer to certify foundation design before excavation commences.",
    sustainabilityTips: [
      `Orient building longest side E-W — reduces cooling load by 25–35% in ${record.climate} climate.`,
      `Rainwater harvesting: install 3,000L tank and two recharge pits (1m dia × 2m deep) — mandatory for ${area > 200 ? "this plot size" : "future compliance"}.`,
      `Solar PV: ${Math.round(area * 0.05)} kWp system (${Math.round(area * 0.3)} sqft roof area) — saves ₹2,500–3,500/month in electricity bills.`,
      "Use fly-ash bricks (uses industrial waste, 30% lower embodied energy) and M-Sand (no river mining) for sustainable construction.",
    ],
  };
}

export default router;
