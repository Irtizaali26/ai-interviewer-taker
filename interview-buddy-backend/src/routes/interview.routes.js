// Interview session router — paths only, no logic. Mounted at /api/interviews
// (see routes/index.js). All routes require auth and are scoped to req.user.

import { Router } from "express";

import * as interviewController from "../controllers/interview.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createSessionSchema,
  saveTranscriptSchema,
  endSessionSchema,
  codeSubmissionSchema,
} from "../validators/interview.validator.js";

const router = Router();

router.get("/", requireAuth, interviewController.listSessions);
router.post("/", requireAuth, validate(createSessionSchema), interviewController.createSession);
router.get("/:id", requireAuth, interviewController.getSession);
router.post(
  "/:id/transcript",
  requireAuth,
  validate(saveTranscriptSchema),
  interviewController.saveTranscript,
);
router.post("/:id/end", requireAuth, validate(endSessionSchema), interviewController.endSession);
router.post("/:id/code", requireAuth, validate(codeSubmissionSchema), interviewController.submitCode);

export default router;
