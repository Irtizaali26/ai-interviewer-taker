// Progress tracking (Module 6): loads every session the user owns with its
// report card and hands them to the pure analytics in utils/progressStats.js.

import { InterviewSession, ReportCard, Transcript } from "../models/index.js";
import { computeProgress } from "../utils/progressStats.js";

export const getProgress = async (userId) => {
  const sessions = await InterviewSession.find({ user: userId })
    .select("type status createdAt startTime endTime replay.durationSec")
    .lean();
  const ids = sessions.map((s) => s._id);

  const [reports, answerTime] = await Promise.all([
    ReportCard.find({ session: { $in: ids } })
      .select("session overallScore relevanceScore keywordScore fluencyScore weakAreas strengths")
      .lean(),
    // Measured answering time — the only duration older sessions have.
    Transcript.aggregate([
      { $match: { session: { $in: ids } } },
      { $group: { _id: "$session", seconds: { $sum: { $ifNull: ["$durationSec", 0] } } } },
    ]),
  ]);
  const reportBySession = new Map(reports.map((r) => [String(r.session), r]));
  const answerSecBySession = new Map(answerTime.map((a) => [String(a._id), a.seconds]));

  return computeProgress(
    sessions.map((s) => ({
      ...s,
      callSec: s.replay?.durationSec ?? null,
      answerSec: answerSecBySession.get(String(s._id)) ?? 0,
      report: reportBySession.get(String(s._id)) ?? null,
    })),
  );
};
