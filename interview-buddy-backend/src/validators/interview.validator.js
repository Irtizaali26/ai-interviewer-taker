// Request-body schemas for /api/interviews routes. Used with validate.middleware.js.

import { z } from "zod";
import {
  CODE_LANGUAGES,
  DIFFICULTY,
  INTERVIEW_TYPES,
  PERSONAS,
  SESSION_STATUS,
  TRANSCRIPT_ROLES,
} from "../constants/index.js";

// Generous caps: a 10-minute interview has well under this many turns.
const MAX_TURNS = 500;
const MAX_CALL_SEC = 4 * 60 * 60;

export const createSessionSchema = z.object({
  type: z.enum(Object.values(INTERVIEW_TYPES), { message: "Invalid interview type." }),
  persona: z.enum(Object.values(PERSONAS), { message: "Invalid persona." }),
  difficulty: z
    .enum(Object.values(DIFFICULTY), { message: "Invalid difficulty." })
    .default(DIFFICULTY.MEDIUM),
});

export const saveTranscriptSchema = z.object({
  entries: z.array(
    z.object({
      order: z.number().int().min(0),
      question: z.string().trim().min(1),
      answerText: z.string().trim().default(""),
      durationSec: z.number().min(0).max(3600).optional(),
    }),
  ),
  // Browser-captured speaker timings for session replay (optional).
  turns: z
    .array(
      z.object({
        role: z.enum(Object.values(TRANSCRIPT_ROLES)),
        text: z.string().trim().min(1).max(5000),
        startSec: z.number().min(0).max(MAX_CALL_SEC),
        endSec: z.number().min(0).max(MAX_CALL_SEC),
      }),
    )
    .max(MAX_TURNS)
    .default([]),
  durationSec: z.number().min(0).max(MAX_CALL_SEC).optional(),
});

// GET /api/interviews query string (History page filters + pagination).
export const listSessionsQuerySchema = z.object({
  type: z.enum(Object.values(INTERVIEW_TYPES), { message: "Invalid interview type." }).optional(),
  status: z.enum(Object.values(SESSION_STATUS), { message: "Invalid status." }).optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const endSessionSchema = z.object({
  status: z
    .enum([SESSION_STATUS.COMPLETED, SESSION_STATUS.INTERRUPTED], {
      message: "Invalid session status.",
    })
    .default(SESSION_STATUS.COMPLETED),
  vapiCallId: z.string().trim().optional(),
});

export const codeSubmissionSchema = z.object({
  code: z.string().trim().min(1, "Code cannot be empty.").max(20000, "Code is too long."),
  language: z.enum(Object.values(CODE_LANGUAGES), { message: "Invalid language." }),
  question: z.string().trim().max(1000).default(""),
});
