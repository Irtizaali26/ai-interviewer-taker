// Parses requests, calls auth.service, shapes responses. No DB access,
// no bcrypt/JWT/provider calls here — that all lives in the service.

import { randomBytes } from "node:crypto";

import { asyncHandler } from "../utils/asyncHandler.js";
import { config } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import * as authService from "../services/auth.service.js";

// Transient CSRF-state cookie for the OAuth handshake. Set when the flow starts,
// echoed back via the provider's `state` param, verified + cleared on callback.
// It is not a session — it lives only for the length of the redirect round-trip.
const OAUTH_STATE_COOKIE = "oauth_state";
// Remembers that the flow was started by the Android app (?client=mobile), so
// the callback returns to the app's fixed deep link instead of the website.
const OAUTH_CLIENT_COOKIE = "oauth_client";
const MOBILE_CLIENT = "mobile";
const OAUTH_STATE_MAX_AGE = 10 * 60 * 1000; // 10 minutes

const oauthStateCookieOptions = {
  httpOnly: true,
  sameSite: "lax", // sent on the top-level GET redirect back from the provider
  secure: config.nodeEnv === "production",
  maxAge: OAUTH_STATE_MAX_AGE,
};

/** Reads a single cookie value without pulling in cookie-parser. */
const readCookie = (req, name) => {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
};

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await authService.register(req.body);
  res.status(201).json({ success: true, data: { user, token } });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await authService.login(req.body);
  res.status(200).json({ success: true, data: { user, token } });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  res.status(200).json({ success: true, data: { user } });
});

export const oauthStart = asyncHandler(async (req, res) => {
  const state = randomBytes(16).toString("hex");
  // Build the URL first — if the provider is unconfigured this throws before we
  // set any cookie.
  const url = authService.getOAuthAuthUrl(req.params.provider, state);
  res.cookie(OAUTH_STATE_COOKIE, state, oauthStateCookieOptions);
  if (req.query.client === MOBILE_CLIENT) {
    res.cookie(OAUTH_CLIENT_COOKIE, MOBILE_CLIENT, oauthStateCookieOptions);
  } else {
    res.clearCookie(OAUTH_CLIENT_COOKIE);
  }
  res.redirect(url);
});

export const oauthCallback = asyncHandler(async (req, res) => {
  const { provider } = req.params;
  const { code, state, error } = req.query;
  const expectedState = readCookie(req, OAUTH_STATE_COOKIE);
  // The return target is a fixed URL from config, never taken from the request.
  const returnUrl =
    readCookie(req, OAUTH_CLIENT_COOKIE) === MOBILE_CLIENT
      ? config.mobileOAuthRedirect
      : `${config.clientOrigin}/oauth/callback`;

  // One-shot cookies — clear them regardless of how the callback resolves.
  res.clearCookie(OAUTH_STATE_COOKIE);
  res.clearCookie(OAUTH_CLIENT_COOKIE);

  const fail = (reason, message) => {
    const query = new URLSearchParams({ error: reason });
    if (message) query.set("message", message);
    res.redirect(`${returnUrl}?${query.toString()}`);
  };

  if (error || !code) return fail(error || "missing_code");
  if (!state || !expectedState || state !== expectedState) return fail("invalid_state");

  // The browser is mid-redirect, so a JSON error body would strand the user on
  // the API origin — send every failure back to the frontend instead.
  try {
    const { token } = await authService.handleOAuthCallback(provider, code);
    res.redirect(`${returnUrl}?token=${encodeURIComponent(token)}`);
  } catch (err) {
    if (!(err instanceof ApiError)) console.error(`[oauth/${provider}] callback`, err);
    fail("oauth_failed", err instanceof ApiError ? err.message : undefined);
  }
});
