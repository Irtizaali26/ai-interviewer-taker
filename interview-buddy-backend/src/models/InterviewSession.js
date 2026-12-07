import mongoose from "mongoose";
import {
  DIFFICULTY,
  INTERVIEW_TYPES,
  PERSONAS,
  REPLAY_SOURCES,
  SESSION_STATUS,
  TRANSCRIPT_ROLES,
} from "../constants/index.js";

// One spoken turn on the replay timeline, in seconds from the call start.
const replayTurnSchema = new mongoose.Schema(
  {
    role: { type: String, enum: Object.values(TRANSCRIPT_ROLES), required: true },
    text: { type: String, required: true },
    startSec: { type: Number, min: 0, required: true },
    endSec: { type: Number, min: 0, required: true },
  },
  { _id: false },
);

// Everything the Replay page needs. VAPI keeps call history for a limited
// window only, so the recording link + timestamps are copied here when the
// call ends instead of being fetched on demand later.
const replaySchema = new mongoose.Schema(
  {
    source: { type: String, enum: Object.values(REPLAY_SOURCES) },
    recordingUrl: { type: String },
    durationSec: { type: Number, min: 0 },
    turns: { type: [replayTurnSchema], default: [] },
    capturedAt: { type: Date },
  },
  { _id: false },
);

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
    replay: { type: replaySchema, default: undefined },
  },
  { timestamps: true },
);

export const InterviewSession = mongoose.model("InterviewSession", interviewSessionSchema);
