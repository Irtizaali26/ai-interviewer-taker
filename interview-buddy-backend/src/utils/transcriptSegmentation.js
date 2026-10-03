// Transcript segmentation helpers (pure, no I/O). Turns a saved transcript into
// clean question/answer pairs for scoring: follow-ups are folded into their
// question, and greetings, goodbyes and filler never become "questions".
//
// Pair shape used throughout (turn indexes are 0-based):
//   { plannedIndex?: number, questionTurns: number[], followUpTurns: number[], answerTurns: number[] }

import { createHash } from "node:crypto";

import { contentStems, tokens } from "./textScoring.js";

export const TURN_ROLES = { INTERVIEWER: "interviewer", CANDIDATE: "candidate" };

// Share of a reference question's key words a turn must contain to count as
// asking it (tolerates small rewordings by the voice interviewer).
const MATCH_THRESHOLD = 0.6;
// A candidate turn longer than this is a real attempt at an answer, so labels
// that ignore it are rejected rather than silently dropping the answer.
const MAX_IGNORED_CANDIDATE_WORDS = 20;

const FILLER_PATTERN =
  /\b(repeat|say (that|it) again|didn'?t (catch|hear|get) (that|it|you)|come again|pardon|one (second|sec|moment|minute)|give me a (second|sec|moment|minute)|let me think|hold on|(can|could|are) you (able to )?hear me|are you there|i'?m ready)\b/i;
const ACK_WORDS = new Set([
  "ok", "okay", "yes", "yeah", "yep", "sure", "right", "alright", "hmm", "um", "uh", "hello", "hi",
  "thanks", "thank", "you", "no", "nope", "ready", "great", "fine", "cool", "got", "it", "sorry",
]);
const QUESTION_CUE =
  /\b(explain|describe|tell me|walk me through|talk (me )?about|give me an example|how would you|what would you|why would you|can you|could you)\b/i;

const sortAsc = (list) => [...list].sort((a, b) => a - b);

/** Candidate chatter with no answer content ("can you repeat that?", "okay", "one second"). */
export const isFiller = (text) => {
  const words = tokens(text);
  if (!words.length) return true;
  if (words.every((w) => ACK_WORDS.has(w))) return true;
  return words.length <= 12 && FILLER_PATTERN.test(text);
};

/** Whether an interviewer turn actually asks something (vs. "take your time", "goodbye"). */
export const isQuestionLike = (text) => String(text).includes("?") || QUESTION_CUE.test(text);

/** Share (0-1) of `reference`'s key words that also appear in `text`. */
export const coverage = (reference, text) => {
  const ref = new Set(contentStems(reference));
  if (!ref.size) return 0;
  const got = new Set(contentStems(text));
  let hits = 0;
  for (const w of ref) if (got.has(w)) hits += 1;
  return hits / ref.size;
};

/**
 * Saved transcript entries ({ order, question, answerText, durationSec }) back
 * into the alternating turns of the conversation.
 * @returns {{ role: string, text: string, durationSec?: number }[]}
 */
export const toTurns = (entries) => {
  const turns = [];
  for (const entry of [...entries].sort((a, b) => a.order - b.order)) {
    const question = String(entry.question ?? "").trim();
    const answer = String(entry.answerText ?? "").trim();
    if (question) turns.push({ role: TURN_ROLES.INTERVIEWER, text: question });
    if (answer) {
      turns.push({
        role: TURN_ROLES.CANDIDATE,
        text: answer,
        ...(typeof entry.durationSec === "number" ? { durationSec: entry.durationSec } : {}),
      });
    }
  }
  return turns;
};

/** Fingerprint of the conversation, so saved labels are only reused for the same transcript. */
export const hashTurns = (turns) =>
  createHash("sha256")
    .update(JSON.stringify(turns.map((t) => [t.role, t.text])))
    .digest("hex");

