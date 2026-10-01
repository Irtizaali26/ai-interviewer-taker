// Interview session business logic. All reads/writes are scoped to the
// requesting user — a session id that exists but belongs to someone else
// is treated identically to a nonexistent one (404), never a 403.
//
// Routing (architecture invariant): subject-model types (Database) get their
// questions from the fine-tuned model service; every other type is driven by
// GPT-4o through VAPI. That branch lives here and nowhere else.

import mongoose from "mongoose";
import { CodeSubmission, InterviewSession, ReportCard, Transcript } from "../models/index.js";
import { QUESTION_PLAN_SIZE, SESSION_STATUS, SUBJECT_MODEL_TYPES } from "../constants/index.js";
import { ApiError } from "../utils/ApiError.js";
import * as subjectModel from "./subjectModel.service.js";
import * as scoringService from "./scoring.service.js";
import * as codeService from "./code.service.js";

const TERMINAL = [SESSION_STATUS.COMPLETED, SESSION_STATUS.INTERRUPTED];

const findOwnedSession = async (userId, sessionId) => {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    throw new ApiError(404, "Interview session not found.");
  }

  const session = await InterviewSession.findOne({ _id: sessionId, user: userId });
  if (!session) {
    throw new ApiError(404, "Interview session not found.");
  }
  return session;
};

/** Ask the subject model for a question plan; null → GPT-4o drives the interview. */
const buildQuestionPlan = async (type, difficulty) => {
  if (!SUBJECT_MODEL_TYPES.includes(type)) return null;

  const result = await subjectModel.planQuestions({
    subject: type,
    difficulty,
    count: QUESTION_PLAN_SIZE,
  });
  if (!result?.questions?.length) return null;

  return result.questions.map((q) => ({
    questionId: q.question_id,
    topic: q.topic,
    difficulty: q.difficulty,
    question: q.question,
    followUp: q.follow_up ?? "",
  }));
};

export const createSession = async (userId, { type, persona, difficulty }) => {
  const questionPlan = await buildQuestionPlan(type, difficulty);

  return InterviewSession.create({
    user: userId,
    type,
    persona,
    difficulty,
    questionPlan: questionPlan ?? [],
    questionSource: questionPlan ? "subject-model" : "gpt-4o",
    status: SESSION_STATUS.CREATED,
  });
};

export const getSession = async (userId, sessionId) => {
  const session = await findOwnedSession(userId, sessionId);
  const [transcript, codeSubmissions] = await Promise.all([
    Transcript.find({ session: session._id }).sort({ order: 1 }),
    CodeSubmission.find({ session: session._id }).sort({ createdAt: 1 }),
  ]);
  return { session, transcript, codeSubmissions };
};

/** The user's sessions (newest first) with their report score, for the dashboard. */
export const listSessions = async (userId, { limit = 50 } = {}) => {
  const sessions = await InterviewSession.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select("-questionPlan")
    .lean();

  const reports = await ReportCard.find({ session: { $in: sessions.map((s) => s._id) } })
    .select("session overallScore relevanceScore keywordScore fluencyScore")
    .lean();
  const bySession = new Map(reports.map((r) => [String(r.session), r]));

  return sessions.map((s) => {
    const r = bySession.get(String(s._id));
    return {
      ...s,
      report: r
        ? {
            overallScore: r.overallScore,
            relevanceScore: r.relevanceScore,
            keywordScore: r.keywordScore,
            fluencyScore: r.fluencyScore,
          }
        : null,
    };
  });
};

export const saveTranscript = async (userId, sessionId, entries) => {
  const session = await findOwnedSession(userId, sessionId);

  await Transcript.deleteMany({ session: session._id });
  const created = entries.length
    ? await Transcript.insertMany(
        entries.map((entry) => ({ ...entry, session: session._id })),
      )
    : [];

  if (!session.startTime) {
    session.startTime = new Date();
  }
  if (session.status === SESSION_STATUS.CREATED) {
    session.status = SESSION_STATUS.IN_PROGRESS;
  }
  await session.save();

  return { session, transcript: created.sort((a, b) => a.order - b.order) };
};

export const endSession = async (userId, sessionId, { status, vapiCallId }) => {
  const session = await findOwnedSession(userId, sessionId);

  if (TERMINAL.includes(session.status)) {
    return session;
  }

  session.endTime = new Date();
  session.status = status;
  if (vapiCallId) {
    session.vapiCallId = vapiCallId;
  }

  await session.save();

  // Score in the background so ending the call stays instant. If this fails,
  // GET /api/reports/:id regenerates the report on demand.
  scoringService.generateReport(session._id).catch((err) => {
    console.error("[scoring] background report generation failed", err);
  });

  return session;
};

export const submitCode = async (userId, sessionId, payload) => {
  const session = await findOwnedSession(userId, sessionId);
  return codeService.evaluateCode(session._id, payload);
};
