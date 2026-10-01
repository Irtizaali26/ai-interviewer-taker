// Request-body schemas for /api/interviews routes. Used with validate.middleware.js.

import { z } from "zod";
import {
  CODE_LANGUAGES,
  DIFFICULTY,
  INTERVIEW_TYPES,
  PERSONAS,
  SESSION_STATUS,
} from "../constants/index.js";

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
