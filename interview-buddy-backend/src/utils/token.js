// JWT sign/verify helpers. Scaffolded now; used by the auth service +
// auth middleware once feature 04 lands. All JWT config comes from config/env.js.

import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

/**
 * Sign an app JWT.
 * @param {object} payload - e.g. { sub: userId, role }.
 * @returns {string} signed token
 */
export const signToken = (payload) =>
  jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

/**
 * Verify an app JWT. Throws if invalid/expired.
 * @param {string} token
 * @returns {object} decoded payload
 */
export const verifyToken = (token) => jwt.verify(token, config.jwtSecret);
