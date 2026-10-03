// Report card for one completed interview session (FR-7, FR-8).
// Written by scoring.service after the session ends.

import mongoose from "mongoose";
import { SCORING_ENGINES, SEGMENTATION_METHODS } from "../constants/index.js";

const perQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    answer: { type: String, default: "" },
    topic: { type: String },
    relevance: { type: Number, min: 0, max: 100 },
    keyword: { type: Number, min: 0, max: 100 },
    fluency: { type: Number, min: 0, max: 100 },
    overall: { type: Number, min: 0, max: 100 },
    // Grade from the fine-tuned subject model (0-10), when it was used
    modelScore: { type: Number, min: 0, max: 10 },
    // Grade from Gemini (0-10) for open interview types, when it was used
    aiScore: { type: Number, min: 0, max: 10 },
    idealAnswer: { type: String },
    coveredKeywords: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    notes: { type: String, default: "" },
  },
  { _id: false },
);

// How the transcript was split into question/answer pairs before scoring.
// Gemini's labels are kept so a re-score of the same transcript reuses them.
const segmentationSchema = new mongoose.Schema(
  {
    method: { type: String, enum: Object.values(SEGMENTATION_METHODS) },
    model: { type: String },
    turnsHash: { type: String },
    labels: { type: mongoose.Schema.Types.Mixed },
    fallbackReason: { type: String },
  },
  { _id: false },
);

// Gemini's raw grades for open interview types, kept so a re-score of the
// same answers reuses them instead of grading again.
const aiGradingSchema = new mongoose.Schema(
  {
    model: { type: String },
    inputHash: { type: String },
    raw: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false },
);

const reportCardSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewSession",
      required: true,
      unique: true,
    },
    relevanceScore: { type: Number, min: 0, max: 100 },
    keywordScore: { type: Number, min: 0, max: 100 },
    fluencyScore: { type: Number, min: 0, max: 100 },
    overallScore: { type: Number, min: 0, max: 100 },
    perQuestion: { type: [perQuestionSchema], default: [] },
    weakAreas: { type: [String], default: [] },
    strengths: { type: [String], default: [] },
    // SCORING_ENGINES: model-service (Python NLP + fine-tuned model), gemini (open
    // interview types), or fallback (built-in JS scorer)
    engine: { type: String, default: SCORING_ENGINES.MODEL_SERVICE },
    modelUsed: { type: Boolean, default: false },
    segmentation: { type: segmentationSchema },
    aiGrading: { type: aiGradingSchema, default: null },
  },
  { timestamps: true },
);

export const ReportCard = mongoose.model("ReportCard", reportCardSchema);
