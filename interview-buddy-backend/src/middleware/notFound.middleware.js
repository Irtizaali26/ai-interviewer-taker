// 404 handler for unmatched routes. Mounted just before the error middleware.
// Forwards an ApiError so the response uses the standard error envelope.

import { ApiError } from "../utils/ApiError.js";

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};
