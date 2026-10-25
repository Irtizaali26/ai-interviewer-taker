// Client for the FastAPI model service (fine-tuned FLAN-T5 + Python scoring engine).
// Every call is failure-tolerant: on timeout / connection error it logs and
// returns null, and callers fall back (GPT-4o questions, JS scorer). The
// interview flow must never break because the model service is down.

import axios from "axios";
import { config } from "../config/env.js";

const http = axios.create({
  baseURL: config.modelService.url,
  timeout: config.modelService.timeoutMs,
  headers: config.modelService.apiKey ? { "X-API-Key": config.modelService.apiKey } : {},
});

const safe = async (label, fn) => {
  try {
    return await fn();
  } catch (err) {
    const reason = err.response?.data?.detail || err.code || err.message;
    console.warn(`[model-service] ${label} failed (${reason}) — using fallback.`);
    return null;
  }
};

/** Service + model status, or null if unreachable. */
export const getHealth = () =>
  safe("health", async () => (await http.get("/health", { timeout: 3000 })).data);

/**
 * Plan interview questions for a subject-model type.
 * @returns {Promise<{questions: object[], source: string, modelState: string} | null>}
 */
export const planQuestions = ({ subject, difficulty, count }) =>
  safe("questions", async () => {
    const { data } = await http.post("/questions", { subject, difficulty, count });
    return data;
  });

/**
 * Score an interview transcript.
 * @param {{subject: string, items: {question: string, answer: string, duration_sec?: number}[], candidateIds?: string[]}} payload
 */
export const scoreTranscript = ({ subject, items, candidateIds = [] }) =>
  safe("score", async () => {
    const { data } = await http.post("/score", {
      subject,
      items,
      candidate_ids: candidateIds,
    });
    return data;
  });
