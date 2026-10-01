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
