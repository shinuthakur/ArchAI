import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import fs from "fs";
import {
  DESIGN_TEMPLATES,
  findBestTemplate,
  getElectricalRecommendations,
  getPlumbingRecommendations,
  getCostEstimate,
} from "../data/templates.js";

const router: IRouter = Router();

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
  if (!req.file) {
    res.status(400).json({ error: "BAD_REQUEST", message: "No image file provided" });
    return;
  }

  const plotWidth = parseFloat(req.body.plotWidth) || 20;
  const plotLength = parseFloat(req.body.plotLength) || 40;
  const plotStyle = req.body.plotStyle || "modern";
  const tier = req.body.tier || "free";

  const uploadId = randomUUID();

  uploadStore.set(uploadId, {
    uploadId,
    filename: req.file.filename,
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

export default router;
