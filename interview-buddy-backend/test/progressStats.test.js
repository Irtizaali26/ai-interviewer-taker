// Unit tests for the dashboard progress analytics (pure). Run: npm test

import { test } from "node:test";
import assert from "node:assert/strict";

import { computeProgress, practiceStreak, sessionMinutes } from "../src/utils/progressStats.js";

const NOW = new Date("2026-10-25T12:00:00Z");

const session = (id, daysAgo, type, overall, extra = {}) => ({
  _id: id,
  type,
  status: "completed",
  createdAt: new Date(NOW.getTime() - daysAgo * 86_400_000),
  startTime: new Date(NOW.getTime() - daysAgo * 86_400_000),
  endTime: new Date(NOW.getTime() - daysAgo * 86_400_000 + 10 * 60_000),
  report:
    overall === null
      ? null
      : {
          overallScore: overall,
          relevanceScore: overall,
          keywordScore: overall - 10,
          fluencyScore: overall + 5,
          weakAreas: extra.weak ?? [],
          strengths: extra.strong ?? [],
        },
});

test("empty history returns zeroed totals and empty series", () => {
  const p = computeProgress([], NOW);
  assert.equal(p.totals.sessions, 0);
  assert.equal(p.totals.averageScore, null);
  assert.equal(p.totals.improvement, null);
  assert.deepEqual(p.timeline, []);
  assert.deepEqual(p.byType, []);
  assert.equal(p.activity.length, 8);
  assert.ok(p.activity.every((w) => w.count === 0));
});

test("timeline is chronological and only includes scored sessions", () => {
  const p = computeProgress(
    [session("b", 1, "python", 70), session("a", 5, "hr", 50), session("c", 0, "hr", null)],
    NOW,
  );
  assert.deepEqual(
    p.timeline.map((t) => t.sessionId),
    ["a", "b"],
  );
  assert.equal(p.totals.sessions, 3);
  assert.equal(p.totals.scored, 2);
  assert.equal(p.totals.averageScore, 60);
  assert.equal(p.totals.bestScore, 70);
  assert.equal(p.totals.latestScore, 70);
});

test("improvement compares the first and last scored sessions", () => {
  const p = computeProgress(
    [
      session("1", 6, "hr", 40),
      session("2", 5, "hr", 50),
      session("3", 4, "hr", 60),
      session("4", 3, "hr", 70),
      session("5", 2, "hr", 80),
      session("6", 1, "hr", 90),
    ],
    NOW,
  );
  // last 3 avg 80 − first 3 avg 50
  assert.equal(p.totals.improvement, 30);

  const two = computeProgress([session("1", 2, "hr", 40), session("2", 1, "hr", 65)], NOW);
  assert.equal(two.totals.improvement, 25);
});

test("per-type trends report average, best, latest and change", () => {
  const p = computeProgress(
    [session("1", 3, "python", 50), session("2", 2, "python", 80), session("3", 1, "hr", 60)],
    NOW,
  );
  const python = p.byType.find((t) => t.type === "python");
  assert.deepEqual(python, { type: "python", count: 2, average: 65, best: 80, latest: 80, change: 30 });
  assert.equal(p.byType.find((t) => t.type === "hr").change, null);
});

test("weak areas and strengths are counted case-insensitively across reports", () => {
  const p = computeProgress(
    [
      session("1", 2, "hr", 50, { weak: ["Indexing", "joins"] }),
      session("2", 1, "hr", 55, { weak: ["indexing"], strong: ["Clarity"] }),
    ],
    NOW,
  );
  assert.deepEqual(p.weakAreas[0], { label: "Indexing", count: 2 });
  assert.deepEqual(p.strengths, [{ label: "Clarity", count: 1 }]);
});

test("practice minutes, this-week count and sub-score averages", () => {
  const p = computeProgress([session("1", 10, "hr", 60), session("2", 2, "hr", 80)], NOW);
  assert.equal(p.totals.practiceMinutes, 20);
  assert.equal(p.totals.thisWeek, 1);
  assert.deepEqual(p.subScores, { relevance: 70, keyword: 60, fluency: 75 });
});

test("practiceStreak counts consecutive days back from today or yesterday", () => {
  const day = (n) => new Date(NOW.getTime() - n * 86_400_000);
  assert.equal(practiceStreak([day(0), day(1), day(2), day(4)], NOW), 3);
  assert.equal(practiceStreak([day(1), day(2)], NOW), 2);
  assert.equal(practiceStreak([day(2)], NOW), 0);
  assert.equal(practiceStreak([], NOW), 0);
});

test("sessionMinutes prefers the call length and never undercounts answering time", () => {
  const start = new Date("2026-10-01T10:00:00Z");
  const end = new Date("2026-10-01T10:00:05Z");
  assert.equal(sessionMinutes({ startTime: start, endTime: end, callSec: 300 }), 5);
  assert.equal(sessionMinutes({ startTime: start, endTime: end, answerSec: 120 }), 2);
  assert.equal(sessionMinutes({}), 0);
});
