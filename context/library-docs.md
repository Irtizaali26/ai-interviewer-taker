# Library Docs

Project-specific usage patterns for every third-party library in SmartPrep. This file covers **how we use each library in this project** — the rules, patterns, and constraints specific to SmartPrep — not general documentation.

Read the relevant section before implementing any feature that touches these libraries.

---

## Before Using Any Library

1. **Check `AGENTS.md`** at the repo root — it lists the installed skills (`architect`, `remember`, `review`, `recover`, `imprint`) and how the workflow uses them.
2. **Check for an MCP server** for that library. If one is configured, use it — it gives live docs/debugging.
3. **Read this file** for project-specific patterns that override general knowledge.

Order of authority:
```
MCP server (live docs) → skills via AGENTS.md → this file (project rules) → general training knowledge
```
Library APIs change frequently — never rely on training knowledge alone, especially for **VAPI** and **OpenAI**, whose SDKs move fast.

---

## VAPI (Voice AI) — the core module

**Verify first:** VAPI's SDK surface (methods, event names, config keys) changes often. Confirm against a VAPI skill/MCP (see `AGENTS.md`) or the official docs before implementing. Treat the code below as the project's intended shape, not a guaranteed API.

VAPI runs in **two places**:
- **Browser (frontend):** captures the mic, plays audio, streams the live conversation. Uses the VAPI **public** key.
- **Server (backend):** builds session configuration (system prompt from type + persona) and retrieves the final transcript. Uses the VAPI **private** key.

### Frontend client
```js
// src/lib/vapi.js
import Vapi from "@vapi-ai/web";
export const vapi = new Vapi(import.meta.env.VITE_VAPI_PUBLIC_KEY);
```

### Starting a session (via a hook)
```js
// src/hooks/useVapiSession.js
import { vapi } from "@/lib/vapi";
import { useInterviewStore } from "@/store/useInterviewStore";

export function useVapiSession() {
  const push = useInterviewStore((s) => s.pushTranscriptEntry);

  const start = async (assistantConfig) => {
    vapi.on("call-start", () => useInterviewStore.getState().setStatus("in_progress"));
    vapi.on("speech-start", () => useInterviewStore.getState().setSpeaking(true));
    vapi.on("speech-end", () => useInterviewStore.getState().setSpeaking(false));
    vapi.on("message", (m) => {
      if (m.type === "transcript" && m.transcriptType === "final") push(m);
    });
    vapi.on("call-end", () => useInterviewStore.getState().markEnded());
    vapi.on("error", (e) => console.error("[vapi/session]", e));
    await vapi.start(assistantConfig);
  };

  const stop = () => vapi.stop();
  return { start, stop };
}
```

### Session config (built from interview type + persona)
The system prompt encodes the interview type, domain, and persona. Build it server-side and hand the assistant config to the client, or build a public assistant config from constants — keep the **prompt-building logic in one place** (`interview.service` on the backend, or a single frontend builder).

```
System prompt skeleton:
"You are a {persona} interviewer conducting a {typeLabel} mock interview.
 Ask one question at a time. After each answer, ask a relevant follow-up based on
 what the candidate actually said. Keep a realistic interview pace. ..."
```

### Rules
- The VAPI **private** key never reaches the browser — backend only. The frontend uses only `VITE_VAPI_PUBLIC_KEY`.
- Always register an `error` handler and always provide a `stop()` path — never leave a call running.
- Persist the transcript to the backend on `call-end` (and defensively on unmount) via `api/interview.api.saveTranscript()`.
- Live transcript state lives in `useInterviewStore` — components read from the store, not from VAPI events directly.
- On a mid-session disconnect, mark the session `interrupted` and save the partial transcript (SRS REL-1 / UC-3 exception).
- Target sub-800ms conversational latency (PER-1) — don't add blocking work in the audio path.

---

## MongoDB + Mongoose

**Check first:** Mongoose 8 patterns. Confirm connection/query APIs against a skill/MCP if available.

### Connection
```js
// src/config/db.js
import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDB = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log("[db] connected");
  } catch (err) {
    console.error("[db] connection failed", err);
    process.exit(1);
  }
};
```
`server.js` calls `connectDB()` and only then `app.listen()`.

### Schema pattern
```js
// src/models/User.js
import mongoose from "mongoose";
import { AUTH_PROVIDERS, ROLES } from "../constants/index.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, select: false }, // never returned by default
    authProvider: { type: String, enum: Object.values(AUTH_PROVIDERS), default: AUTH_PROVIDERS.LOCAL },
    oauthId: { type: String },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.FREE },
    profile: {
      academicBackground: String,
      targetRoles: [String],
      preferredDomains: [String],
    },
    isProfileComplete: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const User = mongoose.model("User", userSchema);
```

