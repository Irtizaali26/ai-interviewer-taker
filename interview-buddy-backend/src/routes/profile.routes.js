// Profile router — paths only, no logic. Mounted at /api/profile (see routes/index.js).

import { Router } from "express";

import * as profileController from "../controllers/profile.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { updateProfileSchema } from "../validators/profile.validator.js";

const router = Router();

router.get("/", requireAuth, profileController.getProfile);
router.put("/", requireAuth, validate(updateProfileSchema), profileController.updateProfile);

export default router;
