// Later-phase model (populated starting at the 60% milestone — Module 4).
// Registered now per build-plan.md — all five collections exist before any data is written.

import mongoose from "mongoose";
import { CODE_LANGUAGES } from "../constants/index.js";

const codeSubmissionSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      required: true,
      index: true,
    },
    code: { type: String, required: true },
    language: { type: String, enum: Object.values(CODE_LANGUAGES), required: true },
    question: { type: String, default: "" },
    feedback: { type: String, default: "" },
    score: { type: Number, min: 0, max: 100 },
    // "gemini" when Gemini reviewed the code, "static" for the offline checker
    reviewer: { type: String, default: "static" },
  },
  { timestamps: true },
);

export const CodeSubmission = mongoose.model("CodeSubmission", codeSubmissionSchema);