### Query rules
- Always scope user-owned queries: `Model.find({ user: userId })`. Never query user data without the user filter.
- Use `.lean()` for read-only responses sent to the client.
- Check for `null` on single-doc lookups; throw a 404 `ApiError` when a required doc is missing.
- Reference enums from `src/constants/` in every `enum:` — never inline literals.
- `passwordHash` uses `select: false`; never return it. If you `.select("+passwordHash")` for login, strip it before responding.
- Add indexes on foreign keys (`user`, `session`) and `email`.
- Use `timestamps: true` — don't hand-manage `createdAt`/`updatedAt`.

---

## Express

### App assembly
```js
// src/app.js
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import routes from "./routes/index.js";
import { notFound } from "./middleware/notFound.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { env } from "./config/env.js";

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => res.json({ success: true, data: "ok" }));
app.use("/api", routes);

app.use(notFound);        // 404 handler
app.use(errorMiddleware); // must be last
```

### Router pattern
```js
// src/routes/interview.routes.js
import { Router } from "express";
import { auth } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createSessionSchema } from "../validators/interview.validators.js";
import * as ctrl from "../controllers/interview.controller.js";

const router = Router();
router.use(auth); // all interview routes require a valid JWT
router.post("/", validate(createSessionSchema), ctrl.createSession);
router.get("/:id", ctrl.getSession);
router.post("/:id/transcript", ctrl.saveTranscript);
router.post("/:id/end", ctrl.endSession);
export default router;
```

### Rules
- `helmet`, `cors` (scoped to `CLIENT_ORIGIN`), and `express.json()` are always on.
- The error middleware is always registered **last**.
- Routers hold no logic — they map paths to controllers and attach middleware.
- Every mutating route validates its body via `validate(...)`.

---

## Auth — JWT + OAuth 2.0

**Check first:** confirm `jsonwebtoken` and the chosen OAuth strategy (passport-google-oauth20 / passport-github2) versions.

### JWT
```js
// src/utils/token.js
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const signToken = (payload) =>
  jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

export const verifyToken = (token) => jwt.verify(token, env.JWT_SECRET);
```

```js
// src/middleware/auth.middleware.js
import { verifyToken } from "../utils/token.js";
import { ApiError } from "../utils/ApiError.js";

export const auth = (req, _res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return next(new ApiError(401, "Not authenticated"));
  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(new ApiError(401, "Invalid or expired token"));
  }
};
```

### Password hashing
```js
import bcrypt from "bcrypt";
const passwordHash = await bcrypt.hash(plain, 12);
const ok = await bcrypt.compare(plain, user.passwordHash);
```

### OAuth flow (Google/GitHub)
- Backend handles the OAuth exchange, upserts a `User` with `authProvider` + `oauthId`, then **issues the same app JWT** used by local login — so the rest of the API is auth-mechanism-agnostic.
- After success the backend redirects to the frontend with the token (or sets it), and the frontend stores it in `useAuthStore`.

### Rules
- Sign JWTs with `{ sub: userId, role }`. Verify with the same secret. Secret is backend-only.
- Passwords are always bcrypt-hashed (cost ≥ 12). Never store or log plaintext. Never return `passwordHash`.
- All protected routes mount `auth` before their controllers. Every user query uses `req.user.id`.

---

## Zustand (frontend state)

```js
// src/store/useInterviewStore.js
import { create } from "zustand";

export const useInterviewStore = create((set) => ({
  sessionId: null,
  status: "created",
  speaking: false,
  transcript: [],
  setSession: (id) => set({ sessionId: id, status: "created", transcript: [] }),
  setStatus: (status) => set({ status }),
  setSpeaking: (speaking) => set({ speaking }),
  pushTranscriptEntry: (entry) =>
    set((s) => ({ transcript: [...s.transcript, entry] })),
  markEnded: () => set({ status: "completed", speaking: false }),
  reset: () => set({ sessionId: null, status: "created", speaking: false, transcript: [] }),
}));
```

### Rules
- One store per domain (`useAuthStore`, `useInterviewStore`, `useUIStore`). No per-component stores.
- Components select narrowly: `useX((s) => s.field)`. Never subscribe to the whole store for one field.
- Outside React, read/write with `useX.getState()` (e.g. the axios interceptor, VAPI callbacks).
- Stores hold client state only. Server data is fetched via the `api/` layer; cache it in a store only when it must be shared across the app (auth, active session).
- Don't call `axios`/`fetch` inside a store directly — call an `api/*` function from the action.

---

## axios (the `src/api/` layer)

The single axios instance and interceptors live in `src/api/client.js` (full reference in `architecture.md`). Resource files (`auth.api.js`, `interview.api.js`, …) import `api` and export small named functions.

### Rules
- Only `src/api/*` imports `axios`. Components/stores import from `api/*`.
- `baseURL` = `import.meta.env.VITE_API_URL`. Never hardcode the host.
- The request interceptor attaches the JWT from `useAuthStore.getState().token`.
- The response interceptor unwraps `{ success, data }` → `data`, and converts errors into a thrown `Error` with a clean message; a 401 triggers `logout()`.
- API functions return promises of unwrapped data. Callers handle loading/error.

