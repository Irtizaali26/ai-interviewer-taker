// Auth router — paths only, no logic. Mounted at /api/auth (see routes/index.js).

import { Router } from "express";

import * as authController from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";

const router = Router();

router.post("/register", validate(registerSchema), authController.register);
router.post("/login", validate(loginSchema), authController.login);
router.get("/me", requireAuth, authController.me);

router.get("/:provider", authController.oauthStart);
router.get("/:provider/callback", authController.oauthCallback);

export default router;
