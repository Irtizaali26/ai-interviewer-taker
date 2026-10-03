// Analytics & scoring (Module 5, FR-7/FR-8). Turns a finished session's
// transcript into a ReportCard. The transcript is first segmented into clean
// question/answer pairs (segmentation.service), then scored. Primary engine: the Python model service
// (NLTK keyword coverage, TF-IDF relevance, fluency, and — for the Database
// subject — the fine-tuned FLAN-T5 grade). Fallback: the built-in JS scorer.

import mongoose from "mongoose";
import { InterviewSession, ReportCard, Transcript } from "../models/index.js";
import { SESSION_STATUS } from "../constants/index.js";
import { ApiError } from "../utils/ApiError.js";
import * as subjectModel from "./subjectModel.service.js";
import { segmentTranscript } from "./segmentation.service.js";
import { scoreSession as fallbackScore } from "../utils/textScoring.js";

const TERMINAL = [SESSION_STATUS.COMPLETED, SESSION_STATUS.INTERRUPTED];

// Prevents two concurrent requests from scoring the same session twice.
const inFlight = new Map();

const toReportDoc = (sessionId, result, segmentation) => ({
  session: sessionId,
  relevanceScore: result.relevanceScore,
  keywordScore: result.keywordScore,
  fluencyScore: result.fluencyScore,
  overallScore: result.overallScore,
  perQuestion: result.perQuestion.map((p) => ({
    question: p.question,
    answer: p.answer ?? "",
    topic: p.topic ?? undefined,
    relevance: p.relevance,
    keyword: p.keyword,
    fluency: p.fluency,
    overall: p.overall,
    modelScore: p.modelScore ?? undefined,
    idealAnswer: p.idealAnswer ?? undefined,
    coveredKeywords: p.coveredKeywords ?? [],
    missingKeywords: p.missingKeywords ?? [],
    notes: p.notes ?? "",
  })),
  weakAreas: result.weakAreas ?? [],
  strengths: result.strengths ?? [],
  engine: result.engine ?? "model-service",
  modelUsed: Boolean(result.modelUsed),
  segmentation,
});

/**
 * Score a session and upsert its ReportCard. Returns null when there is
 * nothing to score (no transcript, or no question that was actually asked).
 */
export const generateReport = async (sessionId) => {
  const key = String(sessionId);
  if (inFlight.has(key)) return inFlight.get(key);

  const work = (async () => {
    const session = await InterviewSession.findById(sessionId);
    if (!session) return null;
    const transcript = await Transcript.find({ session: session._id }).sort({ order: 1 });
    if (!transcript.length) return null;

    // Fold follow-ups into their question and drop greetings, goodbyes and
    // filler, so only real questions are scored.
    const plan = session.questionPlan.map((q) => (typeof q.toObject === "function" ? q.toObject() : q));
    const previous = await ReportCard.findOne({ session: session._id }).select("segmentation").lean();
    const { items: pairs, segmentation } = await segmentTranscript({
      type: session.type,
      transcript,
      plan,
      previous: previous?.segmentation,
    });
    if (!pairs.length) return null;

    const items = pairs.map((p) => ({
      question: p.question,
      answer: p.answer,
      ...(p.durationSec ? { duration_sec: p.durationSec } : {}),
    }));

    const result =
      (await subjectModel.scoreTranscript({
        subject: session.type,
        items,
        candidateIds: plan.map((q) => q.questionId).filter(Boolean),
      })) ??
      fallbackScore(
        items.map((i) => ({ question: i.question, answer: i.answer, durationSec: i.duration_sec })),
      );

    return ReportCard.findOneAndUpdate({ session: session._id }, toReportDoc(session._id, result, segmentation), {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  })();

  inFlight.set(key, work);
  try {
    return await work;
  } finally {
    inFlight.delete(key);
  }
};

/**
 * Report for a session the user owns. Generates it on demand if the session
 * has ended but no report exists yet (e.g. the model service was down earlier).
 * @returns {{ report: object|null, reason?: "not_finished"|"no_transcript" }}
 */
export const getReport = async (userId, sessionId, { regenerate = false } = {}) => {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    throw new ApiError(404, "Interview session not found.");
  }
  const session = await InterviewSession.findOne({ _id: sessionId, user: userId });
  if (!session) throw new ApiError(404, "Interview session not found.");

  if (!regenerate) {
    const existing = await ReportCard.findOne({ session: session._id });
    if (existing) return { session, report: existing };
  }
  if (!TERMINAL.includes(session.status)) {
    return { session, report: null, reason: "not_finished" };
  }
  const report = await generateReport(session._id);
  return report ? { session, report } : { session, report: null, reason: "no_transcript" };
};
