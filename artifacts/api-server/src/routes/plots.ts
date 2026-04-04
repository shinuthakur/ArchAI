import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import fs from "fs";
import OpenAI from "openai";
import {
  DESIGN_TEMPLATES,
  findBestTemplate,
  getElectricalRecommendations,
  getPlumbingRecommendations,
  getCostEstimate,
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
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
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
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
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
    createdAt: Date;
  }
>();

router.post("/upload", upload.single("image"), (req, res) => {
  const plotWidth = parseFloat(req.body.plotWidth) || 20;
  const plotLength = parseFloat(req.body.plotLength) || 40;
  const plotStyle = req.body.plotStyle || "modern";
  const tier = req.body.tier || "free";

  const uploadId = randomUUID();

  uploadStore.set(uploadId, {
    uploadId,
    filename: req.file?.filename || "no-image",
    plotWidth,
    plotLength,
    plotStyle,
    tier,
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

  const template = findBestTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const electricalElements = getElectricalRecommendations(template, record.tier);
  const plumbingElements = getPlumbingRecommendations(template, record.tier);
  const costEstimate = getCostEstimate(template, record.tier);

  const structuralRecs = [
    `Plot size ${record.plotWidth}x${record.plotLength} ft — ${template.plotSize} category`,
    "Foundation: Isolated footing recommended for stable soil",
    "Walls: 9-inch brick walls for exterior, 4.5-inch for interior partitions",
    "Roof: RCC slab with waterproofing treatment recommended",
    record.tier === "premium" ? "Premium: Earthquake-resistant design with shear walls" : null,
    record.tier === "premium" ? "Premium: Double-glazed windows for thermal insulation" : null,
  ].filter(Boolean) as string[];

  res.json({
    uploadId,
    template,
    recommendations: {
      electrical: electricalElements,
      plumbing: plumbingElements,
      structural: structuralRecs,
    },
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

  const template = findBestTemplate(record.plotWidth, record.plotLength, record.plotStyle);
  const area = record.plotWidth * record.plotLength;
  const styleLabel = record.plotStyle.replace(/_/g, " ");
  const roomNames = template.rooms.slice(0, 8).map((r) => r.name).join(", ");

  const prompt = `You are ArchAI — India's most intelligent home architect AI, trained on millions of Indian residential blueprints. Analyze the following plot and produce a comprehensive architectural report in VALID JSON only (no markdown fences, no explanation outside the JSON).

PLOT DETAILS:
- Dimensions: ${record.plotWidth} × ${record.plotLength} ft (${area} sq ft)
- Architecture Style: ${styleLabel}
- Rooms in current layout (${template.rooms.length} total): ${roomNames}${template.rooms.length > 8 ? " and more" : ""}
- Plot category: ${template.plotSize}

Return ONLY this JSON structure (no text before or after):
{
  "spaceScore": <integer 60-98, realistic for Indian homes of this size>,
  "vastuScore": <integer 55-99, based on style and room placements>,
  "lightScore": <integer 60-99, based on plot orientation and room layout>,
  "plotSummary": "<2-3 sentences specifically about this ${record.plotWidth}x${record.plotLength} ft plot and its potential for Indian family living>",
  "insights": [
    "<specific insight about space utilization for this exact plot size>",
    "<insight about natural ventilation/light for this layout>",
    "<insight about family living patterns for this style>"
  ],
  "alternatives": [
    {
      "name": "<short name for layout alternative 1>",
      "description": "<2 sentences describing this alternative approach for this plot>",
      "benefit": "<key advantage in 8 words or less>"
    },
    {
      "name": "<short name for layout alternative 2>",
      "description": "<2 sentences describing this alternative approach for this plot>",
      "benefit": "<key advantage in 8 words or less>"
    },
    {
      "name": "<short name for layout alternative 3>",
      "description": "<2 sentences describing this alternative approach for this plot>",
      "benefit": "<key advantage in 8 words or less>"
    }
  ],
  "proTips": [
    "<specific architect tip for this plot size and style>",
    "<vastu or orientation tip>",
    "<material or construction tip for Indian climate>",
    "<space-saving or efficiency tip>",
    "<cost optimization tip in INR context>"
  ],
  "vastuNotes": "<one specific vastu recommendation for this plot, mentioning direction, room placement, or deity placement>",
  "materialRec": "<one specific material recommendation that suits the ${styleLabel} style and Indian climate, with cost context in INR>"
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
        plotSummary: `Your ${record.plotWidth}×${record.plotLength} ft plot offers excellent potential for a ${styleLabel} home with smart space planning.`,
        insights: [
          "The plot dimensions allow for a balanced layout with good room proportions.",
          "Consider a north-facing entrance for maximum natural light and ventilation.",
          "This plot size supports 3-4 bedrooms with comfortable living spaces.",
        ],
        alternatives: [
          { name: "Open-Plan Living", description: "Merge living, dining, and kitchen into one grand space. Great for modern families who love entertaining.", benefit: "30% more perceived space" },
          { name: "Courtyard Centre", description: "Add a central open courtyard for natural cross-ventilation. Traditional and highly practical for Indian climate.", benefit: "Natural cooling all year" },
          { name: "Double-Storey Split", description: "Social spaces on ground floor, private bedrooms above. Maximizes land use and provides privacy.", benefit: "Double the usable area" },
        ],
        proTips: [
          "Orient the master bedroom to the south-west for Vastu compliance.",
          "Use 9-inch brick walls on north and west sides to block heat.",
          "Add a 4-ft wide verandah on the south side for shaded outdoor living.",
          "Install a rainwater harvesting pit in the north-east corner.",
          "AAC blocks save 25-30% on construction costs vs traditional bricks.",
        ],
        vastuNotes: "Place the kitchen in the south-east (Agni corner) and the prayer room in the north-east (Ishaan corner) for optimal Vastu compliance.",
        materialRec: "AAC (Autoclaved Aerated Concrete) blocks at ₹55-65/block are ideal — lighter, better insulation, faster construction, and RERA compliant.",
      };
    }

    res.json({ uploadId, analysis, template: { name: template.name, style: template.style, plotWidth: record.plotWidth, plotLength: record.plotLength, rooms: template.rooms.length } });
  } catch (err) {
    console.error("Analyze error:", err);
    res.status(500).json({ error: "Analysis failed" });
  }
});

export default router;
