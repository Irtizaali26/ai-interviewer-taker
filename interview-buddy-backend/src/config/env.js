// Single source of truth for environment configuration.
// Reads + validates process.env once at import time and exports a frozen config
// object. Fails fast (throws before the server can boot) if a required var is
// missing, so we never limp along in a half-configured state.

import dotenv from "dotenv";

dotenv.config();

/**
 * Required vars that must be present for the app to boot at all.
 * OAuth / VAPI / Gemini keys are intentionally NOT required yet — those
 * features arrive in later phases and will move here when they do.
 */
const REQUIRED_VARS = ["MONGODB_URI", "JWT_SECRET"];

const missing = REQUIRED_VARS.filter((key) => !process.env[key]?.trim());
if (missing.length > 0) {
  throw new Error(
    `Missing required environment variable(s): ${missing.join(", ")}. ` +
      `Copy .env.example to .env and fill them in.`,
  );
}

export const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: process.env.PORT ? Number(process.env.PORT) : 5000,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  // First entry is where OAuth redirects back to; CORS allows every entry
  // (comma-separated, e.g. the Vercel production + preview URLs).
  clientOrigin: (process.env.CLIENT_ORIGIN ?? "http://localhost:5173").split(",")[0].trim(),
  corsOrigins: (process.env.CLIENT_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean),
  // Behind a hosting proxy (Render, Railway, ...) so req.ip is the real client.
  trustProxy: process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "production",
  // Deep link the Android app registers; OAuth started with ?client=mobile
  // returns here with ?token=... (or ?error=...).
  mobileOAuthRedirect: process.env.MOBILE_OAUTH_REDIRECT ?? "smartprep://oauth",
  oauthCallbackUrl:
    process.env.OAUTH_CALLBACK_URL ?? "http://localhost:5000/api/auth",
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID ?? "",
    clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
  },
  // FastAPI model service: fine-tuned FLAN-T5 (Database subject) + scoring engine.
  // Optional — if it is down, questions fall back to GPT-4o and scoring to the
  // built-in JS scorer, so the app keeps working.
  modelService: {
    url: (process.env.MODEL_SERVICE_URL ?? "http://localhost:8000").replace(/\/+$/, ""),
    timeoutMs: process.env.MODEL_SERVICE_TIMEOUT_MS ? Number(process.env.MODEL_SERVICE_TIMEOUT_MS) : 60000,
    // Must match the model service's API_KEY when it is deployed publicly.
    apiKey: process.env.MODEL_SERVICE_API_KEY ?? "",
  },
  // VAPI server API (private key). Optional — used after a call ends to copy
  // the recording link + exact speaker timestamps for session replay.
  vapi: {
    privateKey: process.env.VAPI_PRIVATE_KEY ?? "",
    apiUrl: (process.env.VAPI_API_URL ?? "https://api.vapi.ai").replace(/\/+$/, ""),
    // How many days of call history the VAPI plan keeps (14 on the current plan).
    historyDays: process.env.VAPI_HISTORY_DAYS ? Number(process.env.VAPI_HISTORY_DAYS) : 14,
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? "",
    model: process.env.GEMINI_MODEL ?? "gemini-3.6-flash",
  },
});
