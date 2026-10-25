// Small in-memory, fixed-window rate limiter (per client IP). Guards the
// credential endpoints against brute force without adding a dependency.
// In-memory is fine for the single-instance deployment; a multi-instance
// deployment would need a shared store.

import { ApiError } from "../utils/ApiError.js";

/**
 * @param {{ windowMs: number, max: number, message?: string }} options
 */
export const rateLimit = ({ windowMs, max, message = "Too many attempts. Please wait a minute and try again." }) => {
  const hits = new Map();

  // Drop expired windows so the map can't grow without bound.
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.ip ?? "unknown";
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      return next(new ApiError(429, message));
    }
    next();
  };
};
