import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import fs from "fs";
import OpenAI from "openai";
import {
  generateDynamicTemplate,
  getElectricalRecommendations,
  getPlumbingRecommendations,
  getCostEstimate,
  SOIL_DATA,
} from "../data/templates.js";

const router: IRouter = Router();

const openai = new OpenAI({
  baseURL: process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"],
  apiKey: process.env["AI_INTEGRATIONS_OPENAI_API_KEY"] || "dummy",
});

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

router.post("/upload", upload.single("image"), (req, res) => {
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

router.get("/:uploadId/design", (req, res) => {
  const { uploadId } = req.params;
  const record = uploadStore.get(uploadId);

  if (!record) {
    res.status(404).json({ error: "NOT_FOUND", message: "Upload not found. Please upload again." });
    return;
  }

  // Generate layout scaled exactly to the user's plot dimensions
  const template = generateDynamicTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const electricalElements = getElectricalRecommendations(template, record.tier);
  const plumbingElements = getPlumbingRecommendations(template, record.tier);
  const costEstimate = getCostEstimate(template, record.tier);

  // Soil-aware structural recommendations
  const soil = SOIL_DATA[record.soilType];
  const foundationRec = soil
    ? `Foundation: ${soil.foundation} (depth: ${soil.depth})`
    : "Foundation: Isolated footing for stable soil conditions";
  const bearingRec = soil
    ? `Bearing capacity: ${soil.bearing} — ${soil.costImpact}`
    : "Bearing capacity: Standard RCC footing design";

  const structuralRecs = [
    `Plot ${record.plotWidth}×${record.plotLength} ft (${record.plotWidth * record.plotLength} sq ft) — ${template.plotSize} category`,
    foundationRec,
    bearingRec,
    `Region: ${record.geoRegion}${record.geoState ? ` (${record.geoState})` : ""} | Climate: ${record.climate}`,
    "Walls: 9-inch brick walls for exterior, 4.5-inch for interior partitions",
    "Roof: RCC slab with waterproofing treatment recommended",
    ...(soil?.warnings.slice(0, 2) ?? []),
    ...(record.tier === "premium" ? [
      "Premium: Earthquake-resistant design with shear walls",
      "Premium: Double-glazed windows for thermal insulation",
    ] : []),
  ].filter(Boolean) as string[];

  // Soil card for the UI
  const soilData = soil
    ? {
        type: record.soilType,
        ...soil,
      }
    : null;

  const geoData = {
    region: record.geoRegion,
    state: record.geoState,
    climate: record.climate,
    latitude: record.latitude,
    longitude: record.longitude,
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

router.post("/:uploadId/analyze", async (req, res) => {
  const { uploadId } = req.params;
  const record = uploadStore.get(uploadId);

  if (!record) {
    res.status(404).json({ error: "NOT_FOUND", message: "Upload not found." });
    return;
  }

  const template = generateDynamicTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const area = record.plotWidth * record.plotLength;
  const styleLabel = record.plotStyle.replace(/_/g, " ");
  const roomNames = template.rooms.slice(0, 8).map((r) => r.name).join(", ");
  const soil = SOIL_DATA[record.soilType];

  const soilContext = soil
    ? `
GEOTECHNICAL & SITE DATA:
- Soil Type: ${soil.label}
- Recommended Foundation: ${soil.foundation}
- Foundation Depth: ${soil.depth}
- Bearing Capacity: ${soil.bearing}
- Cost Impact: ${soil.costImpact}
- Key Warnings: ${soil.warnings.join("; ")}
- Geographic Region: ${record.geoRegion}${record.geoState ? ` (${record.geoState})` : ""}
- Climate Zone: ${record.climate}
- GPS Coordinates: ${record.latitude != null ? `${record.latitude.toFixed(4)}°N, ${record.longitude?.toFixed(4)}°E` : "not provided"}`
    : `
SITE DATA:
- Geographic Region: ${record.geoRegion}
- Climate Zone: ${record.climate}`;

  const prompt = `You are ArchAI — India's most intelligent home architect AI, trained on millions of Indian residential blueprints and geotechnical reports. Analyze the following plot and produce a comprehensive architectural report in VALID JSON only (no markdown, no text outside JSON).

PLOT DETAILS:
- Dimensions: ${record.plotWidth} × ${record.plotLength} ft (${area} sq ft)
- Architecture Style: ${styleLabel}
- Rooms in layout (${template.rooms.length} total): ${roomNames}${template.rooms.length > 8 ? " and more" : ""}
- Plot category: ${template.plotSize}
${soilContext}

Use the soil type and climate data to give highly specific, actionable advice. The foundation recommendation must be tailored to the actual soil type above.

Return ONLY this JSON structure:
{
  "spaceScore": <integer 60-98, realistic for Indian homes of this size>,
  "vastuScore": <integer 55-99, based on style and room placements>,
  "lightScore": <integer 60-99, based on plot orientation and room layout>,
  "plotSummary": "<2-3 sentences about this specific ${record.plotWidth}×${record.plotLength} ft plot in ${record.geoRegion} with ${soil?.label ?? "standard"} soil>",
  "insights": [
    "<specific insight about space utilization for this exact plot size>",
    "<insight about natural ventilation/light given ${record.climate} climate>",
    "<insight about foundation/construction challenge for ${soil?.label ?? "the soil"} in this region>"
  ],
  "alternatives": [
    {
      "name": "<short name for layout alternative 1>",
      "description": "<2 sentences describing this alternative for this plot and soil type>",
      "benefit": "<key advantage in 8 words or less>"
    },
    {
      "name": "<short name for layout alternative 2>",
      "description": "<2 sentences describing this alternative for this plot and soil type>",
      "benefit": "<key advantage in 8 words or less>"
    },
    {
      "name": "<short name for layout alternative 3>",
      "description": "<2 sentences describing this alternative for this plot and soil type>",
      "benefit": "<key advantage in 8 words or less>"
    }
  ],
  "proTips": [
    "<specific architect tip for this plot size and ${styleLabel} style>",
    "<vastu or orientation tip for ${record.geoRegion} climate>",
    "<CRITICAL: foundation tip specific to ${soil?.label ?? "the soil type"} — be very specific>",
    "<space-saving or efficiency tip for this exact ${record.plotWidth}×${record.plotLength} layout>",
    "<cost optimization tip in INR, factoring in ${soil?.costImpact ?? "standard costs"}>"
  ],
  "vastuNotes": "<specific vastu recommendation for this plot in ${record.geoRegion}, mentioning direction, room placement>",
  "materialRec": "<specific material recommendation for ${styleLabel} style in ${record.climate} climate, with cost context in INR>",
  "foundationNote": "<one specific sentence about the foundation decision for ${soil?.label ?? "this soil"} — what to tell the contractor>"
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
      stream: false,
    });

    const rawText = completion.choices[0]?.message?.content || "{}";
    let analysis: Record<string, unknown>;
    try {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      analysis = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch {
      analysis = {
        spaceScore: 78,
        vastuScore: 72,
        lightScore: 80,
        plotSummary: `Your ${record.plotWidth}×${record.plotLength} ft plot in ${record.geoRegion} offers excellent potential for a ${styleLabel} home. ${soil ? `The ${soil.label} requires ${soil.foundation} which is well-established practice in this region.` : "Smart space planning will maximize every square foot."}`,
        insights: [
          "The plot dimensions allow for a balanced layout with good room proportions.",
          `In ${record.climate} climate, orient the building for cross-ventilation and shade from the west.`,
          soil ? `${soil.label}: ${soil.warnings[0] ?? "Plan foundations carefully."}` : "Consider a geotechnical survey before finalizing foundation design.",
        ],
        alternatives: [
          { name: "Open-Plan Living", description: "Merge living, dining, and kitchen into one grand space. Great for modern families who love entertaining.", benefit: "30% more perceived space" },
          { name: "Courtyard Centre", description: "Add a central open courtyard for natural cross-ventilation. Traditional and practical for Indian climate.", benefit: "Natural cooling all year" },
          { name: "Double-Storey Split", description: "Social spaces on ground floor, private bedrooms above. Maximizes land use and provides privacy.", benefit: "Double the usable area" },
        ],
        proTips: [
          "Orient the master bedroom to the south-west for Vastu compliance.",
          `In ${record.climate} climate, use 9-inch walls on west side to block afternoon heat.`,
          soil ? `Foundation: ${soil.foundation} — confirm with a licensed structural engineer.` : "Get a soil test done before foundation work starts.",
          "Add a 4-ft wide verandah on the south side for shaded outdoor living.",
          `AAC blocks save 25-30% on construction costs — well-suited to ${record.climate} climate.`,
        ],
        vastuNotes: "Place the kitchen in the south-east (Agni corner) and the prayer room in the north-east (Ishaan corner) for optimal Vastu compliance.",
        materialRec: `AAC blocks at ₹55-65/block are ideal for ${record.climate} climates — lighter, better insulated, and faster to build.`,
        foundationNote: soil ? `Tell your contractor: ${soil.foundation} at ${soil.depth}. Do not compromise on this for ${soil.label}.` : "Engage a licensed structural engineer for foundation design.",
      };
    }

    res.json({
      uploadId,
      analysis,
      template: {
        name: template.name,
        style: template.style,
        plotWidth: record.plotWidth,
        plotLength: record.plotLength,
        rooms: template.rooms.length,
      },
    });
  } catch (err) {
    console.error("Analyze error:", err);
    res.status(500).json({ error: "Analysis failed" });
  }
});

export default router;
