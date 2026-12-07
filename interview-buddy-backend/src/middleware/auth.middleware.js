// Verifies the Bearer JWT and attaches req.user. Scaffolded now; protected
// routers will mount this before their controllers starting in feature 04.
// No routes use it yet in feature 02.

import { verifyToken } from "../utils/token.js";
import { ApiError } from "../utils/ApiError.js";

export const requireAuth = (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return next(new ApiError(401, "Authentication required."));
  }

  try {
    const decoded = verifyToken(token);
    req.user = { id: decoded.sub, role: decoded.role };
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired token."));
  }
};
