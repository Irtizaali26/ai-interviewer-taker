export const INTERVIEW_TYPES = {
  HR: "hr",
  PYTHON: "python",
  SYSTEM_DESIGN: "system_design",
  WEB_DEVELOPMENT: "web_development",
  DATABASE: "database",
}

// Types whose questions + scoring come from the fine-tuned subject model
// (FLAN-T5 via the FastAPI model service). Mirrors the backend constant.
export const SUBJECT_MODEL_TYPES = [INTERVIEW_TYPES.DATABASE]

export const INTERVIEW_TYPE_LABELS = {
  [INTERVIEW_TYPES.HR]: "HR / Behavioral",
  [INTERVIEW_TYPES.PYTHON]: "Python",
  [INTERVIEW_TYPES.SYSTEM_DESIGN]: "System Design",
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]: "Web Development",
  [INTERVIEW_TYPES.DATABASE]: "Database (DBMS)",
}

export const DIFFICULTY = {
  EASY: "easy",
  MEDIUM: "medium",
  HARD: "hard",
}

export const DIFFICULTY_LABELS = {
  [DIFFICULTY.EASY]: "Easy",
  [DIFFICULTY.MEDIUM]: "Medium",
  [DIFFICULTY.HARD]: "Hard",
}

export const DIFFICULTY_DESCRIPTIONS = {
  [DIFFICULTY.EASY]: "Core definitions and fundamentals. Good for a first run.",
  [DIFFICULTY.MEDIUM]: "Applied questions that need explanation and examples.",
  [DIFFICULTY.HARD]: "Deep trade-offs, internals and tricky edge cases.",
}

export const CODE_LANGUAGES = {
  PYTHON: "python",
  JAVASCRIPT: "javascript",
  JAVA: "java",
  CPP: "cpp",
}

export const CODE_LANGUAGE_LABELS = {
  [CODE_LANGUAGES.PYTHON]: "Python",
  [CODE_LANGUAGES.JAVASCRIPT]: "JavaScript",
  [CODE_LANGUAGES.JAVA]: "Java",
  [CODE_LANGUAGES.CPP]: "C++",
}

export const PERSONAS = {
  STRICT: "strict",
  FRIENDLY: "friendly",
  TECHNICAL: "technical",
}

export const PERSONA_LABELS = {
  [PERSONAS.STRICT]: "Strict",
  [PERSONAS.FRIENDLY]: "Friendly",
  [PERSONAS.TECHNICAL]: "Technical",
}

export const PERSONA_DESCRIPTIONS = {
  [PERSONAS.STRICT]: "Direct, no hand-holding. Pushes for precise answers.",
  [PERSONAS.FRIENDLY]: "Warm and encouraging. Gives you room to think aloud.",
  [PERSONAS.TECHNICAL]: "Deep-dives into implementation details and edge cases.",
}

export const SESSION_STATUS = {
  CREATED: "created",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  INTERRUPTED: "interrupted",
}

export const SESSION_STATUS_LABELS = {
  [SESSION_STATUS.CREATED]: "Not started",
  [SESSION_STATUS.IN_PROGRESS]: "In progress",
  [SESSION_STATUS.COMPLETED]: "Completed",
  [SESSION_STATUS.INTERRUPTED]: "Interrupted",
}

// Where a replay timeline came from. Mirrors the backend's REPLAY_SOURCES.
export const REPLAY_SOURCES = {
  VAPI: "vapi",
  CLIENT: "client",
  ESTIMATED: "estimated",
}

export const REPLAY_SOURCE_LABELS = {
  [REPLAY_SOURCES.VAPI]: "Call recording with exact timestamps",
  [REPLAY_SOURCES.CLIENT]: "Timeline captured during the call",
  [REPLAY_SOURCES.ESTIMATED]: "Estimated timeline (recorded before replay was available)",
}

export const SCORE_THRESHOLDS = {
  STRONG: 80,
  GOOD: 60,
}

// Which engine scored a report (ReportCard.engine). Mirrors the backend's SCORING_ENGINES.
export const SCORING_ENGINES = {
  MODEL_SERVICE: "model-service",
  GEMINI: "gemini",
  FALLBACK: "fallback",
}

export const SCORING_ENGINE_LABELS = {
  [SCORING_ENGINES.MODEL_SERVICE]: "SmartPrep scoring engine",
  [SCORING_ENGINES.GEMINI]: "AI-graded (Gemini)",
  [SCORING_ENGINES.FALLBACK]: "Basic scorer (model service offline)",
}

export const ROUTES = {
  LANDING: "/",
  LOGIN: "/login",
  REGISTER: "/register",
  DASHBOARD: "/dashboard",
  INTERVIEW_SETUP: "/interview/setup",
  INTERVIEW: "/interview/:id",
  REPORT: "/report/:id",
  PROFILE: "/profile",
  HISTORY: "/history",
  REPLAY: "/replay/:id",
  OAUTH_CALLBACK: "/oauth/callback",
}

export const interviewRoute = (id) => `/interview/${id}`
export const reportRoute = (id) => `/report/${id}`
export const replayRoute = (id) => `/replay/${id}`
