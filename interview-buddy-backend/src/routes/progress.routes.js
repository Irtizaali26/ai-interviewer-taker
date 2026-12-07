// Progress router — paths only. Mounted at /api/progress (see routes/index.js).

import { Router } from "express";

import * as progressController from "../controllers/progress.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, progressController.getProgress);

export default router;
