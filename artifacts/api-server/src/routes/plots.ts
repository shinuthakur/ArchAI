import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import fs from "fs";
import OpenAI from "openai";
import { generateGeminiImage, GeminiImageError } from "../services/geminiImage.js";
import {
  generateDynamicTemplate,
  getElectricalRecommendations,
  getPlumbingRecommendations,
  getCostEstimate,
  isSupportedStyle,
  SOIL_DATA,
} from "../data/templates.js";

const router: IRouter = Router();

const openai = new OpenAI({ apiKey: process.env["OPENAI_API_KEY"] || "not-configured" });
const groq = new OpenAI({
  apiKey: process.env["GROQ_API_KEY"] || "not-configured",
  baseURL: "https://api.groq.com/openai/v1",
  timeout: 45_000,
  maxRetries: 1,
});

// BOQ and chat use the user's OpenAI key; plot scanning and analysis use GroqCloud.
// Unavailable calls fail explicitly instead of returning fabricated advice.
async function callReportAI(prompt: string, maxTokens = 4096): Promise<string> {
  if (!process.env["OPENAI_API_KEY"]) throw new Error("OPENAI_API_KEY is not configured");
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    max_completion_tokens: maxTokens,
    messages: [{ role: "user", content: prompt }],
  });
  const text = response.choices[0]?.message?.content;
  if (!text) throw new Error("AI returned no report text");
  return text;
}

