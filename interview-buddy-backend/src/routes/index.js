// Root API router — mounts every resource router under /api (see app.js).
// Feature routers (auth, profile, interview, report) are added here as they land.

import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import profileRoutes from "./profile.routes.js";
import interviewRoutes from "./interview.routes.js";
import reportRoutes from "./report.routes.js";
import progressRoutes from "./progress.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/profile", profileRoutes);
router.use("/interviews", interviewRoutes);
router.use("/reports", reportRoutes);
router.use("/progress", progressRoutes);

export default router;
