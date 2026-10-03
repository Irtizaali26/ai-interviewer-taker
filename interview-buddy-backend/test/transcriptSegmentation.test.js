// Unit tests for transcript segmentation (pure helpers). Run: npm test

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  assemblePairs,
  hashTurns,
  isFiller,
  segmentByPlanMarkers,
  segmentByRules,
  toTurns,
  validateLabels,
} from "../src/utils/transcriptSegmentation.js";
import { buildSegmentationPrompt } from "../src/utils/segmentationPrompt.js";

const PLAN = [
  { questionId: "DBMS_0001", question: "What is a primary key?", followUp: "Can a primary key contain NULL values?" },
  { questionId: "DBMS_0002", question: "What is normalization in databases?", followUp: "What problem does 3NF solve?" },
];

// Saved transcript entries, exactly as transcriptMapper produces them: one
// entry per interviewer turn, with the candidate's reply as answerText.
const DB_ENTRIES = [
  { order: 0, question: "Hi, I'm your interviewer. Let's begin. What is a primary key?", answerText: "Can you repeat that?", durationSec: 2 },
  { order: 1, question: "Sure. What is a primary key?", answerText: "It uniquely identifies each row in a table.", durationSec: 6 },
  { order: 2, question: "Can a primary key contain NULL values?", answerText: "No, it cannot be null.", durationSec: 3 },
  { order: 3, question: "Good. What is normalization in databases?", answerText: "Well the weather is fine today. Normalization removes redundancy.", durationSec: 8 },
  { order: 4, question: "Thank you for your time. Goodbye!", answerText: "" },
];

const DB_TURNS = toTurns(DB_ENTRIES);

// Correct labels for DB_TURNS (1-based turn numbers).
const GOOD_DB_LABELS = {
  pairs: [
    { planned_question: 1, question_turns: [1, 3], follow_up_turns: [5], answer_turns: [4, 6] },
    { planned_question: 2, question_turns: [7], follow_up_turns: [], answer_turns: [8] },
  ],
  ignored_turns: [2, 9],
};

test("toTurns rebuilds alternating turns and skips empty answers", () => {
  assert.equal(DB_TURNS.length, 9);
  assert.deepEqual(DB_TURNS.map((t) => t.role[0]).join(""), "icicicici");
  assert.equal(DB_TURNS.at(-1).text, "Thank you for your time. Goodbye!");
  assert.equal(DB_TURNS[3].durationSec, 6);
});

test("hashTurns is stable and changes when the transcript changes", () => {
  assert.equal(hashTurns(DB_TURNS), hashTurns(toTurns(DB_ENTRIES)));
  const edited = DB_TURNS.map((t, i) => (i === 3 ? { ...t, text: "different" } : t));
  assert.notEqual(hashTurns(DB_TURNS), hashTurns(edited));
});

test("isFiller drops chatter but keeps short real answers", () => {
  assert.ok(isFiller("Can you repeat that?"));
  assert.ok(isFiller("Okay, sure."));
  assert.ok(isFiller("Sorry, give me a second."));
  assert.ok(isFiller("Are you able to hear me?"));
  assert.ok(!isFiller("No, it cannot be null."));
  assert.ok(!isFiller("Let me think, an index is a B-tree that keeps keys sorted so lookups are fast."));
});

test("validateLabels accepts correct planned labels", () => {
  const check = validateLabels(GOOD_DB_LABELS, { turns: DB_TURNS, planSize: 2 });
  assert.equal(check.ok, true);
  assert.deepEqual(check.pairs[0], { questionTurns: [0, 2], followUpTurns: [4], answerTurns: [3, 5], plannedIndex: 0 });
});

test("validateLabels rejects every kind of bad output", () => {
  const ctx = { turns: DB_TURNS, planSize: 2 };
  const variant = (mutate) => {
    const labels = structuredClone(GOOD_DB_LABELS);
    mutate(labels);
    return validateLabels(labels, ctx);
  };
  const cases = {
    "missing keys": () => validateLabels({ pairs: [] }, ctx),
    "turn out of range": () => variant((l) => l.ignored_turns.push(42)),
    "turn used twice": () => variant((l) => l.ignored_turns.push(4)),
    "candidate turn as question": () => variant((l) => (l.pairs[1].question_turns = [8])),
    "interviewer turn as answer": () => variant((l) => l.pairs[0].answer_turns.push(5) && l.pairs[0].follow_up_turns.pop()),
    "candidate answer missing": () => variant((l) => (l.pairs[1].answer_turns = [])),
    "long candidate answer ignored": () =>
      validateLabels(
        { pairs: [], ignored_turns: [1, 2] },
        { turns: [{ role: "interviewer", text: "Q?" }, { role: "candidate", text: "word ".repeat(30) }], planSize: 0 },
      ),
    "answer outside its window": () =>
      variant((l) => {
        l.pairs[0].answer_turns = [4];
        l.pairs[1].answer_turns = [6, 8];
      }),
    "planned question out of range": () => variant((l) => (l.pairs[1].planned_question = 3)),
    "planned question used twice": () => variant((l) => (l.pairs[1].planned_question = 1)),
    "non-integer turn": () => variant((l) => (l.pairs[0].answer_turns = [4.5, 6])),
    "empty question_turns": () => variant((l) => (l.pairs[1].question_turns = [])),
  };
  for (const [name, run] of Object.entries(cases)) {
    assert.equal(run().ok, false, `should reject: ${name}`);
  }
});

