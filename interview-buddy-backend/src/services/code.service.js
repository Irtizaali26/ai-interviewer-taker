// Live coding evaluation (Module 4, FR-6). Gemini reviews the submission when
// GEMINI_API_KEY is set; otherwise a static checker gives basic feedback so
// the coding panel still works in development.

import axios from "axios";
import { config } from "../config/env.js";
import { CodeSubmission } from "../models/index.js";

const LANGUAGE_NAMES = { python: "Python", java: "Java", cpp: "C++", javascript: "JavaScript" };

// Gemini sheds load per model (503/429) and retires old ones (404), so try the
// configured model first, then other Flash models, before giving up.
const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3-flash-preview", "gemini-3.5-flash-lite"];
const RETRYABLE = [404, 429, 500, 503];

const generateWithFallback = async (body) => {
  const models = [...new Set([config.gemini.model, ...FALLBACK_MODELS])];
  let lastErr;
  for (const model of models) {
    try {
      return await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        body,
        { headers: { "x-goog-api-key": config.gemini.apiKey }, timeout: 30000 },
      );
    } catch (err) {
      lastErr = err;
      if (!RETRYABLE.includes(err.response?.status)) throw err;
    }
  }
  throw lastErr;
};

const reviewWithGemini = async ({ code, language, question }) => {
  const { data } = await generateWithFallback({
    systemInstruction: {
      parts: [
        {
          text:
            "You are a senior engineer reviewing a candidate's interview code. Evaluate logic/correctness, " +
            "syntax, readability and efficiency. Reply as JSON: " +
            '{"score": <0-100 integer>, "feedback": "<4-6 short sentences, spoken-friendly>"}.',
        },
      ],
    },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Question: ${question || "(not specified)"}
Language: ${LANGUAGE_NAMES[language]}

Code:
${code}`,
          },
        ],
      },
    ],
    generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
  });
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  const parsed = JSON.parse(text);
  return {
    score: Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0))),
    feedback: String(parsed.feedback || "").trim(),
    reviewer: "gemini",
  };
};

const BRACKETS = { "(": ")", "[": "]", "{": "}" };

// Offline checker: structural sanity checks only — never claims correctness.
export const staticReview = ({ code, language }) => {
  const notes = [];
  let score = 70;

  const stack = [];
  let balanced = true;
  for (const ch of code.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, "")) {
    if (BRACKETS[ch]) stack.push(BRACKETS[ch]);
    else if (Object.values(BRACKETS).includes(ch) && stack.pop() !== ch) balanced = false;
  }
  if (!balanced || stack.length) {
    notes.push("Brackets or parentheses look unbalanced — check for a syntax error.");
    score -= 25;
  }

  const lines = code.split("\n").filter((l) => l.trim());
  if (lines.length < 3) {
    notes.push("The solution is very short; make sure it handles the full problem.");
    score -= 10;
  }
  if (language === "python" && /\bdef\b/.test(code) === false && lines.length > 6) {
    notes.push("Consider wrapping the logic in a function for readability and testing.");
    score -= 5;
  }
  if (/(TODO|FIXME)/.test(code)) {
    notes.push("There are TODO/FIXME markers — the solution may be incomplete.");
    score -= 10;
  }
  const hasComments = /(#|\/\/|\/\*)/.test(code);
  if (!hasComments && lines.length > 12) notes.push("A few comments would make longer code easier to follow.");
  const shortNames = (code.match(/\b(?:let|var|const|int|def)\s+([a-z])\b/g) || []).length;
  if (shortNames > 3) notes.push("Use more descriptive variable names.");

  if (!notes.length) notes.push("Code structure looks sound.");
  notes.push(
    "Note: this is an offline structural check. Set GEMINI_API_KEY on the backend for a full Gemini review of logic and correctness.",
  );
  return { score: Math.max(0, score), feedback: notes.join(" "), reviewer: "static" };
};

export const evaluateCode = async (sessionId, { code, language, question }) => {
  let review;
  if (config.gemini.apiKey) {
    try {
      review = await reviewWithGemini({ code, language, question });
    } catch (err) {
      console.warn(`[code-review] Gemini review failed (${err.response?.status || err.message}) — static check used.`);
    }
  }
  review ??= staticReview({ code, language });

  return CodeSubmission.create({ session: sessionId, code, language, question, ...review });
};