---

## Google Gemini (backend)

Used for: coding workspace review (`code.service`), transcript segmentation (`segmentation.service`) and answer grading for open interview types (`answerGrading.service`). REST via `axios` — **only** through `services/gemini.service.js` (`generateJson`), never called directly elsewhere. Key: `GEMINI_API_KEY`; model: `GEMINI_MODEL` (default `gemini-3.6-flash`).

### Rules
- Always pass a `responseSchema` (Gemini's structured output) and parse JSON inside the shared client; temperature 0 (+ `topK: 1`) wherever results must be reproducible.
- The shared client tries the configured model, then a fallback chain, on 404/429/5xx, timeouts and invalid JSON (Gemini frequently returns 503 "high demand"). It throws `GeminiError`; every caller must have a non-Gemini fallback.
- Never let Gemini return text that is then scored: segmentation returns turn **numbers** only, and code validates them before use.
- Gemini never produces a report number directly: grading returns judgments (key points covered, relevance, 0-10 grade) and code computes every metric with the shared formulas.

## OpenAI GPT-4o (via VAPI only)

The voice interviewer's LLM is configured in the frontend `assistantConfig.js` and billed through VAPI; the backend makes no direct OpenAI calls. The section below is kept for reference.

**Check first:** confirm the `openai` SDK version and model string via a skill/MCP.

Used for: adaptive question generation (non-Web-Dev domains), code evaluation (Module 4), and scoring synthesis (Module 5). **Backend `services/` only** — never from the frontend, never exposing `OPENAI_API_KEY`.

```js
import OpenAI from "openai";
import { env } from "../config/env.js";

const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });

const completion = await openai.chat.completions.create({
  model: "gpt-4o",
  response_format: { type: "json_object" },
  temperature: 0.3,
  messages: [
    { role: "system", content: "You are an interview question generator. Return only valid JSON." },
    { role: "user", content: userPrompt },
  ],
});
const result = JSON.parse(completion.choices[0].message.content);
```

### Rules
- Model string is `"gpt-4o"`. Use `response_format: { type: "json_object" }` for structured output and always `JSON.parse` inside try/catch.
- Temperature `0.3` for scoring/eval (deterministic), a bit higher only where natural variation helps.
- All calls wrapped in try/catch; failures become a clean `ApiError`, never a raw provider error to the client.
- **Web Development track does NOT use GPT-4o** for question generation/scoring — it routes to the fine-tuned model (below).

---

## Web Development Subject Model (FastAPI) — later phase

The fine-tuned domain model is a **separate Python/FastAPI service** (`WEBDEV_MODEL_URL`), not an npm package. The routing decision lives only in `interview.service`:

```js
// src/services/interview.service.js  (conceptual)
export const getNextQuestion = async (transcript, domain, difficulty) => {
  if (domain === INTERVIEW_TYPES.WEB_DEVELOPMENT) {
    return webDevModel.generate(transcript, difficulty); // POST WEBDEV_MODEL_URL/generate
  }
  return gpt4o.generate(transcript, domain, persona);
};
```

### Rules
- Only `interview.service` decides GPT-4o vs Web Dev model — never branch this elsewhere.
- Calls to the FastAPI service go over HTTP with try/catch + timeout; on failure, degrade gracefully (fall back to GPT-4o) and log.
- This is a **60% milestone** item — don't build it during the 30% phase.

---

## Analytics / Scoring (Python NLTK) — later phase

Transcript scoring (relevance, keyword coverage, fluency) runs in a Python NLP pipeline invoked by `scoring.service`. `computeScore` per the SDD: NLTK keyword frequency vs a domain corpus, cosine similarity between answer embeddings and ideal-answer benchmarks, and fluency from speech-rate + filler frequency; aggregate per question, then average. **60% milestone** — not part of the 30% phase.

---

## shadcn/ui + Tailwind v4

**Check first:** confirm the shadcn CLI flow for **Vite + JavaScript** (not Next.js) — `components.json` must target this project's `src/` structure and JS.

### Rules
- Add primitives with the shadcn CLI into `src/components/ui/`. Don't hand-author what shadcn provides.
- Primitives must read the semantic tokens from `index.css` (`ui-tokens.md`) — never hardcode colors inside a copied primitive.
- Tokens are defined via `@theme` in `index.css` (Tailwind v4) — there is **no** `tailwind.config.js` for colors. Add new app tokens to `@theme`, documented in `ui-tokens.md`.
- Compose conditional classes with `cn()` from `lib/utils.js`.
- Icons come from `lucide-react`.

---

## recharts (dashboard) — later phase

Dashboard trend/score charts use `recharts`. Series colors come from the chart tokens / app score tokens in `ui-tokens.md` — never hardcoded hex. Every chart has an empty state. **100% milestone.**