/**
 * Strictly checks Gemini's labels against the transcript. Any doubt rejects the
 * whole result so the caller falls back to code — partial trust is never used.
 *
 * @param {object} labels - Gemini output ({ pairs, ignored_turns }, 1-based turn numbers)
 * @param {{ turns: object[], planSize?: number }} ctx
 * @returns {{ ok: true, pairs: object[] } | { ok: false, reason: string }}
 */
export const validateLabels = (labels, { turns, planSize = 0 }) => {
  const fail = (reason) => ({ ok: false, reason });
  if (!labels || !Array.isArray(labels.pairs) || !Array.isArray(labels.ignored_turns)) {
    return fail("output is missing pairs or ignored_turns");
  }

  const used = new Set();
  const claim = (num, field, role) => {
    if (!Number.isInteger(num) || num < 1 || num > turns.length) return `turn ${num} in ${field} does not exist`;
    if (used.has(num)) return `turn ${num} is used more than once`;
    if (role && turns[num - 1].role !== role) return `turn ${num} in ${field} is not a ${role} turn`;
    used.add(num);
    return null;
  };

  const pairs = [];
  const plannedSeen = new Set();
  for (const [i, raw] of labels.pairs.entries()) {
    const fields = [
      ["question_turns", TURN_ROLES.INTERVIEWER],
      ["follow_up_turns", TURN_ROLES.INTERVIEWER],
      ["answer_turns", TURN_ROLES.CANDIDATE],
    ];
    if (!fields.every(([field]) => Array.isArray(raw?.[field]))) return fail(`pair ${i + 1} is malformed`);
    if (!raw.question_turns.length) return fail(`pair ${i + 1} has no question turn`);
    for (const [field, role] of fields) {
      for (const num of raw[field]) {
        const error = claim(num, field, role);
        if (error) return fail(error);
      }
    }

    const pair = {
      questionTurns: sortAsc(raw.question_turns).map((n) => n - 1),
      followUpTurns: sortAsc(raw.follow_up_turns).map((n) => n - 1),
      answerTurns: sortAsc(raw.answer_turns).map((n) => n - 1),
    };
    if (planSize > 0) {
      const planned = raw.planned_question;
      if (!Number.isInteger(planned) || planned < 1 || planned > planSize) {
        return fail(`pair ${i + 1} has an invalid planned_question (${planned})`);
      }
      if (plannedSeen.has(planned)) return fail(`planned question ${planned} appears in more than one pair`);
      plannedSeen.add(planned);
      pair.plannedIndex = planned - 1;
    }
    pairs.push(pair);
  }

  for (const num of labels.ignored_turns) {
    const error = claim(num, "ignored_turns");
    if (error) return fail(error);
    const turn = turns[num - 1];
    if (turn.role === TURN_ROLES.CANDIDATE && tokens(turn.text).length > MAX_IGNORED_CANDIDATE_WORDS) {
      return fail(`candidate turn ${num} contains an answer but was ignored`);
    }
  }

  // An unlabelled interviewer turn is harmless (treated as ignored); an
  // unlabelled candidate turn would silently lose part of an answer.
  const missing = turns.findIndex((t, i) => t.role === TURN_ROLES.CANDIDATE && !used.has(i + 1));
  if (missing !== -1) return fail(`candidate turn ${missing + 1} is missing from the output`);

  // Every turn of a pair must sit between its first question and the next pair's.
  const ordered = [...pairs].sort((a, b) => a.questionTurns[0] - b.questionTurns[0]);
  for (const [i, pair] of ordered.entries()) {
    const start = pair.questionTurns[0];
    const end = ordered[i + 1]?.questionTurns[0] ?? Infinity;
    const all = [...pair.questionTurns, ...pair.followUpTurns, ...pair.answerTurns];
    if (!all.every((t) => t >= start && t < end)) {
      return fail(`pair asked at turn ${start + 1} has turns outside its question window`);
    }
  }

  return { ok: true, pairs: ordered };
};

/**
 * Code fallback for planned interviews: the planned questions are fixed markers.
 * Moves forward only; a repeated question stays on the same pair; any other
 * interviewer turn (follow-up, chatter, goodbye) never starts a new pair.
 */
