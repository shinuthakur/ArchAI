import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import plotsRouter from "./plots.js";
import templatesRouter from "./templates.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/plots", plotsRouter);
router.use("/templates", templatesRouter);

export default router;
