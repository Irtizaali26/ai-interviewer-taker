// Request-body validation using zod. Usage: validate(someZodSchema) as route
// middleware. On failure it rejects early with 400 + a clean message; on success
// it replaces req.body with the parsed (and coerced) value.
// Per-resource schemas live in src/validators/ and arrive with their features.

import { ApiError } from "../utils/ApiError.js";

/**
 * @param {import("zod").ZodType} schema - zod schema for req.body.
 * @returns {(req, res, next) => void}
 */
export const validate = (schema) => async (req, _res, next) => {
  const result = await schema.safeParseAsync(req.body);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join("; ");
    return next(new ApiError(400, message));
  }

  req.body = result.data;
  next();
};
