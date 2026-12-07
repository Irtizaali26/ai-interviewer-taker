// Request-body validation using zod. Usage: validate(someZodSchema) as route
// middleware. On failure it rejects early with 400 + a clean message; on success
// it replaces req.body with the parsed (and coerced) value.
// Per-resource schemas live in src/validators/ and arrive with their features.

import { ApiError } from "../utils/ApiError.js";

/**
 * @param {import("zod").ZodType} schema - zod schema for req.body.
 * @returns {(req, res, next) => void}
 */
const toMessage = (error, fallbackPath) =>
  error.issues.map((issue) => `${issue.path.join(".") || fallbackPath}: ${issue.message}`).join("; ");

export const validate = (schema) => async (req, _res, next) => {
  const result = await schema.safeParseAsync(req.body);

  if (!result.success) {
    return next(new ApiError(400, toMessage(result.error, "body")));
  }

  req.body = result.data;
  next();
};

/**
 * Same for the query string. Express 5's req.query is read-only, so the parsed
 * value is exposed as req.validatedQuery instead.
 */
export const validateQuery = (schema) => async (req, _res, next) => {
  const result = await schema.safeParseAsync(req.query);

  if (!result.success) {
    return next(new ApiError(400, toMessage(result.error, "query")));
  }

  req.validatedQuery = result.data;
  next();
};
