// Interview session business logic. All reads/writes are scoped to the
// requesting user — a session id that exists but belongs to someone else
// is treated identically to a nonexistent one (404), never a 403.
//
// Routing (architecture invariant): subject-model types (Database) get their
// questions from the fine-tuned model service; every other type is driven by
// GPT-4o through VAPI. That branch lives here and nowhere else.

import { CodeSubmission, InterviewSession, ReportCard, Transcript } from "../models/index.js";
import {
  QUESTION_PLAN_SIZE,
  REPLAY_SOURCES,
  SESSION_STATUS,
  SUBJECT_MODEL_TYPES,
} from "../constants/index.js";
import * as subjectModel from "./subjectModel.service.js";
import * as scoringService from "./scoring.service.js";
import * as codeService from "./code.service.js";
import * as replayService from "./replay.service.js";
import { findOwnedSession } from "./sessionAccess.service.js";
import { normalizeClientTurns, timelineDuration } from "../utils/replayTimeline.js";

const TERMINAL = [SESSION_STATUS.COMPLETED, SESSION_STATUS.INTERRUPTED];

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

/**
 * The user's sessions with their report score, for the dashboard and History.
 * Filters by type/status; paginated, newest first unless sort === "oldest".
 */
export const listSessions = async (userId, { type, status, sort = "newest", page = 1, limit = 50 } = {}) => {
  const filter = { user: userId };
  if (type) filter.type = type;
  if (status) filter.status = status;

  const [sessions, total] = await Promise.all([
    InterviewSession.find(filter)
      .sort({ createdAt: sort === "oldest" ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("-questionPlan -replay")
      .lean(),
    InterviewSession.countDocuments(filter),
  ]);

  const reports = await ReportCard.find({ session: { $in: sessions.map((s) => s._id) } })
    .select("session overallScore relevanceScore keywordScore fluencyScore")
    .lean();
  const bySession = new Map(reports.map((r) => [String(r.session), r]));

  return {
    sessions: sessions.map((s) => {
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
    }),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
};

/**
 * Replace the session's transcript. `turns` (optional) are the browser-captured
 * speaker timings for replay; they never overwrite a VAPI-captured timeline.
 */
export const saveTranscript = async (userId, sessionId, { entries, turns, durationSec }) => {
  const session = await findOwnedSession(userId, sessionId);

  await Transcript.deleteMany({ session: session._id });
  const created = entries.length
    ? await Transcript.insertMany(
        entries.map((entry) => ({ ...entry, session: session._id })),
      )
    : [];

  if (!session.startTime) {
    // The transcript is saved when the call ends, so back-date the start by the
    // call length the browser measured (practice minutes depend on it).
    session.startTime = durationSec > 0 ? new Date(Date.now() - durationSec * 1000) : new Date();
  }
  if (session.status === SESSION_STATUS.CREATED) {
    session.status = SESSION_STATUS.IN_PROGRESS;
  }
  const clientTurns = normalizeClientTurns(turns);
  if (clientTurns.length && session.replay?.source !== REPLAY_SOURCES.VAPI) {
    session.replay = {
      source: REPLAY_SOURCES.CLIENT,
      durationSec: timelineDuration(clientTurns, durationSec),
      turns: clientTurns,
      capturedAt: new Date(),
    };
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
  // Copy the recording + exact timestamps from VAPI before its history window closes.
  if (session.vapiCallId) replayService.captureAfterCall(session._id);

  return session;
};

/** Delete a session and everything that belongs to it. */
export const deleteSession = async (userId, sessionId) => {
  const session = await findOwnedSession(userId, sessionId);
  await Promise.all([
    Transcript.deleteMany({ session: session._id }),
    ReportCard.deleteMany({ session: session._id }),
    CodeSubmission.deleteMany({ session: session._id }),
  ]);
  await session.deleteOne();
  return { id: String(session._id) };
};

export const submitCode = async (userId, sessionId, payload) => {
  const session = await findOwnedSession(userId, sessionId);
  return codeService.evaluateCode(session._id, payload);
};
