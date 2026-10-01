import mongoose from "mongoose";
import { DIFFICULTY, INTERVIEW_TYPES, PERSONAS, SESSION_STATUS } from "../constants/index.js";

// One planned question from the subject model's question bank (Database subject).
const plannedQuestionSchema = new mongoose.Schema(
  {
    questionId: { type: String },
    topic: { type: String },
    difficulty: { type: String },
    question: { type: String, required: true },
    followUp: { type: String, default: "" },
  },
  { _id: false },
);

const interviewSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: { type: String, enum: Object.values(INTERVIEW_TYPES), required: true },
    persona: { type: String, enum: Object.values(PERSONAS), required: true },
    difficulty: {
      type: String,
      enum: Object.values(DIFFICULTY),
      default: DIFFICULTY.MEDIUM,
    },
    // Questions planned by the subject model (empty for GPT-4o-driven types).
    questionPlan: { type: [plannedQuestionSchema], default: [] },
    // Where the questions come from: "subject-model" | "gpt-4o"
    questionSource: { type: String, default: "gpt-4o" },
    status: {
      type: String,
      enum: Object.values(SESSION_STATUS),
      default: SESSION_STATUS.CREATED,
    },
    vapiCallId: { type: String },
    startTime: { type: Date },
    endTime: { type: Date },
  },
  { timestamps: true },
);

export const InterviewSession = mongoose.model("InterviewSession", interviewSessionSchema);