async function callPlotAnalysisAI(prompt: string): Promise<string> {
  if (!process.env["GROQ_API_KEY"]) throw new Error("GROQ_API_KEY is not configured");
  const request = () => groq.chat.completions.create({
    model: "qwen/qwen3.8-27b",
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  });
  let response;
  try {
    response = await request();
  } catch (err) {
    const providerError = err as { status?: number; code?: string };
    if (providerError.status !== 429 || providerError.code !== "rate_limit_exceeded") throw err;
    await new Promise((resolve) => setTimeout(resolve, 3000));
    response = await request();
  }
  const text = response.choices[0]?.message?.content;
  if (!text) throw new Error("AI returned no plot analysis text");
  return text;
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
    imageMimeType?: string;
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
    analysis?: Record<string, unknown>;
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
    "BIS SP 73:2023 Chapter 9 (PDF pages 245–252) is a model reference for building and plumbing services. It refers electrical design to NBC 2016 Part 8 Section 2 and water supply to Part 9 Section 1; it does not prove adoption or approval by this plot's local authority.",
  ];

  let stateRegulations = commonRegulations;
  let stateRecommendations = [
    "Use a shaded entrance, protected windows, a simple RCC/masonry grid, and locally available finishes that a small-town contractor can execute.",
  ];
  let regionalTerms = ["sit-out", "verandah", "chajja", "jaali", "courtyard"];
  // User-entered names do not verify a jurisdiction or its current by-laws.
  const authorityConfidence: RegulatoryProfile["authorityConfidence"] = state
    ? "state-level" : "local-input-needed";

  if (normalizedState.includes("kerala")) {
    stateRegulations = [
      ...commonRegulations,
      ...(localAuthority.toLowerCase().includes("panchayat")
        ? ["Kerala Panchayat Building Rules (KPBR), verify current amended version with the Grama Panchayat"]
        : localAuthority.toLowerCase().match(/municipal|corporation/)
          ? ["Kerala Municipality Building Rules (KMBR), verify current amended version with the Municipality/Corporation"]
          : ["Confirm whether KMBR (municipal) or KPBR (panchayat) applies with the local authority"]),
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

// ─── IMAGE VISION SCAN (GroqCloud Vision) ─────────────────────────────────────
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
  const cleanBase64 = imageBase64.replace(/^data:image\/(?:jpeg|png|webp);base64,/i, "");
  if (cleanBase64.length > 15_000_000) {
    res.status(413).json({ error: "Image is too large after compression. Please upload a smaller image." });
    return;
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleanBase64) || cleanBase64.length % 4 !== 0) {
    res.status(400).json({ error: "The image could not be decoded. Try exporting it as a JPEG or PNG." });
    return;
  }
  if (!process.env["GROQ_API_KEY"]) {
    res.status(503).json({ code: "VISION_UNAVAILABLE", error: "Plot scanning is unavailable because its vision provider is not configured." });
    return;
  }

  const prompt = `You are ArchAI's plot-image analysis assistant. Analyze the complete image before answering. This may be a satellite image, site photograph, sanctioned-plan scan, hand sketch, or a low-quality drawing. Describe only what can actually be seen; this is not a boundary survey or engineering approval.

ACCURACY PROTOCOL:
1. First classify the source image and its usable evidence: image type, visible boundary, legible labels, scale bar, dimension arrows, compass/north arrow, road edges, landmarks, and image quality.
2. Trace the actual plot boundary corner by corner. Distinguish the user's plot from neighboring plots, roads, shadows, vegetation, compound walls, and buildings. Do not treat a roof outline or shadow as a plot boundary.
3. Read written dimensions, survey numbers, scale bars, and orientation marks carefully. If dimensions are not explicitly visible or tied to a reliable scale/reference, return null rather than guessing from pixels. Never manufacture feet from image proportions.
4. Establish north only from a visible north arrow/compass or an explicitly labelled map. If north is unavailable, report roads and neighbours relative to the IMAGE (top/right/bottom/left), not North/South/East/West. Do not assume the top of the image is north.
5. Identify road access from visible road surface, labels, curb/edge, or a clear access lane. Count road-facing sides only when supported by evidence; use null if unclear. A map label can indicate a road even if its surface is not visible, but name the evidence.
6. For each conclusion, use calibrated uncertainty. Use high confidence only when boundary/orientation/dimensions are clearly supported, medium when some evidence exists, and low when the image is ambiguous.
7. Separate observed facts from professional recommendations. Vastu observations are advisory and must never override measured geometry, local by-laws, geotechnical testing, or a licensed professional's design.
8. Look for Indian site clues: survey stones, boundary pillars, compound walls, utility poles, drainage, benchmark levels, road widths, plot numbers, handwritten dimensions, north arrows, and common feet/metre notation.

Return ONLY valid JSON matching this structure. Use null for unknown numbers, empty arrays for no reliable items, and "not visible" when a text field cannot be established from the image. Do not include markdown or comments:
{
  "plotShape": "<plain-language shape such as rectangular, L-shaped, pentagonal, irregular, curved, or unknown; do not force a known category>",
  "estimatedWidth": <number in feet or null>,
  "estimatedLength": <number in feet or null>,
  "estimatedAreaSqFt": <number or null>,
  "confidence": "<high/medium/low>",
  "dimensionConfidence": "<high/medium/low/none>",
  "dimensionBasis": "<explicit-label/scale-bar/survey-reference/known-object/proportional-estimate/cannot-determine>",
  "dimensionEvidence": "<quote or describe the exact visible dimension, scale, or reference used; do not invent>",
  "roadFacing": "<cardinal road direction(s) only when north is established, otherwise unknown>",
  "roadSidesImageRelative": ["<top/right/bottom/left for every visible or labelled road edge; empty if uncertain>"],
  "roadEvidence": "<specific visual evidence for each road edge, or not visible>",
  "northSource": "<visible-north-arrow/compass/map-label/not-visible>",
  "numberOfRoadSides": <integer 0 to 4 or null if unclear>,
  "boundaryConfidence": "<high/medium/low>",
  "boundaryDescription": "<how the plot boundary was identified and any ambiguous edges>",
  "surroundings": {
    "north": "<road/compound wall/open plot/building/vegetation/water/other/unknown>",
    "south": "<road/compound wall/open plot/building/vegetation/water/other/unknown>",
    "east": "<road/compound wall/open plot/building/vegetation/water/other/unknown>",
    "west": "<road/compound wall/open plot/building/vegetation/water/other/unknown>"
  },
  "surroundingsImageRelative": {
    "top": "<visible feature or unknown>",
    "right": "<visible feature or unknown>",
    "bottom": "<visible feature or unknown>",
    "left": "<visible feature or unknown>"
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
    const vision = await groq.chat.completions.create({
      model: "qwen/qwen3.8-27b",
      max_completion_tokens: 4096,
      response_format: { type: "json_object" },
      messages: [{
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: `data:${mimeType};base64,${cleanBase64}` } },
        ],
      }],
    });
    const rawText = vision.choices[0]?.message?.content;
    if (!rawText) throw new Error("AI returned no image scan text");

    let scan: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawText) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Vision response was not a JSON object");
      }
      scan = parsed as Record<string, unknown>;
    } catch {
      res.status(502).json({ code: "VISION_INVALID_RESPONSE", error: "The vision provider returned an unreadable scan. Please retry with a clearer image." });
      return;
    }

    // Never pass an invalid dimension into the design form. The model must
    // provide both dimensions and a reliable basis before they are trusted.
    const width = typeof scan.estimatedWidth === "number" ? scan.estimatedWidth : null;
    const length = typeof scan.estimatedLength === "number" ? scan.estimatedLength : null;
    const dimensionConfidence = scan.dimensionConfidence;
    const dimensionBasis = scan.dimensionBasis;
    const trustedBasis = ["explicit-label", "scale-bar", "survey-reference", "known-object"];
    if (
      width == null || length == null ||
      !Number.isFinite(width) || !Number.isFinite(length) ||
      width <= 0 || length <= 0 ||
      width > 1000 || length > 1000 ||
      dimensionConfidence !== "high" ||
      !trustedBasis.includes(String(dimensionBasis))
    ) {
      scan.estimatedWidth = null;
      scan.estimatedLength = null;
      scan.estimatedAreaSqFt = null;
    }
    const northEstablished = ["visible-north-arrow", "compass", "map-label"].includes(String(scan.northSource));
    if (!northEstablished) {
      scan.northSource = "not-visible";
      scan.roadFacing = "unknown";
      scan.surroundings = { north: "unknown", south: "unknown", east: "unknown", west: "unknown" };
      scan.vastuObservation = "Cardinal orientation cannot be determined from this image.";
      scan.recommendedEntrance = "Confirm road access and orientation on site.";
    }
    if (!Number.isInteger(scan.numberOfRoadSides) || (scan.numberOfRoadSides as number) < 0 || (scan.numberOfRoadSides as number) > 4) {
      scan.numberOfRoadSides = null;
    }
    scan.roadSidesImageRelative = Array.isArray(scan.roadSidesImageRelative)
      ? scan.roadSidesImageRelative.filter((side): side is string =>
          typeof side === "string" && ["top", "right", "bottom", "left"].includes(side.toLowerCase())).map(side => side.toLowerCase())
      : [];

    res.json({ success: true, scan });
  } catch (err) {
    const apiError = err instanceof OpenAI.APIError ? err : null;
    req.log.error({ status: apiError?.status, code: apiError?.code }, "Plot vision provider failed");
    const exhausted = apiError?.code === "credit_balance_exhausted" || apiError?.code === "insufficient_quota" ||
      (apiError?.status === 429 && /no credits|quota|billing/i.test(apiError.message));
    if (exhausted) {
      res.status(503).json({ code: "VISION_CREDITS_EXHAUSTED", error: "Plot scanning is unavailable because the GroqCloud account has no credits. You can enter plot dimensions manually until access is restored." });
    } else if (apiError?.status === 429) {
      res.status(503).json({ code: "VISION_RATE_LIMITED", error: "Plot scanning is busy. Please try again shortly." });
    } else if (apiError?.status === 401 || apiError?.status === 403) {
      res.status(503).json({ code: "VISION_UNAVAILABLE", error: "Plot scanning is unavailable because the vision provider could not be authorized." });
    } else {
      res.status(502).json({ code: "VISION_FAILED", error: "The vision provider could not scan this image. Try another image or enter the dimensions manually." });
    }
  }
});

router.post("/upload", upload.single("image"), (req, res) => {
  const projectName = String(req.body.projectName || "My Home Project").trim();
  const location = String(req.body.location || "").trim();
  const district = String(req.body.district || "").trim();
  const localAuthority = String(req.body.localAuthority || "").trim();
  const plotWidth = Number(req.body.plotWidth);
  const plotLength = Number(req.body.plotLength);
  const plotStyle = String(req.body.plotStyle || "modern");
  if (![plotWidth, plotLength].every((size) => Number.isFinite(size) && size > 0 && size <= 1000)) {
    if (req.file) fs.unlink(req.file.path, () => {});
    res.status(400).json({ error: "INVALID_PLOT", message: "Enter finite positive plot dimensions up to 1,000 ft." });
    return;
  }
  if (!isSupportedStyle(plotStyle)) {
    if (req.file) fs.unlink(req.file.path, () => {});
    res.status(400).json({ error: "INVALID_STYLE", message: "Choose a supported architectural style." });
    return;
  }
  const tier = req.body.tier || "free";
  const soilType = req.body.soilType || "loamy";
  const geoRegion = req.body.geoRegion || "Region not specified";
  const geoState = req.body.geoState || "";
  const climate = req.body.climate || "Not specified";
  const latitude = req.body.latitude ? parseFloat(req.body.latitude) : undefined;
  const longitude = req.body.longitude ? parseFloat(req.body.longitude) : undefined;

  const uploadId = randomUUID();

  uploadStore.set(uploadId, {
    uploadId,
    filename: req.file?.filename || "no-image",
    imageMimeType: req.file?.mimetype,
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
    message: req.file ? "Plot image received; concept created" : "Plot concept created from the supplied dimensions",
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
  if (sourceImagePath && !hasSourceImage) {
    res.status(410).json({ error: "PLOT_IMAGE_UNAVAILABLE", message: "The uploaded plot image is no longer available. Upload it again before generating elevations." });
    return;
  }
  const styleCues: Record<string, string> = {
    kerala_traditional: "Kerala Nalukettu: Poomukham, Charupadi, deep Mangalore-tile roof, laterite plinth and monsoon drainage; keep the frontage modest.",
    tamil_traditional: "Tamil residential tradition: shaded Thinnai, Kolam threshold, Mutram-inspired light and jaali; avoid temple or palace ornament.",
    chettinad_mansion: "Chettinad residential character: pillared Thinnai, restrained Athangudi tile accents, lime-look plaster and timber details scaled to the actual plot.",
    south_dravidian: "Chettinad/Tamil residential character: Thinnai and Mutram, terracotta roof and local stone; do not depict temple architecture.",
    south_indian_courtyard: "Court-centred family home: a small drained open courtyard, protected verandah and cross-ventilated rooms; keep court dimensions plausible.",
    karnataka_traditional: "Karnataka home: Jagali sit-out, local granite or laterite, monsoon-friendly Mangalore-tile eaves and practical rainwater edge.",
    andhra_telangana_traditional: "Andhra/Telangana home: Arugu, shaded verandah, deep chajjas, jaali and granite/terracotta accents suitable for summer heat.",
    contemporary_south_indian: "Contemporary South Indian home: simple RCC frame, shaded car porch, deep window chajjas, local stone/terracotta details and heat-protected roof.",
  };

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
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: "GEMINI_NOT_CONFIGURED", message: "Gemini image generation is not configured yet. Add the Gemini API key and try again." });
      return;
    }
    const commonBrief = `This is a plot-specific, self-build front elevation for a real Indian family residence.
Project: ${record.projectName}.
Chosen residential style: ${template.name}. ${styleCues[record.plotStyle] ?? "Follow the selected architectural style and local climate."}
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

    const jobs = directions.slice(0, count).map((direction, index) => async () => {
      const prompt = `${commonBrief}

Facade direction: ${direction.title}.
Design intent: ${direction.intent}

Generate a polished architectural front-elevation concept image. Make the result materially specific, calm, and buildable. Keep the facade composition different from the other directions through its massing, shading, material balance, and opening rhythm, while retaining the same plot constraints.`;

      const { buffer: imageBuffer, mimeType } = await generateGeminiImage(
        prompt,
        hasSourceImage && sourceImagePath
          ? { path: sourceImagePath, mimeType: record.imageMimeType || "image/jpeg" }
          : undefined,
      );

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
        imageDataUrl: `data:${mimeType};base64,${imageBuffer.toString("base64")}`,
      };
    });

    // Probe the first concept before starting the other four so an account
    // with no image quota does not issue several paid-provider calls at once.
    const first = await Promise.allSettled([jobs[0]()]);
    const rest = first[0].status === "fulfilled"
      ? await Promise.allSettled(jobs.slice(1).map((job) => job()))
      : [];
    const results = [...first, ...rest];
    const elevations = results
      .filter((result): result is PromiseFulfilledResult<Awaited<ReturnType<(typeof jobs)[number]>>> => result.status === "fulfilled")
      .map((result) => result.value);

    if (elevations.length === 0) {
      const firstRejected = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
      req.log.warn({ status: firstRejected?.reason instanceof GeminiImageError ? firstRejected.reason.status : undefined }, "Front elevation generation failed");
      if (firstRejected?.reason instanceof GeminiImageError) {
        res.status(firstRejected.reason.status === 429 ? 429 : firstRejected.reason.status).json({
          error: "GEMINI_IMAGE_UNAVAILABLE",
          message: firstRejected.reason.message,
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
    req.log.error({ err }, "Front elevation generator error");
    res.status(500).json({ error: "FRONT_ELEVATION_GENERATION_FAILED", message: "Front elevation generation is unavailable right now." });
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
  const structuralRecs = [
    `Plot ${record.plotWidth}×${record.plotLength} ft (${(record.plotWidth * record.plotLength).toFixed(0)} sq ft) — ${template.plotSize} category`,
    `Selected soil description: ${soil?.label ?? "not verified"}. Foundation type, depth and bearing capacity require a site-specific soil investigation and structural calculation.`,
    `Region: ${record.geoRegion}${record.geoState ? ` (${record.geoState})` : ""} | Climate: ${record.climate}`,
    "Seismic zone: confirm from the official site-specific IS 1893 map; a broad region is not sufficient to assign a design zone.",
    "Structural system, member sizes, reinforcement, slab and roof build-up require storey count, spans, loads, soil report, climate and a checked structural design.",
    "Materials and waterproofing must be specified for the site's exposure and measured design, not assumed from plot size.",
    "MEP routes in the model are illustrative room-to-service connections, not approved conduit or pipe runs; electrical loads, pipe sizes, tank capacity and sewer outfall require site-specific design.",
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
  if (record.analysis) {
    res.json({
      uploadId,
      analysis: record.analysis,
      template: {
        name: template.name, style: template.style, plotWidth: record.plotWidth,
        plotLength: record.plotLength, rooms: template.rooms.length,
      },
    });
    return;
  }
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
    : `GEOTECHNICAL DATA: Soil properties have not been investigated; do not assume standard soil conditions.`;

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

The selected soil type is not a field test, and an architectural style does not establish orientation, site access, service capacity, occupancy or permitted floor area. SP 73:2023 Chapter 9 refers electrical installation to NBC 2016 Part 8 Section 2 and water supply to Part 9 Section 1. Table 47 suggests planning occupancies by bedrooms, but Table 48 varies water demand with the community and supply system; do not supply a single daily demand without those inputs. Do not infer equipment capacities, electrical ratings, pipe sizes, foundation dimensions, current market prices or building approval from this plot.

Return ONLY this exact JSON structure (all fields required; mark unsupported conclusions "not determined"):
{
  "spaceScore": <integer 55-98, realistic for this plot size>,
  "vastuScore": <integer 50-99, based on style and room placements>,
  "lightScore": <integer 55-99, based on orientation and climate>,
  "sustainabilityScore": <integer 40-95, based on climate-responsive design potential>,
    "structuralScore": <integer 0-100, only if supported by verified soil and structural design; otherwise 0>,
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
    "columnGrid": "<requires calculated loads and site-specific plan; do not specify sizes from plot area>",
    "beamSizes": "<requires structural calculations; no unsupported dimensions>",
    "slabThickness": "<requires spans and structural calculations; no unsupported dimensions>",
    "foundationDetail": "<requires soil investigation and calculated loads; selected soil label is not a bearing test>",
    "seismicDesign": "<verify zone from official site-specific IS 1893 map; do not infer it from region>",
    "steelGrade": "<to be specified in checked structural design>",
    "warnings": ["<structural warning 1 specific to this soil/region>", "<warning 2>"],
    "engineerNote": "Structural drawings must be signed and sealed by a licensed Structural Engineer (RCC Designer) before submitting to local authority for building permit."
  },
  "mepReport": {
    "electrical": {
      "connectedLoad": "Not determined without appliance and lighting schedule",
      "serviceEntrance": "Confirm meter, phase and sanctioned supply with the utility",
      "circuits": ["<name rooms needing lighting and power; no loads or circuit ratings>"],
      "solarPotential": "Assess only after usable roof area and shading are verified",
      "earthingType": "To be specified and tested by a qualified electrical designer"
    },
    "plumbing": {
      "waterDemand": "Not determined until occupancy and local supply arrangement are known",
      "storageTank": "Capacity and roof support require demand calculation and structural check",
      "groundSump": "Location and volume require confirmed supply and site levels",
      "drainagePipe": "Diameter and gradient require plumbing design and measured outfall levels",
      "sanitationType": "Confirm sewer connection or approved on-site treatment with the authority"
    },
    "hvac": {
      "coolingLoad": "Not determined without room-by-room heat load and envelope details",
      "passiveStrategies": ["<strategy 1 for ${record.climate} climate>", "<strategy 2>", "<strategy 3>"],
      "ventilationNote": "<natural ventilation potential and mechanical backup if needed>"
    }
  },
  "codeCompliance": {
    "coverageAllowed": "<confirm with current local authority schedule; never invent a number>",
    "estimatedCoverage": "<cannot be determined without an approved building footprint and setbacks>",
    "farFsi": "<confirm with current local authority schedule>",
    "setbacks": "<confirm road width, plot approval and current local authority schedule>",
    "heightLimit": "<confirm with the local authority>",
    "parkingRequired": "<confirm with the local authority>",
    "rainwaterHarvesting": "<confirm local requirement and site drainage>",
    "reraNote": "<confirm applicability for proposed sale/development; do not infer from area alone>"
  },
  "boqSummary": {
    "plotAreaSqFt": ${area},
    "builtUpAreaSqFt": <sum of the concept room footprints, not a sanctioned built-up area>,
    "estimatedCostRange": "Local unit-rate quotations and an approved measured plan needed",
    "majorItems": [
      { "item": "Cement", "quantity": "Pending measured design", "rate": "Local quotation required", "amount": "Not determined" },
      { "item": "Steel TMT", "quantity": "Pending structural design", "rate": "Local quotation required", "amount": "Not determined" },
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
    "<tip 3: foundation requires a site-specific soil investigation and checked structural design>",
    "<tip 4: MEP planning tip — hide conduits/pipes, DB location, main valve location>",
    "<tip 5: material selection tip for ${record.climate} climate — with INR cost comparison>",
    "<tip 6: cost optimization — where to spend more and where to save, specific to this project>"
  ],
  "vastuNotes": "<comprehensive Vastu analysis — which directions align, which rooms to adjust, main entrance direction, kitchen placement, master bedroom placement — all for this specific ${record.plotWidth}×${record.plotLength} ft layout>",
  "materialRec": "<complete material specification: structural system, masonry type, flooring, roofing, doors/windows — with grade and INR cost per unit for ${record.climate} climate in ${record.geoRegion}>",
  "foundationNote": "<state that foundation type, depth, concrete grade and reinforcement cannot be selected without soil test, loads and structural design>",
  "sustainabilityTips": [
    "<sustainability tip 1: passive cooling/heating strategy for ${record.climate}>",
    "<tip 2: water conservation — rainwater harvesting sizing for this roof area>",
    "<tip 3: solar PV potential and cost-benefit for ${record.geoRegion}>",
    "<tip 4: green material recommendation with environmental benefit>"
  ]
}`;

  try {
    const rawText = await callPlotAnalysisAI(prompt);
    let analysis: Record<string, unknown>;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      analysis = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
      if (!analysis || typeof analysis !== "object" || Array.isArray(analysis) ||
        typeof analysis.plotSummary !== "string" ||
        !Array.isArray(analysis.insights) || !Array.isArray(analysis.alternatives) ||
        !Array.isArray(analysis.proTips) || typeof analysis.materialRec !== "string" ||
        typeof analysis.vastuNotes !== "string" ||
        !["spaceScore", "vastuScore", "lightScore"].every((key) =>
          typeof analysis[key] === "number" && Number.isFinite(analysis[key]) && (analysis[key] as number) >= 0 && (analysis[key] as number) <= 100
        )) throw new Error("Incomplete or invalid analysis response");
    } catch {
      res.status(502).json({ error: "INVALID_ANALYSIS", message: "The AI returned an incomplete report. Please retry later; no unverified fallback was generated." });
      return;
    }

    // No retrieved, versioned local by-law is available here; do not expose
    // generated regulatory numbers as if they were verified for this plot.
    analysis.codeCompliance = {
      coverageAllowed: "Confirm with the current local authority schedule",
      estimatedCoverage: "Requires a measured, approved footprint",
      farFsi: "Confirm with the current local authority schedule",
      setbacks: "Confirm road width and the current local authority schedule",
      heightLimit: "Confirm for this plot and proposed building",
      parkingRequired: "Confirm with the local authority",
      rainwaterHarvesting: "Confirm local requirements and drainage",
      reraNote: "Confirm applicability for the proposed project",
    };
    // The model cannot establish utility capacity, a surveyed sewer connection,
    // or a structural design. Use the same room-derived concept as the design
    // endpoint rather than exposing invented ratings, pipe sizes or tank volumes.
    const bedroomCount = template.rooms.filter((room) => /bedroom/i.test(room.name)).length;
    const planningOccupants = bedroomCount > 0
      ? bedroomCount === 1 ? 4 : bedroomCount === 2 ? 5 : bedroomCount === 3 ? 6 : 7
      : null;
    analysis.mepReport = {
      electrical: {
        connectedLoad: "Not determined; supply and appliance schedule required",
        serviceEntrance: "Confirm meter location and sanctioned supply with the utility",
        circuits: getElectricalRecommendations(template, record.tier)
          .filter((item) => item.type === "circuit").map((item) => item.description),
        solarPotential: "Roof area, shade, structure and utility connection need verification",
        earthingType: "To be designed and tested by a qualified electrical professional",
      },
      plumbing: {
        waterDemand: planningOccupants == null
          ? "Occupancy not established; daily demand cannot be calculated"
          : `SP 73:2023 Table 47 planning allowance: ${planningOccupants} occupants for ${bedroomCount} bedroom(s). Daily demand depends on actual occupants and the supply category in Table 48.`,
        storageTank: "Capacity and support to be designed from verified demand and structure",
        groundSump: "Size and location require water-connection and site-level details",
        drainagePipe: "Size and gradient require a measured drainage and outfall plan",
        sanitationType: "Confirm municipal sewer or approved on-site solution",
      },
      hvac: {
        coolingLoad: "Not determined; room heat-load assessment required",
        passiveStrategies: regulatoryProfile.designRecommendations,
        ventilationNote: "Confirm opening areas and actual site orientation before sizing ventilation",
      },
    };
    analysis.structuralScore = undefined;
    analysis.foundationNote = "Foundation type, depth, concrete and reinforcement require geotechnical testing and a checked structural design.";
    analysis.structuralReport = {
      recommendedSystem: "Selection requires loads, spans and site-specific soil data",
      columnGrid: "Not determined without a checked structural plan",
      beamSizes: "Not determined without structural calculations",
      slabThickness: "Not determined without structural calculations",
      foundationDetail: "Not determined without geotechnical investigation and load design",
      seismicDesign: "Confirm the site-specific seismic zone and engineering requirements",
      steelGrade: "To be specified by the structural engineer",
      warnings: ["The user-selected soil label is not a geotechnical report."],
      engineerNote: "Obtain signed, checked structural drawings before construction or permit submission.",
    };
    delete analysis.boqSummary;
    record.analysis = analysis;
    res.json({ uploadId, analysis, template: { name: template.name, style: template.style, plotWidth: record.plotWidth, plotLength: record.plotLength, rooms: template.rooms.length } });
  } catch (err) {
    const providerError = err as { status?: number; code?: string };
    req.log.warn({ provider: "groq", status: providerError.status, code: providerError.code }, "Analyze provider unavailable");
    if (providerError.status === 429 &&
      ["credit_balance_exhausted", "insufficient_quota"].includes(providerError.code ?? "")) {
      res.status(503).json({
        error: "AI_CREDITS_EXHAUSTED",
        message: "GroqCloud has no remaining credits for plot analysis. Restore provider credits, then retry.",
      });
      return;
    }
    if (providerError.status === 429) {
      res.status(503).json({
        error: "AI_RATE_LIMITED",
        message: "GroqCloud is temporarily rate-limiting analysis requests. Please try again shortly.",
      });
      return;
    }
    res.status(503).json({ error: "ANALYSIS_UNAVAILABLE", message: "AI analysis is unavailable right now. Please retry later; no unverified report was generated." });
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

  const prompt = `You are ArchAI — a quantity surveyor preparing a preliminary, non-contractual cost estimate. Generate a detailed Bill of Quantities (BOQ) for this residential project.

SAFETY AND ACCURACY:
- This is a cost estimate, not a structural design, site survey, sanctioned plan, or code-compliance determination.
- The entered soil type is unverified. Do not infer soil bearing capacity, foundation type/depth/dimensions, reinforcement, concrete grade, or any structural member sizes. List foundation/structural quantities and costs as provisional allowances pending a geotechnical investigation and calculations by a licensed structural engineer.
- Do not infer permitted built-up area, number of floors, setbacks, coverage, FAR/FSI, parking, sanitation, or rainwater-harvesting requirements from the region or municipality name. State that current requirements must be confirmed with the competent local authority.
- Use clearly labeled indicative local rates and explicit assumptions; do not represent estimates as current quotations or guaranteed quantities.

PROJECT:
- Plot: ${record.plotWidth}×${record.plotLength} ft (${area} sqft) | Style: ${record.plotStyle.replace(/_/g, " ")}
- Region: ${record.geoRegion}${record.geoState ? ` (${record.geoState})` : ""} | Climate: ${record.climate}
- User-entered soil description (unverified): ${soil?.label ?? "not provided"}
- Rooms: ${template.rooms.length} (${template.rooms.map(r => r.name).join(", ")})
- Illustrative area only: ${Math.round(area * 0.7)} sqft (70% planning assumption; not a permitted coverage or measured design)

Return ONLY valid JSON — an indicative BOQ with locally variable rates:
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
        { "sno": "A4", "description": "Provisional foundation work allowance — type, dimensions, depth and quantities pending soil investigation and structural design", "unit": "LS", "qty": <qty>, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "A5", "description": "Foundation blinding concrete allowance — specification and quantity by approved structural design", "unit": "LS", "qty": <qty>, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "A6", "description": "Backfilling with murrum/sand (compacted layers)", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" }
      ]
    },
    {
      "section": "B — RCC Structure",
      "items": [
        { "sno": "B1", "description": "RCC columns and reinforcement — provisional quantity/cost allowance pending structural design", "unit": "LS", "qty": <qty>, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "B2", "description": "RCC beams and reinforcement — provisional quantity/cost allowance pending structural design", "unit": "LS", "qty": <qty>, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "B3", "description": "RCC floor/roof slabs and reinforcement — provisional quantity/cost allowance pending structural design", "unit": "LS", "qty": <qty>, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "B4", "description": "Lintel beams over openings", "unit": "cum", "qty": <qty>, "rate": "<₹/cum>", "amount": "<₹>" },
        { "sno": "B5", "description": "Staircase structure and railing — provisional allowance pending approved structural design", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" }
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
        { "sno": "J6", "description": "Sanitation system allowance — type and capacity subject to site conditions and current authority approval", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" }
      ]
    },
    {
      "section": "K — External Works",
      "items": [
        { "sno": "K1", "description": "Compound wall — 230mm brick, plastered both sides", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "K2", "description": "Main gate — MS fabricated (or sliding)", "unit": "nos", "qty": 1, "rate": "<₹>", "amount": "<₹>" },
        { "sno": "K3", "description": "Paving/driveway — interlocking pavers or concrete", "unit": "sqft", "qty": <qty>, "rate": "<₹/sqft>", "amount": "<₹>" },
        { "sno": "K4", "description": "Rainwater management allowance — requirements and design to be confirmed with the competent local authority", "unit": "LS", "qty": 1, "rate": "-", "amount": "<₹>" }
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
      "note": "<state that rates and quantities are indicative and structural/foundation allowances require site investigation and professional design>"
  },
  "optimizationTips": [
    "<cost saving tip 1 — where to use standard spec without compromising quality>",
    "<tip 2 — material substitution with same or better performance and lower cost>",
    "<tip 3 — construction sequence tip to reduce labour cost or time>",
    "<tip 4 — DIY vs contractor recommendation for specific items>"
  ]
}`;

  try {
    const rawText = await callReportAI(prompt, 4096);
    let boq: Record<string, unknown>;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("BOQ response was not a JSON object");
      }
      boq = parsed as Record<string, unknown>;
      const summary = boq.projectSummary;
      const sections = boq.sections;
      const costs = boq.costSummary;
      const summaryFields = [
        "plotArea", "builtUpArea", "numberOfFloors", "constructionGrade",
        "regionCostFactor", "estimatedDuration",
      ];
      const costFields = [
        "subTotals", "totalDirectCost", "contingency5pct", "architectFees3pct",
        "grandTotal", "costPerSqFt", "note",
      ];
      if (
        !summary || typeof summary !== "object" || Array.isArray(summary) ||
        summaryFields.some((key) => !Object.hasOwn(summary, key)) ||
        !Array.isArray(sections) || sections.length === 0 ||
        !costs || typeof costs !== "object" || Array.isArray(costs) ||
        costFields.some((key) => !Object.hasOwn(costs, key)) ||
        !Array.isArray((costs as Record<string, unknown>).subTotals) ||
        !Array.isArray(boq.optimizationTips) ||
        !(boq.optimizationTips as unknown[]).every((tip) => typeof tip === "string") ||
        sections.some((section) =>
          !section || typeof section !== "object" || Array.isArray(section) ||
          typeof (section as Record<string, unknown>).section !== "string" ||
          !Array.isArray((section as Record<string, unknown>).items) ||
          ((section as Record<string, unknown>).items as unknown[]).some((item) =>
            !item || typeof item !== "object" || Array.isArray(item) ||
            ["sno", "description", "unit", "qty", "rate", "amount"].some((key) => {
              const value = (item as Record<string, unknown>)[key];
              return !Object.hasOwn(item, key) ||
                (["sno", "description", "unit", "rate", "amount"].includes(key) &&
                  typeof value !== "string") ||
                (key === "qty" && typeof value !== "string" &&
                  (typeof value !== "number" || !Number.isFinite(value)));
            }),
          ),
        )
      ) {
        throw new Error("BOQ response was missing required sections or fields");
      }
      for (const item of (sections as Array<{ items: Array<Record<string, unknown>> }>).flatMap((section) => section.items)) {
        const safeDescriptions: Record<string, string> = {
          A2: "Provisional excavation allowance — final quantity pending verified site conditions and approved foundation design",
          A4: "Provisional foundation work allowance — type, dimensions, depth and quantities pending soil investigation and structural design",
          A5: "Foundation blinding concrete allowance — specification and quantity by approved structural design",
          B1: "RCC columns and reinforcement — provisional quantity/cost allowance pending structural design",
          B2: "RCC beams and reinforcement — provisional quantity/cost allowance pending structural design",
          B3: "RCC floor/roof slabs and reinforcement — provisional quantity/cost allowance pending structural design",
          B5: "Staircase structure and railing — provisional allowance pending approved structural design",
          J6: "Sanitation system allowance — type and capacity subject to site conditions and current authority approval",
          K4: "Rainwater management allowance — requirements and design to be confirmed with the competent local authority",
        };
        if (typeof item.sno === "string" && safeDescriptions[item.sno]) {
          item.description = safeDescriptions[item.sno];
        }
      }
      (costs as Record<string, unknown>).note =
        "Indicative estimate only; confirm current supplier and contractor quotations. Foundation and structural quantities require site investigation and checked professional design; applicable approvals must be confirmed with the competent local authority.";
      boq.optimizationTips = [
        "Obtain comparable current local supplier and contractor quotations before procurement.",
        "Keep foundation and structural allowances provisional until site investigation and checked design are complete.",
        "Do not change structural scope or specifications without the responsible structural engineer's approval.",
        "Confirm current permits, sanitation, and rainwater-management requirements with the competent local authority.",
      ];
    } catch (err) {
      console.error("Invalid BOQ response:", err);
      res.status(502).json({ error: "BOQ generation returned an invalid report. Please retry." });
      return;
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

  const prompt = `You are ArchAI preparing preliminary structural-design coordination guidance, not a structural engineer of record. Return VALID JSON only.

SAFETY RULES:
- Do not design or size structural members and do not provide structural calculations, reinforcement schedules, capacities, foundation type, bearing pressure, foundation depth, or footing dimensions from plot dimensions or an unverified soil label.
- Do not infer seismic zone, zone factor, wind speed, or local design parameters from a region/state name. These must be checked against current authoritative site-specific maps and standards by the responsible structural engineer.
- Do not claim local authority/by-law requirements. Current applicable codes, amendments, and approval requirements must be confirmed with the competent authority.
- For every unavailable design value, return a clear statement that a site investigation and/or checked calculations by a licensed structural engineer are required. Never fill a schema field with a guessed value or generic typical size.
- This report is not construction documentation. Use IS code references only as items for the engineer to verify, not as a claim of compliance.

PROJECT:
- Plot: ${record.plotWidth}×${record.plotLength} ft (${area} sqft) | Style: ${record.plotStyle}
- User-entered region (not a verified design parameter): ${record.geoRegion} | Climate: ${record.climate}
- User-entered soil description (unverified): ${soil?.label ?? "not provided"}
- Site investigation status: no geotechnical report is available in this request.

Return this JSON. For design-dependent values, put the stated verification requirement rather than a numeric or prescriptive recommendation:
{
  "systemRecommendation": {
    "structuralSystem": "<system selection requires occupancy, spans, loads, site conditions, and engineer's design>",
    "concreteGrade": "<to be specified by checked structural design>",
    "steelGrade": "<to be specified by checked structural design>",
    "coverRequirement": "<determine exposure class and cover from verified site conditions and applicable code>"
  },
  "foundationDesign": {
    "type": "Determine only after geotechnical investigation and structural design",
    "depth": "Requires site-specific geotechnical investigation and checked design; no depth can be inferred here",
    "size": "Requires site-specific geotechnical investigation and checked design; no footing dimensions can be inferred here",
    "concreteGrade": "To be specified by checked structural design",
    "reinforcement": "To be designed and detailed by the responsible structural engineer",
    "pccBlinding": "Specification and use to be determined by the approved structural design",
    "soilImprovement": "Requires geotechnical investigation and engineering recommendation",
    "specialPrecaution": "Verify actual soil profile, groundwater, and bearing parameters by site investigation",
    "isCode": "Confirm current applicable geotechnical and foundation standards with the responsible engineer"
  },
  "columnDesign": {
    "gridSpacing": "Requires architectural spans, loads, and checked structural calculations",
    "sizeGPlus0": "Requires checked structural calculations; no member size can be inferred here",
    "sizeGPlus1": "Requires checked structural calculations; no member size can be inferred here",
    "sizeGPlus2": "Requires checked structural calculations; no member size can be inferred here",
    "mainReinforcement": "Requires checked structural calculations and detailing",
    "ties": "Requires checked structural calculations and applicable ductile-detailing requirements",
    "lapsplice": "Determine by the responsible engineer from the applicable design and detailing requirements",
    "isCode": "Confirm current applicable standards and amendments with the responsible engineer"
  },
  "beamDesign": {
    "mainBeamSpan": "Requires a verified structural grid and architectural spans",
    "mainBeamSize": "Requires checked structural calculations; no member size can be inferred here",
    "secondaryBeamSize": "Requires checked structural calculations; no member size can be inferred here",
    "topReinforcement": "Requires checked structural calculations and detailing",
    "bottomReinforcement": "Requires checked structural calculations and detailing",
    "stirrups": "Requires checked structural calculations and applicable ductile-detailing requirements",
    "bendingMoment": "Requires a defined structural model, loads, and checked calculations",
    "shearForce": "Requires a defined structural model, loads, and checked calculations",
    "isCode": "Confirm current applicable standards and amendments with the responsible engineer"
  },
  "slabDesign": {
    "type": "Determine from verified slab geometry and structural design",
    "thickness": "Requires verified spans, loads, serviceability checks, and structural design",
    "mainBars": "Requires checked structural calculations and detailing",
    "distributionBars": "Requires checked structural calculations and detailing",
    "coverProvided": "Determine from verified exposure conditions and applicable code",
    "cantileverCheck": "Each cantilever requires project-specific structural analysis and detailing",
    "isCode": "Confirm current applicable standards and amendments with the responsible engineer"
  },
  "seismicDesign": {
    "zone": "Verify from the current authoritative seismic map for the exact site; do not infer from region",
    "zFactor": "Requires verified site-specific seismic zone and current applicable standard",
    "importanceFactor": "Determine from verified occupancy and current applicable standard",
    "responseFactor": "Determine from the selected, designed lateral-force-resisting system",
    "designPhilosophy": "To be selected and verified by the responsible structural engineer",
    "ductileDetailingRequired": "Determine after verifying site-specific seismic parameters and the designed system",
    "shearWallRequired": "Determine by project-specific analysis and checked design",
    "isCode": "Confirm current applicable seismic and ductile-detailing standards and amendments"
  },
  "windDesign": {
    "basicWindSpeed": "Verify from the current authoritative wind map for the exact site",
    "designWindPressure": "Requires verified site parameters, exposure, geometry, and checked calculations",
    "criticalElements": "Identify by project-specific wind assessment",
    "isCode": "Confirm current applicable wind standard and amendments"
  },
  "loadCalculations": {
    "deadLoadSlab": "Requires the designed assembly and verified material specifications",
    "liveLoadFloor": "Determine from verified occupancy and current applicable standard",
    "liveLoadRoof": "Determine from use, access, and current applicable standard",
    "totalLoadOnTypicalColumn": "Requires defined spans, storeys, loads, and checked structural analysis",
    "safetyFactor": "Determine from governing load combinations in the current applicable standard"
  },
  "constructionQualityChecks": [
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" },
    { "stage": "<stage name>", "check": "<what to verify>", "tolerance": "<acceptable deviation>" }
  ],
  "warnings": [
    "Obtain a site-specific geotechnical investigation before foundation design.",
    "Verify the exact site's seismic and wind design parameters using current authoritative sources.",
    "Structural member sizes, reinforcement, and material specifications require checked design.",
    "Use qualified professional review and construction-stage supervision."
  ],
   "disclaimer": "Preliminary coordination guidance only, not a structural design or construction document. Obtain site-specific investigation and project-specific design by a qualified structural engineer, and confirm current approval requirements with the competent authority."
}`;

  try {
    const rawText = await callReportAI(prompt, 3000);
    let structural: Record<string, unknown>;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Structural response was not a JSON object");
      }
      structural = parsed as Record<string, unknown>;
      const sectionFields: Record<string, string[]> = {
        systemRecommendation: ["structuralSystem", "concreteGrade", "steelGrade", "coverRequirement"],
        foundationDesign: ["type", "depth", "size", "concreteGrade", "reinforcement", "pccBlinding", "soilImprovement", "specialPrecaution", "isCode"],
        columnDesign: ["gridSpacing", "sizeGPlus0", "sizeGPlus1", "sizeGPlus2", "mainReinforcement", "ties", "lapsplice", "isCode"],
        beamDesign: ["mainBeamSpan", "mainBeamSize", "secondaryBeamSize", "topReinforcement", "bottomReinforcement", "stirrups", "bendingMoment", "shearForce", "isCode"],
        slabDesign: ["type", "thickness", "mainBars", "distributionBars", "coverProvided", "cantileverCheck", "isCode"],
        seismicDesign: ["zone", "zFactor", "importanceFactor", "responseFactor", "designPhilosophy", "ductileDetailingRequired", "shearWallRequired", "isCode"],
        windDesign: ["basicWindSpeed", "designWindPressure", "criticalElements", "isCode"],
        loadCalculations: ["deadLoadSlab", "liveLoadFloor", "liveLoadRoof", "totalLoadOnTypicalColumn", "safetyFactor"],
      };
      const objectSections = Object.keys(sectionFields);
      const section = (key: string) => structural[key] as Record<string, unknown>;
      if (
        objectSections.some((key) => {
          const section = structural[key];
          return !section || typeof section !== "object" || Array.isArray(section) ||
            sectionFields[key].some((field) =>
              !Object.hasOwn(section, field) || typeof (section as Record<string, unknown>)[field] !== "string",
            );
        }) ||
        !Array.isArray(structural.constructionQualityChecks) ||
        !(structural.constructionQualityChecks as unknown[]).every((check) =>
          Boolean(check) && typeof check === "object" && !Array.isArray(check) &&
          ["stage", "check", "tolerance"].every((field) =>
            typeof (check as Record<string, unknown>)[field] === "string",
          ),
        ) ||
        !Array.isArray(structural.warnings) ||
        !(structural.warnings as unknown[]).every((warning) => typeof warning === "string") ||
        typeof structural.disclaimer !== "string"
      ) {
        throw new Error("Structural response was missing required sections");
      }
      for (const [key, fields] of Object.entries(sectionFields)) {
        const safeSection = section(key);
        for (const field of Object.keys(safeSection)) {
          if (!fields.includes(field)) delete safeSection[field];
        }
      }
      for (const key of [
        ...objectSections, "constructionQualityChecks", "warnings", "disclaimer",
      ]) {
        // Retain only the declared response schema; ignore provider-added fields.
        if (!Object.hasOwn(structural, key)) throw new Error("Structural response was incomplete");
      }
      for (const key of Object.keys(structural)) {
        if (![
          ...objectSections, "constructionQualityChecks", "warnings", "disclaimer",
        ].includes(key)) delete structural[key];
      }

      // Never pass AI-generated design values through as project-specific
      // recommendations. These require verified site inputs and professional design.
      Object.assign(section("systemRecommendation"), {
        structuralSystem: "Requires verified project inputs and selection by the responsible structural engineer",
        concreteGrade: "To be specified by checked structural design",
        steelGrade: "To be specified by checked structural design",
        coverRequirement: "Determine from verified exposure conditions and applicable code",
      });
      Object.assign(section("foundationDesign"), {
        type: "Determine only after geotechnical investigation and structural design",
        depth: "Requires site-specific geotechnical investigation and checked design; no depth can be inferred here",
        size: "Requires site-specific geotechnical investigation and checked design; no footing dimensions can be inferred here",
        concreteGrade: "To be specified by checked structural design",
        reinforcement: "To be designed and detailed by the responsible structural engineer",
        pccBlinding: "Specification and use to be determined by the approved structural design",
        soilImprovement: "Requires geotechnical investigation and engineering recommendation",
        specialPrecaution: "Verify actual soil profile, groundwater, and bearing parameters by site investigation",
        isCode: "Confirm current applicable geotechnical and foundation standards with the responsible engineer",
      });
      Object.assign(section("columnDesign"), {
        gridSpacing: "Requires architectural spans, loads, and checked structural calculations",
        sizeGPlus0: "Requires checked structural calculations; no member size can be inferred here",
        sizeGPlus1: "Requires checked structural calculations; no member size can be inferred here",
        sizeGPlus2: "Requires checked structural calculations; no member size can be inferred here",
        mainReinforcement: "Requires checked structural calculations and detailing",
        ties: "Requires checked structural calculations and applicable ductile-detailing requirements",
        lapsplice: "Determine by the responsible engineer from applicable design and detailing requirements",
        isCode: "Confirm current applicable standards and amendments with the responsible engineer",
      });
      Object.assign(section("beamDesign"), {
        mainBeamSpan: "Requires a verified structural grid and architectural spans",
        mainBeamSize: "Requires checked structural calculations; no member size can be inferred here",
        secondaryBeamSize: "Requires checked structural calculations; no member size can be inferred here",
        topReinforcement: "Requires checked structural calculations and detailing",
        bottomReinforcement: "Requires checked structural calculations and detailing",
        stirrups: "Requires checked structural calculations and applicable ductile-detailing requirements",
        bendingMoment: "Requires a defined structural model, loads, and checked calculations",
        shearForce: "Requires a defined structural model, loads, and checked calculations",
        isCode: "Confirm current applicable standards and amendments with the responsible engineer",
      });
      Object.assign(section("slabDesign"), {
        type: "Determine from verified slab geometry and structural design",
        thickness: "Requires verified spans, loads, serviceability checks, and structural design",
        mainBars: "Requires checked structural calculations and detailing",
        distributionBars: "Requires checked structural calculations and detailing",
        coverProvided: "Determine from verified exposure conditions and applicable code",
        cantileverCheck: "Each cantilever requires project-specific structural analysis and detailing",
        isCode: "Confirm current applicable standards and amendments with the responsible engineer",
      });
      Object.assign(section("seismicDesign"), {
        zone: "Verify from the current authoritative seismic map for the exact site; do not infer from region",
        zFactor: "Requires verified site-specific seismic zone and current applicable standard",
        importanceFactor: "Determine from verified occupancy and current applicable standard",
        responseFactor: "Determine from the selected, designed lateral-force-resisting system",
        ductileDetailingRequired: "Determine after verifying site-specific seismic parameters and the designed system",
        shearWallRequired: "Determine by project-specific analysis and checked design",
        isCode: "Confirm current applicable seismic and ductile-detailing standards and amendments",
      });
      Object.assign(section("windDesign"), {
        basicWindSpeed: "Verify from the current authoritative wind map for the exact site",
        designWindPressure: "Requires verified site parameters, exposure, geometry, and checked calculations",
        criticalElements: "Identify by project-specific wind assessment",
        isCode: "Confirm current applicable wind standard and amendments",
      });
      Object.assign(section("loadCalculations"), {
        deadLoadSlab: "Requires the designed assembly and verified material specifications",
        liveLoadFloor: "Determine from verified occupancy and current applicable standard",
        liveLoadRoof: "Determine from use, access, and current applicable standard",
        totalLoadOnTypicalColumn: "Requires defined spans, storeys, loads, and checked structural analysis",
        safetyFactor: "Determine from governing load combinations in the current applicable standard",
      });
      structural.warnings = [
        "Obtain a site-specific geotechnical investigation before foundation design.",
        "Verify the exact site's seismic and wind design parameters using current authoritative sources.",
        "Structural member sizes, reinforcement, and material specifications require checked design.",
        "Use qualified professional review and construction-stage supervision.",
      ];
      structural.constructionQualityChecks = [
        { stage: "Before design", check: "Obtain verified site survey and geotechnical investigation.", tolerance: "As specified by the qualified surveyor and geotechnical professional." },
        { stage: "Design review", check: "Have the complete structural calculations and drawings checked by the responsible engineer.", tolerance: "As specified in the approved design and applicable standards." },
        { stage: "Before excavation", check: "Confirm foundation setting-out against approved drawings and site conditions.", tolerance: "As specified in the approved drawings." },
        { stage: "Construction", check: "Record material test results and engineer inspections at defined hold points.", tolerance: "As specified by the approved project quality plan." },
        { stage: "Completion", check: "Resolve engineer's site observations and retain as-built records.", tolerance: "No unresolved safety-critical observations." },
      ];
      structural.disclaimer = "Preliminary coordination guidance only, not a structural design or construction document. Obtain a site-specific geotechnical investigation and project-specific calculations and drawings prepared and certified by a qualified structural engineer. Confirm current codes, amendments, and approval requirements with the competent authority.";
    } catch (err) {
      console.error("Invalid structural response:", err);
      res.status(502).json({ error: "Structural report generation returned an invalid report. Please retry." });
      return;
    }

    res.json({ uploadId, structural });
  } catch (err) {
    console.error("Structural error:", err);
    res.status(500).json({ error: "Structural report failed" });
  }
});

export default router;