test("assemblePairs uses bank wording, original answer words and summed durations", () => {
  const { pairs } = validateLabels(GOOD_DB_LABELS, { turns: DB_TURNS, planSize: 2 });
  const items = assemblePairs(pairs, { turns: DB_TURNS, plan: PLAN });
  assert.deepEqual(items, [
    {
      question: "What is a primary key?",
      answer: "It uniquely identifies each row in a table. No, it cannot be null.",
      durationSec: 9,
      questionId: "DBMS_0001",
    },
    {
      question: "What is normalization in databases?",
      answer: "Well the weather is fine today. Normalization removes redundancy.",
      durationSec: 8,
      questionId: "DBMS_0002",
    },
  ]);
});

test("assemblePairs drops pure filler even when labels keep it as an answer", () => {
  const turns = toTurns([
    { order: 0, question: "What is a primary key?", answerText: "Hmm, let me think.", durationSec: 2 },
    { order: 1, question: "Take your time.", answerText: "It uniquely identifies each row.", durationSec: 5 },
    { order: 2, question: "What is normalization in databases?", answerText: "Okay.", durationSec: 1 },
  ]);
  const labels = {
    pairs: [
      { planned_question: 1, question_turns: [1], follow_up_turns: [], answer_turns: [2, 4] },
      { planned_question: 2, question_turns: [5], follow_up_turns: [], answer_turns: [6] },
    ],
    ignored_turns: [3],
  };
  const { pairs } = validateLabels(labels, { turns, planSize: 2 });
  const items = assemblePairs(pairs, { turns, plan: PLAN });
  assert.deepEqual(items[0], { question: "What is a primary key?", answer: "It uniquely identifies each row.", durationSec: 5, questionId: "DBMS_0001" });
  assert.deepEqual(items[1], { question: "What is normalization in databases?", answer: "", questionId: "DBMS_0002" });
});

test("plan-marker fallback: repeats, follow-ups, filler, greeting and goodbye", () => {
  const items = assemblePairs(segmentByPlanMarkers(DB_TURNS, PLAN), { turns: DB_TURNS, plan: PLAN });
  assert.equal(items.length, 2);
  assert.equal(items[0].question, "What is a primary key?");
  assert.equal(items[0].answer, "It uniquely identifies each row in a table. No, it cannot be null.");
  assert.equal(items[1].answer, "Well the weather is fine today. Normalization removes redundancy.");
});

test("plan-marker fallback only scores planned questions that were asked", () => {
  const turns = toTurns([{ order: 0, question: "Let's begin. What is a primary key?", answerText: "A unique row id." }]);
  const items = assemblePairs(segmentByPlanMarkers(turns, PLAN), { turns, plan: PLAN });
  assert.deepEqual(items.map((i) => i.questionId), ["DBMS_0001"]);
});

test("rules fallback: chatter, repeats and closing remarks never become questions", () => {
  const turns = toTurns([
    { order: 0, question: "Hi! Could you tell me about yourself?", answerText: "Sorry, can you repeat?" },
    { order: 1, question: "Sure — could you tell me about yourself?", answerText: "Hmm, let me think." },
    { order: 2, question: "Take your time.", answerText: "I am a CS student who builds web apps with React and Node." },
    { order: 3, question: "Great. Tell me about a conflict you resolved in a team.", answerText: "Our team disagreed on the stack, so I ran a quick spike." },
    { order: 4, question: "Do you have any questions for me?", answerText: "No, thank you." },
    { order: 5, question: "Thanks for your time. Goodbye!", answerText: "" },
  ]);
  const items = assemblePairs(segmentByRules(turns), { turns });
  assert.equal(items.length, 2);
  assert.equal(items[0].question, "Hi! Could you tell me about yourself?");
  assert.equal(items[0].answer, "I am a CS student who builds web apps with React and Node.");
  assert.equal(items[1].answer, "Our team disagreed on the stack, so I ran a quick spike.");
});

test("prompt carries the supporting info and the matching schema", () => {
  const planned = buildSegmentationPrompt({ type: "database", turns: DB_TURNS, plan: PLAN });
  assert.match(planned.prompt, /P1: What is a primary key\?/);
  assert.match(planned.prompt, /planned follow-up \(belongs to P1\): Can a primary key contain NULL values\?/);
  assert.match(planned.prompt, /TOTAL TURNS: 9/);
  assert.match(planned.prompt, /\[9\] INTERVIEWER: Thank you for your time\. Goodbye!/);
  assert.match(planned.system, /PLANNED-QUESTION MODE/);
  assert.ok(planned.schema.properties.pairs.items.properties.planned_question);

  const open = buildSegmentationPrompt({ type: "hr", turns: DB_TURNS });
  assert.match(open.prompt, /INTERVIEW SCOPE: behavioral topics/);
  assert.match(open.system, /OPEN-INTERVIEW MODE/);
  assert.equal(open.schema.properties.pairs.items.properties.planned_question, undefined);
});
