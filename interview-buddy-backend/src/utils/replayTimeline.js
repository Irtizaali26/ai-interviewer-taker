// Pure helpers that build a session's replay timeline — a list of spoken turns
// { role, text, startSec, endSec } in seconds from the call start. Three
// sources, best first: the VAPI call artifact (exact timestamps + recording),
// turn timings captured in the browser, or an estimate from the saved
// question/answer transcript (older sessions recorded before replay existed).

import { TRANSCRIPT_ROLES } from "../constants/index.js";

// Average speaking pace used when only text is known (~150 words per minute).
const WORDS_PER_SECOND = 2.5;
const MIN_TURN_SEC = 1.5;
const GAP_SEC = 0.8;

const round = (n) => Math.round(n * 10) / 10;

const wordCount = (text) => text.trim().split(/\s+/).filter(Boolean).length;

export const estimateSpeechSec = (text) => Math.max(MIN_TURN_SEC, wordCount(text) / WORDS_PER_SECOND);

const VAPI_ROLE = {
  bot: TRANSCRIPT_ROLES.ASSISTANT,
  assistant: TRANSCRIPT_ROLES.ASSISTANT,
  user: TRANSCRIPT_ROLES.USER,
};

/**
 * Merge back-to-back turns by the same speaker — the transcriber often splits
 * one continuous answer into several final segments.
 */
export const mergeSameSpeaker = (turns) => {
  const merged = [];
  for (const turn of turns) {
    const last = merged[merged.length - 1];
    if (last && last.role === turn.role) {
      last.text = `${last.text} ${turn.text}`.trim();
      last.endSec = Math.max(last.endSec, turn.endSec);
    } else {
      merged.push({ ...turn });
    }
  }
  return merged;
};

/**
 * VAPI `artifact.messages` → timeline turns. System prompts and tool calls are
 * dropped; `time`/`endTime` are epoch ms, `secondsFromStart` is the offset.
 * @param {{role: string, message?: string, time?: number, endTime?: number, secondsFromStart?: number, duration?: number}[]} messages
 */
export const turnsFromVapiMessages = (messages = []) => {
  const turns = [];
  for (const m of messages) {
    const role = VAPI_ROLE[m.role];
    const text = m.message?.trim();
    if (!role || !text || typeof m.secondsFromStart !== "number") continue;

    const startSec = Math.max(0, m.secondsFromStart);
    const spoken =
      typeof m.time === "number" && typeof m.endTime === "number" && m.endTime > m.time
        ? (m.endTime - m.time) / 1000
        : estimateSpeechSec(text);
    turns.push({ role, text, startSec: round(startSec), endSec: round(startSec + spoken) });
  }
  turns.sort((a, b) => a.startSec - b.startSec);
  return mergeSameSpeaker(turns);
};

/** Validate + order turns captured by the browser (already in seconds). */
export const normalizeClientTurns = (turns = []) =>
  mergeSameSpeaker(
    turns
      .filter((t) => t.text?.trim() && Object.values(TRANSCRIPT_ROLES).includes(t.role))
      .map((t) => {
        const startSec = Math.max(0, t.startSec);
        return {
          role: t.role,
          text: t.text.trim(),
          startSec: round(startSec),
          endSec: round(Math.max(startSec, t.endSec)),
        };
      })
      .sort((a, b) => a.startSec - b.startSec),
  );

/**
 * Rebuild an approximate timeline from saved question/answer pairs. Answer
 * length uses the measured durationSec when the session has it.
 * @param {{question: string, answerText?: string, durationSec?: number}[]} pairs - ordered
 */
export const estimateTurnsFromTranscript = (pairs = []) => {
  const turns = [];
  let clock = 0;
  for (const pair of pairs) {
    const question = pair.question?.trim();
    if (question) {
      const end = clock + estimateSpeechSec(question);
      turns.push({ role: TRANSCRIPT_ROLES.ASSISTANT, text: question, startSec: round(clock), endSec: round(end) });
      clock = end + GAP_SEC;
    }
    const answer = pair.answerText?.trim();
    if (answer) {
      const spoken = pair.durationSec > 0 ? pair.durationSec : estimateSpeechSec(answer);
      const end = clock + spoken;
      turns.push({ role: TRANSCRIPT_ROLES.USER, text: answer, startSec: round(clock), endSec: round(end) });
      clock = end + GAP_SEC;
    }
  }
  return turns;
};

/** Timeline length: the explicit call duration when known, else the last turn's end. */
export const timelineDuration = (turns, durationSec) => {
  const lastEnd = turns.reduce((max, t) => Math.max(max, t.endSec), 0);
  return round(Math.max(lastEnd, durationSec > 0 ? durationSec : 0));
};
