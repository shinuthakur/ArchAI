import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import plotsRouter from "./plots.js";
import templatesRouter from "./templates.js";
import authRouter from "./auth/index.js";
import chatRouter from "./chat/index.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/plots", plotsRouter);
router.use("/templates", templatesRouter);
router.use("/auth", authRouter);
router.use("/chat", chatRouter);

export default router;
