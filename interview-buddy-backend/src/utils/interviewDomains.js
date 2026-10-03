// What each interview type covers, shared by the LLM prompts (transcript
// segmentation and answer grading). Keep in sync with DOMAIN_SCOPE in the
// frontend assistantConfig, which restricts the voice interviewer to it.

import { INTERVIEW_TYPES, INTERVIEW_TYPE_LABELS } from "../constants/index.js";

export const DOMAIN_SCOPE = {
  [INTERVIEW_TYPES.HR]:
    "behavioral topics: past experiences, teamwork, conflict, leadership, motivation, strengths and weaknesses, career goals, ethics, handling pressure",
  [INTERVIEW_TYPES.PYTHON]:
    "Python programming: syntax, data types and structures, OOP, functions and decorators, generators, error handling, standard library, algorithms, performance",
  [INTERVIEW_TYPES.SYSTEM_DESIGN]:
    "system design: requirements, scalability, load balancing, caching, storage choices, APIs, message queues, consistency/availability trade-offs, reliability",
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]:
    "web development: HTML, CSS, JavaScript, frontend frameworks, backend and REST APIs, HTTP, authentication, browser behavior, performance, web security",
  [INTERVIEW_TYPES.DATABASE]:
    "databases: SQL, data modeling, normalization, keys, indexing, transactions, concurrency, NoSQL",
};

export const domainScope = (type) => DOMAIN_SCOPE[type] ?? INTERVIEW_TYPE_LABELS[type] ?? type;
