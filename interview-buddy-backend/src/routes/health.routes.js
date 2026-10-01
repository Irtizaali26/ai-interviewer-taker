// Health check — unauthenticated. Confirms the process is up and reports the
// Mongoose connection state and whether the model service (fine-tuned FLAN-T5
// + scoring engine) is reachable. Returns the standard success envelope.

import { Router } from "express";
import mongoose from "mongoose";
import { getHealth } from "../services/subjectModel.service.js";

const router = Router();

// mongoose.connection.readyState: 1 === connected
router.get("/", async (_req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  const model = await getHealth();
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      db: dbConnected ? "connected" : "disconnected",
      modelService: model
        ? { status: "up", model: model.model?.state, questionBank: model.questionBank }
        : { status: "down" },
    },
  });
});

export default router;
