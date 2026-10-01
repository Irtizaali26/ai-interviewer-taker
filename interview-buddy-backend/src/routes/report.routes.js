// Report card router — paths only. Mounted at /api/reports (see routes/index.js).

import { Router } from "express";

import * as reportController from "../controllers/report.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/:sessionId", requireAuth, reportController.getReport);
router.post("/:sessionId/regenerate", requireAuth, reportController.regenerateReport);

export default router;
