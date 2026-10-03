// Shared Gemini client (REST via axios). Every Gemini call in the backend goes
// through generateJson(): structured JSON output, a model fallback chain, and a
// single error type so callers can degrade gracefully to their own fallbacks.

import axios from "axios";
import { config } from "../config/env.js";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

// Gemini sheds load per model (503/429) and retires old models (404), so the
// configured model is tried first, then these, before giving up.
const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3-flash-preview", "gemini-3.5-flash-lite"];
const RETRYABLE_STATUS = [404, 429, 500, 502, 503, 504];
const RETRYABLE_NETWORK = ["ECONNABORTED", "ETIMEDOUT", "ECONNRESET", "EAI_AGAIN", "ERR_NETWORK"];

export class GeminiError extends Error {
  /**
   * @param {string} message
   * @param {{ status?: number, retryable?: boolean }} [meta]
   */
  constructor(message, { status, retryable = false } = {}) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
    this.retryable = retryable;
  }
}

export const isGeminiConfigured = () => Boolean(config.gemini.apiKey);

/** Turns one generateContent response into parsed JSON, or throws GeminiError. */
const parseJsonResponse = (data) => {
  const blocked = data.promptFeedback?.blockReason;
  if (blocked) throw new GeminiError(`prompt blocked (${blocked})`);

  const candidate = data.candidates?.[0];
  if (!candidate) throw new GeminiError("no candidate returned", { retryable: true });
  if (candidate.finishReason && candidate.finishReason !== "STOP") {
    throw new GeminiError(`generation stopped early (${candidate.finishReason})`, { retryable: true });
  }

  const text = candidate.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try {
    return JSON.parse(text);
  } catch {
    throw new GeminiError("response was not valid JSON", { retryable: true });
  }
};

const toGeminiError = (err) => {
  if (err instanceof GeminiError) return err;
  const status = err.response?.status;
  const retryable = RETRYABLE_STATUS.includes(status) || RETRYABLE_NETWORK.includes(err.code);
  const reason = err.response?.data?.error?.message || err.code || err.message;
  return new GeminiError(`request failed (${status ?? "network"}: ${reason})`, { status, retryable });
};

/**
 * Ask Gemini for JSON that conforms to `schema`. Tries each model in the
 * fallback chain on transient failures (overload, quota, timeout, bad JSON).
 *
 * @param {{ system: string, prompt: string, schema?: object, temperature?: number, timeoutMs?: number }} args
 * @returns {Promise<{ data: object, model: string }>}
 * @throws {GeminiError} when Gemini is not configured or every model failed
 */
export const generateJson = async ({ system, prompt, schema, temperature = 0, timeoutMs = 30000 }) => {
  if (!isGeminiConfigured()) throw new GeminiError("GEMINI_API_KEY is not set");

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature,
      // Greedy decoding: with temperature 0 this makes repeated calls as
      // deterministic as the API allows.
      ...(temperature === 0 ? { topK: 1 } : {}),
      candidateCount: 1,
      responseMimeType: "application/json",
      ...(schema ? { responseSchema: schema } : {}),
    },
  };

  const models = [...new Set([config.gemini.model, ...FALLBACK_MODELS])];
  let lastError;
  for (const model of models) {
    try {
      const { data } = await axios.post(`${API_BASE}/${model}:generateContent`, body, {
        headers: { "x-goog-api-key": config.gemini.apiKey },
        timeout: timeoutMs,
      });
      return { data: parseJsonResponse(data), model };
    } catch (err) {
      lastError = toGeminiError(err);
      if (!lastError.retryable) throw lastError;
    }
  }
  throw lastError;
};
