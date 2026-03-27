import { Router, type IRouter } from "express";
import { DESIGN_TEMPLATES } from "../data/templates.js";

const router: IRouter = Router();

router.get("/", (req, res) => {
  const { style, plotSize } = req.query as { style?: string; plotSize?: string };

  let filtered = DESIGN_TEMPLATES;

  if (style) {
    filtered = filtered.filter((t) => t.style === style);
  }

  if (plotSize) {
    filtered = filtered.filter((t) => t.plotSize === plotSize);
  }

  res.json({ templates: filtered });
});

export default router;