export const segmentByPlanMarkers = (turns, plan) => {
  const pairs = [];
  let current = null;

  turns.forEach((turn, idx) => {
    if (turn.role === TURN_ROLES.INTERVIEWER) {
      let best = -1;
      let bestCoverage = 0;
      for (let j = current?.plannedIndex ?? 0; j < plan.length; j += 1) {
        const score = coverage(plan[j].question, turn.text);
        if (score > bestCoverage) {
          best = j;
          bestCoverage = score;
        }
      }
      // A turn closer to the current question's planned follow-up is that follow-up.
      const followUp = current ? plan[current.plannedIndex].followUp : "";
      const followUpCoverage = followUp ? coverage(followUp, turn.text) : 0;

      if (bestCoverage >= MATCH_THRESHOLD && bestCoverage > followUpCoverage) {
        if (current?.plannedIndex === best) {
          current.questionTurns.push(idx);
        } else {
          current = { plannedIndex: best, questionTurns: [idx], followUpTurns: [], answerTurns: [] };
          pairs.push(current);
        }
      } else if (current) {
        current.followUpTurns.push(idx);
      }
      return;
    }
    if (current && !isFiller(turn.text)) current.answerTurns.push(idx);
  });

  return pairs;
};

/**
 * Code fallback for open interviews (no plan): each interviewer turn that asks
 * something is a question; repeats of an unanswered question merge into it;
 * trailing unanswered questions (closing remarks) are dropped.
 */
export const segmentByRules = (turns) => {
  const pairs = [];
  let current = null;

  turns.forEach((turn, idx) => {
    if (turn.role === TURN_ROLES.INTERVIEWER) {
      if (!isQuestionLike(turn.text)) return;
      if (current && !current.answerTurns.length) {
        const previous = turns[current.questionTurns[0]].text;
        if (Math.max(coverage(previous, turn.text), coverage(turn.text, previous)) >= MATCH_THRESHOLD) {
          current.questionTurns.push(idx);
          return;
        }
      }
      current = { questionTurns: [idx], followUpTurns: [], answerTurns: [] };
      pairs.push(current);
      return;
    }
    if (current && !isFiller(turn.text)) current.answerTurns.push(idx);
  });

  while (pairs.length && !pairs.at(-1).answerTurns.length) pairs.pop();
  return pairs;
};

/**
 * Builds the scorable items from validated pairs using the ORIGINAL text only.
 * Planned interviews use the question bank's wording (so the scorer finds the
 * right reference answer); open interviews use the interviewer's own words.
 *
 * @returns {{ question: string, answer: string, durationSec?: number, questionId?: string }[]}
 */
export const assemblePairs = (pairs, { turns, plan = [] }) => {
  const hasPlan = plan.length > 0;
  const ordered = [...pairs].sort((a, b) =>
    hasPlan ? a.plannedIndex - b.plannedIndex : a.questionTurns[0] - b.questionTurns[0],
  );

  return ordered.map((pair) => {
    // Pure filler ("okay", "let me think") carries no answer content; dropping
    // it here keeps every path (Gemini or fallback) consistent.
    const answerTurns = pair.answerTurns.map((i) => turns[i]).filter((t) => !isFiller(t.text));
    const answer = answerTurns.map((t) => t.text.trim()).filter(Boolean).join(" ");
    // Pace is only meaningful when every answered turn was timed.
    const timed = answerTurns.length > 0 && answerTurns.every((t) => typeof t.durationSec === "number");
    const durationSec = timed ? answerTurns.reduce((sum, t) => sum + t.durationSec, 0) : undefined;
    const planned = hasPlan ? plan[pair.plannedIndex] : null;

    return {
      question: planned ? planned.question : turns[pair.questionTurns[0]].text.trim(),
      answer,
      ...(durationSec ? { durationSec } : {}),
      ...(planned?.questionId ? { questionId: planned.questionId } : {}),
    };
  });
};
