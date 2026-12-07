// Wraps an async controller so any thrown/rejected error is forwarded to the
// central error middleware via next(), instead of crashing the request.

/**
 * @param {(req, res, next) => Promise<unknown>} fn
 * @returns {(req, res, next) => void}
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
