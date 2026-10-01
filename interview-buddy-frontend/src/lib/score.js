import { SCORE_THRESHOLDS } from "@/config/constants"

/** Score band per ui-tokens.md: strong 80–100, good 60–79, weak below 60. */
export const scoreBand = (score) =>
  score >= SCORE_THRESHOLDS.STRONG ? "strong" : score >= SCORE_THRESHOLDS.GOOD ? "good" : "weak"

export const SCORE_TEXT = {
  strong: "text-score-strong",
  good: "text-score-good",
  weak: "text-score-weak",
}

export const SCORE_BG = {
  strong: "bg-score-strong",
  good: "bg-score-good",
  weak: "bg-score-weak",
}

export const SCORE_STROKE = {
  strong: "stroke-score-strong",
  good: "stroke-score-good",
  weak: "stroke-score-weak",
}

export const scoreLabel = (score) =>
  score >= SCORE_THRESHOLDS.STRONG ? "Strong" : score >= SCORE_THRESHOLDS.GOOD ? "Good" : "Needs work"
