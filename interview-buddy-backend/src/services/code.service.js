// Live coding evaluation (Module 4, FR-6). Gemini reviews the submission when
// GEMINI_API_KEY is set; otherwise a static checker gives basic feedback so
// the coding panel still works in development.

import { config } from "../config/env.js";
import { CodeSubmission } from "../models/index.js";
import { generateJson } from "./gemini.service.js";

const LANGUAGE_NAMES = { python: "Python", java: "Java", cpp: "C++", javascript: "JavaScript" };

const REVIEW_SYSTEM_PROMPT =
  "You are a senior engineer reviewing a candidate's interview code. Evaluate logic/correctness, " +
  "syntax, readability and efficiency. Reply as JSON: " +
  '{"score": <0-100 integer>, "feedback": "<4-6 short sentences, spoken-friendly>"}.';

const REVIEW_SCHEMA = {
  type: "OBJECT",
  properties: {
    score: { type: "INTEGER" },
    feedback: { type: "STRING" },
  },
  required: ["score", "feedback"],
  propertyOrdering: ["score", "feedback"],
};

const reviewWithGemini = async ({ code, language, question }) => {
  const { data: parsed } = await generateJson({
    system: REVIEW_SYSTEM_PROMPT,
    prompt: `Question: ${question || "(not specified)"}\nLanguage: ${LANGUAGE_NAMES[language]}\n\nCode:\n${code}`,
    schema: REVIEW_SCHEMA,
    temperature: 0.2,
  });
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
      console.warn(`[code-review] Gemini review failed (${err.message}) — static check used.`);
    }
  }
  review ??= staticReview({ code, language });

  return CodeSubmission.create({ session: sessionId, code, language, question, ...review });
};
