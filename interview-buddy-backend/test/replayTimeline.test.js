// Unit tests for the session replay timeline builders (pure). Run: npm test

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  estimateTurnsFromTranscript,
  mergeSameSpeaker,
  normalizeClientTurns,
  timelineDuration,
  turnsFromVapiMessages,
} from "../src/utils/replayTimeline.js";

test("turnsFromVapiMessages maps bot/user, drops system + tool messages, uses real timings", () => {
  const base = 1_700_000_000_000;
  const turns = turnsFromVapiMessages([
    { role: "system", message: "You are an interviewer", secondsFromStart: 0 },
    { role: "bot", message: "Tell me about yourself.", time: base, endTime: base + 2500, secondsFromStart: 0.4 },
    { role: "user", message: "I am a CS student.", time: base + 4000, endTime: base + 7000, secondsFromStart: 4.4 },
    { role: "tool_calls", message: "", secondsFromStart: 8 },
  ]);

  assert.deepEqual(turns, [
    { role: "assistant", text: "Tell me about yourself.", startSec: 0.4, endSec: 2.9 },
    { role: "user", text: "I am a CS student.", startSec: 4.4, endSec: 7.4 },
  ]);
});

test("turnsFromVapiMessages merges split segments from the same speaker", () => {
  const turns = turnsFromVapiMessages([
    { role: "user", message: "First part", time: 0, endTime: 1000, secondsFromStart: 5 },
    { role: "user", message: "second part", time: 1500, endTime: 3000, secondsFromStart: 6.5 },
  ]);
  assert.equal(turns.length, 1);
  assert.equal(turns[0].text, "First part second part");
  assert.equal(turns[0].startSec, 5);
  assert.equal(turns[0].endSec, 8);
});

test("turnsFromVapiMessages ignores messages without an offset and handles empty input", () => {
  assert.deepEqual(turnsFromVapiMessages(undefined), []);
  assert.deepEqual(turnsFromVapiMessages([{ role: "bot", message: "Hi" }]), []);
});

test("normalizeClientTurns sorts, trims, clamps and drops unknown roles", () => {
  const turns = normalizeClientTurns([
    { role: "user", text: "  answer ", startSec: 6, endSec: 4 },
    { role: "assistant", text: "question", startSec: -2, endSec: 3 },
    { role: "narrator", text: "ignored", startSec: 1, endSec: 2 },
    { role: "user", text: "   ", startSec: 9, endSec: 10 },
  ]);
  assert.deepEqual(turns, [
    { role: "assistant", text: "question", startSec: 0, endSec: 3 },
    { role: "user", text: "answer", startSec: 6, endSec: 6 },
  ]);
});

test("estimateTurnsFromTranscript lays turns out in order without overlap", () => {
  const turns = estimateTurnsFromTranscript([
    { question: "What is normalization?", answerText: "It removes redundancy from tables.", durationSec: 6 },
    { question: "Explain ACID.", answerText: "" },
  ]);

  assert.deepEqual(
    turns.map((t) => t.role),
    ["assistant", "user", "assistant"],
  );
  for (let i = 1; i < turns.length; i += 1) {
    assert.ok(turns[i].startSec >= turns[i - 1].endSec, "turns must not overlap");
  }
  // The measured answer duration is used when present.
  assert.equal(Math.round((turns[1].endSec - turns[1].startSec) * 10) / 10, 6);
});

test("mergeSameSpeaker does not mutate its input", () => {
  const input = [
    { role: "user", text: "a", startSec: 0, endSec: 1 },
    { role: "user", text: "b", startSec: 1, endSec: 2 },
  ];
  mergeSameSpeaker(input);
  assert.equal(input[0].text, "a");
});

test("timelineDuration prefers the longer of the call duration and the last turn", () => {
  const turns = [{ role: "user", text: "x", startSec: 0, endSec: 12.3 }];
  assert.equal(timelineDuration(turns, 0), 12.3);
  assert.equal(timelineDuration(turns, 30), 30);
  assert.equal(timelineDuration([], null), 0);
});
