// Gemini answer grading for open interview types (HR, Python, System Design,
// Web Development), which have no fine-tuned model or reference answers.
// Produces the same report metrics as the Database path. Returns null when
// Gemini cannot grade (not configured, unavailable, or invalid output twice),
// so the caller falls back to the model service's rule-based scoring.

import {
  buildGradingPrompt,
  composeGradedResult,
  hashGradingInput,
  isAnswered,
  validateGrades,
} from "../utils/answerGrading.js";
import { generateJson, isGeminiConfigured } from "./gemini.service.js";

const GEMINI_TIMEOUT_MS = 30000;
// One repair round: rejected grades are sent back with the exact problem.
const MAX_GEMINI_ATTEMPTS = 2;

const requestGrades = async ({ type, difficulty, answered }) => {
  const { system, prompt, schema } = buildGradingPrompt({ type, difficulty, items: answered });
  let reason = "";

  for (let attempt = 1; attempt <= MAX_GEMINI_ATTEMPTS; attempt += 1) {
    const repairNote = reason
      ? `\n\nYOUR PREVIOUS OUTPUT WAS REJECTED: ${reason}. Re-read every rule and return a corrected JSON object.`
      : "";
    try {
      const { data, model } = await generateJson({
        system,
        prompt: prompt + repairNote,
        schema,
        temperature: 0,
        timeoutMs: GEMINI_TIMEOUT_MS,
      });
      const check = validateGrades(data, answered.length);
      if (check.ok) return { grades: check.grades, raw: data, model };
      reason = `invalid grades (${check.reason})`;
    } catch (err) {
      return { reason: err.message };
    }
  }
  return { reason };
};

/**
 * @param {{ type: string, difficulty: string, items: { question: string, answer: string, durationSec?: number }[],
 *           previous?: { inputHash: string, raw: object, model: string } }} input
 *   items: the segmented question/answer pairs; previous: grades stored on an
 *   earlier report, reused on re-score when the input is unchanged.
 * @returns {Promise<{ result: object, grading: object } | null>}
 */
export const gradeAnswers = async ({ type, difficulty, items, previous }) => {
  const answered = items.filter((item) => isAnswered(item.answer));
  // Nothing to judge: the rule-based scorer reports the unanswered questions.
  if (!answered.length) return null;

  const inputHash = hashGradingInput({ type, difficulty, items });

  // Re-score of the same answers: reuse the saved grades so scores never drift.
  if (previous?.inputHash === inputHash) {
    const check = validateGrades(previous.raw, answered.length);
    if (check.ok) {
      return { result: composeGradedResult(items, check.grades), grading: previous };
    }
  }

  if (!isGeminiConfigured()) {
    console.warn("[grading] Gemini grading skipped — GEMINI_API_KEY is not set");
    return null;
  }

  const response = await requestGrades({ type, difficulty, answered });
  if (!response.grades) {
    console.warn(`[grading] Gemini grading failed — rule-based scoring used (${response.reason})`);
    return null;
  }
  return {
    result: composeGradedResult(items, response.grades),
    grading: { model: response.model, inputHash, raw: response.raw },
  };
};
