// Request-body schema for PUT /api/profile. Used with validate.middleware.js.
// Partial patch: every field optional, but the body must not be empty.

import { z } from "zod";
import { INTERVIEW_TYPES } from "../constants/index.js";

const DOMAIN_VALUES = Object.values(INTERVIEW_TYPES);

export const updateProfileSchema = z
  .object({
    academicBackground: z.string().trim().optional(),
    targetRoles: z.array(z.string().trim().min(1)).optional(),
    preferredDomains: z
      .array(z.enum(DOMAIN_VALUES, { message: "Invalid domain." }))
      .optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one profile field must be provided.",
  });
