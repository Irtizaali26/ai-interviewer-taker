import mongoose from "mongoose";

const transcriptSchema = new mongoose.Schema({
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "InterviewSession",
    required: true,
    index: true,
  },
  order: { type: Number, required: true },
  question: { type: String, required: true },
  answerText: { type: String, default: "" },
  // Seconds the candidate spent answering (used for the fluency/pace score).
  durationSec: { type: Number, min: 0 },
  timestamp: { type: Date, default: Date.now },
});

export const Transcript = mongoose.model("Transcript", transcriptSchema);
