// Pure progress analytics for the dashboard (Module 6). Input: the user's
// sessions with their report (or null); output: totals, a score timeline,
// per-type trends, sub-score averages, recurring weak areas / strengths and
// weekly activity. `now` is injected so results are deterministic in tests.

import { SESSION_STATUS } from "../constants/index.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVITY_WEEKS = 8;
const TOP_TAGS = 6;
// How many sessions at each end of the timeline are compared for "improvement".
const IMPROVEMENT_WINDOW = 3;

const avg = (values) =>
  values.length ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : null;

const dayKey = (date) => {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

/** Consecutive days with practice, counting back from today (or yesterday). */
export const practiceStreak = (dates, now) => {
  const days = new Set(dates.map(dayKey));
  let cursor = dayKey(now);
  if (!days.has(cursor)) cursor -= DAY_MS; // today not practised yet keeps yesterday's streak
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= DAY_MS;
  }
  return streak;
};

const topTags = (lists) => {
  const counts = new Map();
  for (const list of lists) {
    for (const raw of list ?? []) {
      const label = raw.trim();
      if (!label) continue;
      const key = label.toLowerCase();
      const entry = counts.get(key) ?? { label, count: 0 };
      entry.count += 1;
      counts.set(key, entry);
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, TOP_TAGS);
};

/**
 * Best available length of a session, in minutes: the recorded call length,
 * else the start→end span, never less than the measured answering time.
 */
export const sessionMinutes = (s) => {
  const span =
    s.startTime && s.endTime ? Math.max(0, (new Date(s.endTime) - new Date(s.startTime)) / 1000) : 0;
  const seconds = Math.max(s.callSec > 0 ? s.callSec : span, s.answerSec ?? 0);
  return seconds / 60;
};

/**
 * @param {{_id: any, type: string, status: string, createdAt: Date, startTime?: Date, endTime?: Date,
 *          callSec?: number|null, answerSec?: number,
 *          report: {overallScore: number, relevanceScore: number, keywordScore: number, fluencyScore: number,
 *                   weakAreas?: string[], strengths?: string[]} | null}[]} sessions
 * @param {Date} [now]
 */
export const computeProgress = (sessions, now = new Date()) => {
  const ordered = [...sessions].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const scored = ordered.filter((s) => typeof s.report?.overallScore === "number");

  const timeline = scored.map((s) => ({
    sessionId: String(s._id),
    date: new Date(s.createdAt).toISOString(),
    type: s.type,
    overall: s.report.overallScore,
    relevance: s.report.relevanceScore ?? null,
    keyword: s.report.keywordScore ?? null,
    fluency: s.report.fluencyScore ?? null,
  }));

  const overall = timeline.map((t) => t.overall);
  // Non-overlapping windows: first w vs last w scored sessions.
  const window = Math.min(IMPROVEMENT_WINDOW, Math.floor(overall.length / 2));
  const improvement = window > 0 ? avg(overall.slice(-window)) - avg(overall.slice(0, window)) : null;

  const byTypeMap = new Map();
  for (const point of timeline) {
    const list = byTypeMap.get(point.type) ?? [];
    list.push(point.overall);
    byTypeMap.set(point.type, list);
  }
  const byType = [...byTypeMap.entries()]
    .map(([type, scores]) => ({
      type,
      count: scores.length,
      average: avg(scores),
      best: Math.max(...scores),
      latest: scores[scores.length - 1],
      change: scores.length >= 2 ? scores[scores.length - 1] - scores[0] : null,
    }))
    .sort((a, b) => b.count - a.count);

  const weekAgo = now.getTime() - 7 * DAY_MS;
  const nowDay = dayKey(now);
  const activity = Array.from({ length: ACTIVITY_WEEKS }, (_, i) => {
    const end = nowDay + DAY_MS - (ACTIVITY_WEEKS - 1 - i) * 7 * DAY_MS;
    const start = end - 7 * DAY_MS;
    return {
      weekStart: new Date(start).toISOString(),
      count: ordered.filter((s) => {
        const t = new Date(s.createdAt).getTime();
        return t >= start && t < end;
      }).length,
    };
  });

  return {
    totals: {
      sessions: ordered.length,
      completed: ordered.filter((s) => s.status === SESSION_STATUS.COMPLETED).length,
      interrupted: ordered.filter((s) => s.status === SESSION_STATUS.INTERRUPTED).length,
      scored: scored.length,
      averageScore: avg(overall),
      bestScore: overall.length ? Math.max(...overall) : null,
      latestScore: overall.length ? overall[overall.length - 1] : null,
      improvement,
      practiceMinutes: Math.round(ordered.reduce((sum, s) => sum + sessionMinutes(s), 0)),
      thisWeek: ordered.filter((s) => new Date(s.createdAt).getTime() >= weekAgo).length,
      streakDays: practiceStreak(ordered.map((s) => s.createdAt), now),
    },
    timeline,
    byType,
    subScores: {
      relevance: avg(timeline.map((t) => t.relevance).filter((v) => typeof v === "number")),
      keyword: avg(timeline.map((t) => t.keyword).filter((v) => typeof v === "number")),
      fluency: avg(timeline.map((t) => t.fluency).filter((v) => typeof v === "number")),
    },
    weakAreas: topTags(scored.map((s) => s.report.weakAreas)),
    strengths: topTags(scored.map((s) => s.report.strengths)),
    activity,
  };
};
