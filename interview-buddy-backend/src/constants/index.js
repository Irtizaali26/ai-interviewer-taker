// Central enums for the backend. Mirror the frontend's src/config/constants.js.
// Reference these from Mongoose schemas (enum: Object.values(...)) and services —
// never inline the string literals elsewhere.

export const INTERVIEW_TYPES = {
  HR: "hr",
  PYTHON: "python",
  SYSTEM_DESIGN: "system_design",
  WEB_DEVELOPMENT: "web_development",
  DATABASE: "database",
};

// Human-readable names, used in LLM prompts. Mirrors the frontend's INTERVIEW_TYPE_LABELS.
export const INTERVIEW_TYPE_LABELS = {
  [INTERVIEW_TYPES.HR]: "HR / Behavioral",
  [INTERVIEW_TYPES.PYTHON]: "Python",
  [INTERVIEW_TYPES.SYSTEM_DESIGN]: "System Design",
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]: "Web Development",
  [INTERVIEW_TYPES.DATABASE]: "Database (DBMS)",
};

// How a transcript was split into scorable question/answer pairs before scoring.
export const SEGMENTATION_METHODS = {
  GEMINI: "gemini", // Gemini labelled the turns (validated by code)
  PLAN_MARKERS: "plan-markers", // code fallback: turns matched to the planned questions
  RULES: "rules", // code fallback for interviews without a question plan
};

// Which engine produced a ReportCard (ReportCard.engine). Mirrors the frontend's SCORING_ENGINES.
export const SCORING_ENGINES = {
  MODEL_SERVICE: "model-service", // Python service: NLP metrics (+ fine-tuned grade for DBMS)
  GEMINI: "gemini", // Gemini grades relevance + key points (open interview types)
  FALLBACK: "fallback", // built-in JS scorer (model service offline)
};

// Interview types whose questions + scoring are routed to the fine-tuned
// subject model (FLAN-T5 on the FastAPI model service) instead of GPT-4o.
export const SUBJECT_MODEL_TYPES = [INTERVIEW_TYPES.DATABASE];

export const DIFFICULTY = {
  EASY: "easy",
  MEDIUM: "medium",
  HARD: "hard",
};

// How many questions the subject model plans for one interview.
export const QUESTION_PLAN_SIZE = 5;

export const PERSONAS = {
  STRICT: "strict",
  FRIENDLY: "friendly",
  TECHNICAL: "technical",
};

export const SESSION_STATUS = {
  CREATED: "created",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  INTERRUPTED: "interrupted",
};

// Where a session's replay timeline came from (InterviewSession.replay.source).
export const REPLAY_SOURCES = {
  VAPI: "vapi", // VAPI call artifact: recording + exact speaker timestamps
  CLIENT: "client", // turn timings captured in the browser during the call
  ESTIMATED: "estimated", // rebuilt from the saved transcript (no timings stored)
};

export const TRANSCRIPT_ROLES = {
  ASSISTANT: "assistant",
  USER: "user",
};

export const AUTH_PROVIDERS = {
  LOCAL: "local",
  GOOGLE: "google",
  GITHUB: "github",
};

export const ROLES = {
  FREE: "free",
  PREMIUM: "premium",
  ADMIN: "admin",
};

export const CODE_LANGUAGES = {
  PYTHON: "python",
  JAVA: "java",
  CPP: "cpp",
  JAVASCRIPT: "javascript",
};
