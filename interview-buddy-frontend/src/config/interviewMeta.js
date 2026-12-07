import { Users, Code2, Network, Globe, Database, Target, Smile, Cpu } from "lucide-react"

import { INTERVIEW_TYPES, PERSONAS } from "@/config/constants"

/**
 * Shared icon + token mappings for interview type & persona, used by both
 * InterviewSetup (selection cards) and Interview (live session header) so the
 * same type/persona always reads with the same visual identity across pages.
 */
export const TYPE_ICONS = {
  [INTERVIEW_TYPES.HR]: Users,
  [INTERVIEW_TYPES.PYTHON]: Code2,
  [INTERVIEW_TYPES.SYSTEM_DESIGN]: Network,
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]: Globe,
  [INTERVIEW_TYPES.DATABASE]: Database,
}

export const TYPE_DESCRIPTIONS = {
  [INTERVIEW_TYPES.HR]: "Behavioral questions about your experience and decisions.",
  [INTERVIEW_TYPES.PYTHON]: "Core language, data structures, and problem solving.",
  [INTERVIEW_TYPES.SYSTEM_DESIGN]: "Architecture trade-offs for a scalable system.",
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]: "Frontend, backend, and full-stack fundamentals.",
  [INTERVIEW_TYPES.DATABASE]: "SQL, normalization, transactions, indexing and NoSQL — scored by the fine-tuned DBMS model.",
}

export const PERSONA_ICONS = {
  [PERSONAS.STRICT]: Target,
  [PERSONAS.FRIENDLY]: Smile,
  [PERSONAS.TECHNICAL]: Cpu,
}

export const PERSONA_TOKEN = {
  [PERSONAS.STRICT]: "text-persona-strict",
  [PERSONAS.FRIENDLY]: "text-persona-friendly",
  [PERSONAS.TECHNICAL]: "text-persona-technical",
}

/**
 * Chart series colour per interview type (CSS variables from index.css), for
 * Recharts props that need a colour value rather than a class.
 */
export const TYPE_SERIES_COLOR = {
  [INTERVIEW_TYPES.HR]: "var(--color-type-hr)",
  [INTERVIEW_TYPES.PYTHON]: "var(--color-type-python)",
  [INTERVIEW_TYPES.SYSTEM_DESIGN]: "var(--color-type-system-design)",
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]: "var(--color-type-web-development)",
  [INTERVIEW_TYPES.DATABASE]: "var(--color-type-database)",
}

export const TYPE_DOT_BG = {
  [INTERVIEW_TYPES.HR]: "bg-type-hr",
  [INTERVIEW_TYPES.PYTHON]: "bg-type-python",
  [INTERVIEW_TYPES.SYSTEM_DESIGN]: "bg-type-system-design",
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]: "bg-type-web-development",
  [INTERVIEW_TYPES.DATABASE]: "bg-type-database",
}
