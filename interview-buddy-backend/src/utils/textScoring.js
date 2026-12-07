// Built-in fallback scorer, used only when the Python model service is
// unreachable. Mirrors the service's three sub-scores (relevance, keyword,
// fluency) with simpler word-overlap heuristics so a report card is always
// produced. Pure functions — no I/O.

const STOPWORDS = new Set(
  `a an the and or but if then so of to in on at by for with from as is are was were be been being it its
  this that these those there here which who what when where why how do does did can could should would
  will may might must not no i you he she we they me my your our their them us also just very more most
  much some any each such than too only into about over under all both have has had`.split(/\s+/),
);
const FILLERS = ["um", "uh", "umm", "uhh", "erm", "hmm", "like", "basically", "actually", "literally"];

const clip = (n) => Math.round(Math.max(0, Math.min(100, n)));
export const tokens = (text) => (text || "").toLowerCase().match(/[a-z0-9]+/g) || [];
// Crude suffix stripping so "indexes"/"indexing"/"index" match.
const stem = (w) => w.replace(/(ing|ed|es|s)$/, "");
export const contentStems = (text) => tokens(text).filter((w) => !STOPWORDS.has(w)).map(stem);

export const fluencyScore = (answer, durationSec) => {
  const words = tokens(answer);
  if (!words.length) return 0;
  const fillers = words.filter((w) => FILLERS.includes(w)).length;
  let pace = 85;
  if (durationSec && durationSec >= 3) {
    const wpm = words.length / (durationSec / 60);
    pace = wpm >= 110 && wpm <= 170 ? 100 : Math.max(30, 100 - Math.abs(wpm < 110 ? 110 - wpm : wpm - 170));
  }
  const fillerPart = Math.max(0, 100 - (fillers / words.length) * 500);
  const lengthPart = words.length >= 25 ? 100 : words.length >= 12 ? 70 : words.length >= 5 ? 40 : 15;
  return clip(0.45 * pace + 0.35 * fillerPart + 0.2 * lengthPart);
};

export const scoreItem = ({ question, answer, durationSec }) => {
  const words = tokens(answer);
  if (words.length < 2) {
    return { question, answer: answer || "", relevance: 0, keyword: 0, fluency: 0, overall: 0,
      notes: "No answer was captured for this question." };
  }
  const q = new Set(contentStems(question));
  const a = new Set(contentStems(answer));
  const overlap = [...q].filter((w) => a.has(w)).length / Math.max(1, q.size);
  const depth = Math.min(1, words.length / 60);
  const relevance = clip(100 * (0.5 * Math.min(1, overlap / 0.5) + 0.5 * depth));
  const keyword = clip(Math.min(100, a.size * 4));
  const fluency = fluencyScore(answer, durationSec);
  const overall = clip(0.8 * (0.6 * relevance + 0.4 * keyword) + 0.2 * fluency);
  const notes =
    relevance >= 70
      ? "Relevant and well-developed answer."
      : relevance >= 45
        ? "Partly relevant. Add more specific detail and a concrete example."
        : "The answer drifts from the question or is too short. Address the question directly.";
  return { question, answer, relevance, keyword, fluency, overall, notes };
};

export const scoreSession = (items) => {
  const perQuestion = items.map(scoreItem);
  const answered = perQuestion.filter((p) => p.answer);
  const base = answered.length ? answered : perQuestion;
  const avg = (key, list = base) =>
    list.length ? clip(list.reduce((s, p) => s + p[key], 0) / list.length) : 0;
  const summary = {
    relevanceScore: avg("relevance"),
    keywordScore: avg("keyword"),
    fluencyScore: avg("fluency"),
    overallScore: avg("overall", perQuestion),
  };
  const weakAreas = [];
  if (summary.keywordScore < 50) weakAreas.push("Technical vocabulary / key concepts");
  if (summary.relevanceScore < 50) weakAreas.push("Answer relevance and depth");
  if (summary.fluencyScore < 60) weakAreas.push("Fluency (pace and filler words)");
  if (perQuestion.some((p) => !p.answer)) weakAreas.push("Unanswered questions");
  return { ...summary, perQuestion, weakAreas, strengths: [], modelUsed: false, engine: "fallback" };
};
