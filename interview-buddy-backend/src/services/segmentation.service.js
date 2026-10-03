// Splits a finished interview's transcript into clean question/answer pairs
// before scoring. Gemini labels turns BY NUMBER (fixed schema, temperature 0);
// code validates the labels and rebuilds every question/answer from the
// original text. If Gemini is unavailable or its labels fail validation, a
// deterministic code fallback is used, so scoring never depends on Gemini.

import { SEGMENTATION_METHODS } from "../constants/index.js";
import { buildSegmentationPrompt } from "../utils/segmentationPrompt.js";
import {
  assemblePairs,
  hashTurns,
  segmentByPlanMarkers,
  segmentByRules,
  toTurns,
  validateLabels,
} from "../utils/transcriptSegmentation.js";
import { generateJson, isGeminiConfigured } from "./gemini.service.js";

const GEMINI_TIMEOUT_MS = 20000;
// One repair round: if the first labels fail validation, Gemini is shown the
// exact problem and asked once more before falling back to code.
const MAX_GEMINI_ATTEMPTS = 2;

/** Ask Gemini for labels; returns validated pairs or the reason it could not. */
const labelWithGemini = async ({ type, turns, plan }) => {
  const { system, prompt, schema } = buildSegmentationPrompt({ type, turns, plan });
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
      const check = validateLabels(data, { turns, planSize: plan.length });
      if (check.ok) return { pairs: check.pairs, labels: data, model };
      reason = `invalid labels (${check.reason})`;
    } catch (err) {
      // Transport/availability failures are not fixed by repeating the prompt.
      return { reason: err.message };
    }
  }
  return { reason };
};

/**
 * @param {{ type: string, transcript: object[], plan?: object[], previous?: object }} input
 *   transcript: saved Transcript entries; plan: the session's questionPlan
 *   (empty for open interviews); previous: the segmentation stored on an
 *   earlier report for this session, reused on re-score when still valid.
 * @returns {Promise<{ items: object[], segmentation: object }>}
 */
export const segmentTranscript = async ({ type, transcript, plan = [], previous }) => {
  const turns = toTurns(transcript);
  const turnsHash = hashTurns(turns);
  const hasPlan = plan.length > 0;
  const fallbackMethod = hasPlan ? SEGMENTATION_METHODS.PLAN_MARKERS : SEGMENTATION_METHODS.RULES;

  const result = (pairs, segmentation) => ({
    items: assemblePairs(pairs, { turns, plan }),
    segmentation: { ...segmentation, turnsHash },
  });

  if (!turns.length) return result([], { method: fallbackMethod });

  // Re-score of the same transcript: reuse Gemini's earlier labels so the
  // report does not change between runs.
  if (previous?.method === SEGMENTATION_METHODS.GEMINI && previous.turnsHash === turnsHash) {
    const check = validateLabels(previous.labels, { turns, planSize: plan.length });
    if (check.ok) {
      return result(check.pairs, { method: SEGMENTATION_METHODS.GEMINI, labels: previous.labels, model: previous.model });
    }
  }

  let reason = "GEMINI_API_KEY is not set";
  if (isGeminiConfigured()) {
    const gemini = await labelWithGemini({ type, turns, plan });
    if (gemini.pairs) {
      return result(gemini.pairs, { method: SEGMENTATION_METHODS.GEMINI, labels: gemini.labels, model: gemini.model });
    }
    reason = gemini.reason;
  }

  console.warn(`[segmentation] ${fallbackMethod} fallback used — ${reason}`);
  const pairs = hasPlan ? segmentByPlanMarkers(turns, plan) : segmentByRules(turns);
  return result(pairs, { method: fallbackMethod, fallbackReason: reason });
};
