# Build Plan

## Core Principle

For each feature: build the UI with local/mock state first and verify it visually, then wire it to the `src/api/` layer and the backend. Every feature must be visible and testable before moving to the next — no invisible backend-only phases where nothing can be checked. Backend foundations (which have no UI) are verified with the health route and a quick request (Postman/curl) before feature work depends on them.

> **Status (2026-10-25):** Phases 1–3 are built for the web app; feature 16 (Flutter) is deferred by the user. `progress-tracker.md` has the per-feature record.

**Phase 1 is the 30% milestone.** Build it exactly as scoped below. Do not pull 60%/100% work forward. Run `/architect` before any feature with real logic (auth, VAPI, session persistence), and `/review` after each.

Milestone mapping to project modules:
- 30% → Module 1 (Auth & Profile), Module 7 (Backend API & DB), Module 2 partial (VAPI Core basics), interview-setup UI.
- 60% → Module 2 full, Module 3, Module 4, Module 5, Module 9, frontend + dashboard build-out.
- 100% → Module 6 polish/replay, Module 8 (Flutter, optional), integration testing, deployment, final report.

---

# Phase 1 — 30% Milestone  (CURRENT PRIORITY — build exactly this)

Documented 30% deliverables: Auth & Profile (Module 1), Backend API skeleton + MongoDB schema (Module 7), VAPI Core basics — session initiation + transcript retrieval (Module 2), a basic interview UI for type + persona selection, and the SRS/SDD documentation. Feature 00 is already complete.

### 00 Documentation & Modeling  ✅ (already complete)

- SRS and SDD documents.
- System models: Use Case, Class, Sequence, Activity, ER, Package, Deployment.
- These are done — do not regenerate them. They inform the schema and flows below.

---

### 01 Frontend Foundation & App Shell

Scaffold the React app so every later feature slots in cleanly. Tailwind v4 via Vite is already set up.

**Setup:**
- Configure `@/` alias in `vite.config.js` + `jsconfig.json` → `./src`.
- Initialise shadcn/ui for **Vite + JavaScript**; create `components.json`; add base primitives (`button`, `card`, `input`, `label`, `badge`, `dropdown-menu`, `skeleton`).
- Confirm `index.css` holds the Tailwind v4 `@theme` tokens (source of truth: `ui-tokens.md`); add the SmartPrep app tokens (score/persona/status).
- Add `lib/utils.js` with `cn()` (clsx + tailwind-merge).
- Add `config/constants.js`: `INTERVIEW_TYPES`, `PERSONAS`, route paths, score thresholds.

**API layer + state scaffolds (empty but wired):**
- `api/client.js` — axios instance + JWT request interceptor + response/error normalisation.
- `store/useAuthStore.js`, `store/useUIStore.js`, `store/useInterviewStore.js` — initial shapes.

**Routing + shell:**
- React Router with routes for Landing, Login, Register, Dashboard, InterviewSetup, Interview, Report, Profile (placeholders for now).
- `components/layout/Navbar.jsx` (Dashboard · New Interview · Profile) + `AppShell`.
- `components/layout/ProtectedRoute.jsx` (redirects to `/login` when unauthenticated — reads `useAuthStore`).
- A simple Landing page.

**Verify:** app runs, routes navigate, navbar renders with tokens, protected routes redirect.

---

### 02 Backend Foundation & Health  (Module 7)

Stand up the Express API skeleton with clean modular layering.

**Setup:**
- `interview-buddy-backend` as ESM (`"type": "module"`).
- `config/env.js` — read + validate required env vars (`PORT`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, …).
- `config/db.js` — `connectDB()` via Mongoose.
- `app.js` — `helmet`, `cors` (scoped to `CLIENT_ORIGIN`), `express.json`, `morgan`; mount `/api` routes; `GET /api/health`; `notFound` + `errorMiddleware` last.
- `server.js` — `connectDB()` then `app.listen()`.
- Utilities: `utils/asyncHandler.js`, `utils/ApiError.js`, `utils/token.js`.
- Middleware: `error.middleware.js`, `notFound.middleware.js`, `auth.middleware.js` (JWT verify), `validate.middleware.js`.
- `constants/index.js` — `INTERVIEW_TYPES`, `PERSONAS`, `SESSION_STATUS`, `AUTH_PROVIDERS`, `ROLES`.
- `.env.example` documenting every required var.

**Verify:** server boots, connects to MongoDB, `GET /api/health` returns `{ success: true, data: "ok" }`.

---

### 03 MongoDB Schema — Mongoose Models  (Module 7)

Create all five collections from the SDD ER diagram before any data is written.

**Models (`src/models/`):**
- `User` — name, email (unique, indexed), passwordHash (`select: false`), authProvider, oauthId, role, profile `{ academicBackground, targetRoles[], preferredDomains[] }`, isProfileComplete, timestamps.
- `InterviewSession` — user (ref, indexed), type (enum), persona (enum), status (enum, default `created`), vapiCallId, startTime, endTime, timestamps.
- `Transcript` — session (ref, indexed), order, question, answerText, timestamp.
- `ReportCard` — session (ref, unique), relevanceScore, keywordScore, fluencyScore, overallScore, perQuestion[], weakAreas[].
- `CodeSubmission` — session (ref, indexed), code, language (enum), feedback, timestamps.

**Rules applied:** enums from `constants/`, indexes on `user`/`session`/`email`, `timestamps: true`, one ReportCard per session (unique).

**Verify:** models compile; a quick script/insert creates and reads back a User and an InterviewSession.

---

### 04 Auth — Backend  (Module 1)

**Logic:**
- `POST /api/auth/register` — validate body, ensure unique email, bcrypt-hash password, create User, sign JWT, return `{ user, token }` (never the hash).
- `POST /api/auth/login` — verify email + bcrypt compare, sign JWT, return `{ user, token }`.
- `GET /api/auth/me` — protected; returns the current user from `req.user.id`.
- **OAuth 2.0** — Google + GitHub: handle the exchange, upsert a User with `authProvider` + `oauthId`, then issue the **same app JWT**; redirect back to the frontend with the token.
- `auth.middleware` verifies the Bearer token and attaches `req.user`.

**Layering:** `auth.routes → auth.controller → auth.service` (bcrypt, JWT, OAuth all in the service).

**Verify (Postman):** register → login → call `/me` with the token; OAuth round-trip returns a valid app JWT.

---

### 05 Auth — Frontend  (Module 1)

**UI (mock-first, then wire):**
- `Login.jsx` — email + password fields (shadcn `Input`/`Label`/`Button`) + Google/GitHub OAuth buttons.
- `Register.jsx` — name, email, password + OAuth buttons.
- Inline validation errors (`text-destructive text-xs`); submit disabled while loading.

**Logic:**
- `api/auth.api.js` — `register`, `login`, `me`, `oauthRedirect`.
- `useAuthStore` — `setAuth(user, token)`, `logout()`; optionally mirror token to `sessionStorage` for reload survival, rehydrate on app start.
- On success → store auth → redirect to `/dashboard`.
- `ProtectedRoute` now enforces real auth; Navbar shows the user menu + Logout.
- OAuth callback route reads the returned token and stores it.

**Verify:** register/login flows work end-to-end; refresh keeps the session; logout clears it; protected routes gate correctly.

---

### 06 Profile  (Module 1)

**Backend:**
- `GET /api/profile` (protected) — current user's profile.
- `PUT /api/profile` — update `profile` fields; set `isProfileComplete` when required fields are present.
- `profile.routes → profile.controller → profile.service`.

**Frontend:**
- `Profile.jsx` — form for academic background, target roles (tag input), preferred domains (multi-select). Email shown read-only from auth.
- `api/profile.api.js` — `getProfile`, `updateProfile`.
- Dashboard shows a "complete your profile" prompt when `isProfileComplete` is false.

**Verify:** profile saves and reloads; completion flag flips; prompt appears/disappears accordingly.

---

### 07 Interview Setup UI — Type & Persona  (basic interview UI)

The explicitly named 30% UI deliverable. Selection UI first, then create a session on Start.

**UI:**
- `InterviewSetup.jsx` — two steps on one screen:
  - **Type** cards from `INTERVIEW_TYPES`: HR/Behavioral, Python, System Design, Web Development.
  - **Persona** cards from `PERSONAS`: Strict, Friendly, Technical (each with a one-line description).
- Selected card: `border-primary ring-2 ring-ring`; unselected: `border-border`.
- Single primary "Start Interview", disabled until both type and persona are chosen.

**Logic:**
- On Start → `api/interview.api.createSession({ type, persona })` → set `sessionId` in `useInterviewStore` → navigate `/interview/:id`.

**Verify:** both selections required; a session is created and the app navigates to the (placeholder) interview screen.

---

### 08 Interview Session API  (Module 7 + Module 2 support)

Persistence endpoints the interview screen needs.

**Logic:**
- `POST /api/interviews` — create an `InterviewSession` for `req.user.id` with `{ type, persona }`, status `created`.
- `GET /api/interviews/:id` — fetch a session (scoped to the user).
- `POST /api/interviews/:id/transcript` — append/replace `Transcript` entries for the session.
- `POST /api/interviews/:id/end` — set `endTime`, status `completed` (or `interrupted`), store `vapiCallId`.
- `interview.routes → interview.controller → interview.service`; all queries scoped to the user.

**Verify (Postman):** create → get → post transcript → end; a foreign user cannot read the session.

---

### 09 VAPI Core — Basic  (Module 2, partial)

The 30% VAPI scope is **basic session initiation + transcript retrieval** — not the full adaptive duplex pipeline (that's 60%).

**Frontend:**
- `lib/vapi.js` — VAPI web client from `VITE_VAPI_PUBLIC_KEY`.
- `hooks/useVapiSession.js` — `start(assistantConfig)` / `stop()`; wire `call-start`, `speech-start/end`, `message` (final transcript), `call-end`, `error` into `useInterviewStore`.
- `Interview.jsx` — voice orb (speaking/listening state), live transcript panel, session timer, Mute + End controls.
- Build the assistant config's system prompt from the session's type + persona (single builder).
- On `call-end` (and defensively on unmount) → `saveTranscript()` + `endSession()`.

**Backend support:**
- `vapi.service.js` — build session config server-side and/or retrieve the final transcript via the VAPI **private** key when needed.

**Verify:** starting a session connects to VAPI, the AI asks a question aloud, the candidate can answer, the live transcript appears, ending the session persists the transcript and marks it completed. A dropped connection marks the session `interrupted` and saves partial transcript.

> Keep it basic: single-turn/simple Q&A round-trip and transcript persistence prove the pipeline. Full-duplex interruption handling, adaptive follow-ups, and the Web Dev model routing are **60%**.

---

## Phase 1 Feature Count

| # | Feature | Module | Status target |
| - | ------- | ------ | ------------- |
| 00 | Documentation & Modeling | — | ✅ done |
| 01 | Frontend Foundation & App Shell | — | 30% |
| 02 | Backend Foundation & Health | 7 | 30% |
| 03 | MongoDB Schema | 7 | 30% |
| 04 | Auth — Backend | 1 | 30% |
| 05 | Auth — Frontend | 1 | 30% |
| 06 | Profile | 1 | 30% |
| 07 | Interview Setup UI | 3 (UI) | 30% |
| 08 | Interview Session API | 7/2 | 30% |
| 09 | VAPI Core — Basic | 2 | 30% |

---

# Phase 2 — 60% Milestone

Build only after Phase 1 is complete and reviewed.

### 10 VAPI Full-Duplex + Dynamic Questioning  (Modules 2, 3)
- Full-duplex voice: real-time VAD, natural interruptions, turn-taking.
- Adaptive follow-up questioning driven by the candidate's actual answers.
- Persona system tunes tone/pacing/question style; question banks by type + difficulty injected into the system prompt.

### 11 Web Development Subject Model + Routing  (Module 9)
- Fine-tune the Web Dev question/answer-scoring model (parameter-efficient / LoRA).
- Stand up the FastAPI inference server (`WEBDEV_MODEL_URL`).
- Route Web Development sessions to the fine-tuned model in `interview.service`; GPT-4o for all other domains; graceful fallback on failure.

### 12 Live Coding & Technical Workspace  (Module 4)
- Inline code editor (syntax highlighting, languages: Python/Java/C++/JavaScript) appears on coding questions.
- Submit → GPT-4o evaluation (logic, syntax, readability); feedback delivered via voice + text.
- Persist `CodeSubmission` records.

### 13 Analytics & Scoring Engine  (Module 5)
- Python NLP pipeline: NLTK keyword coverage vs domain corpus; cosine similarity (answer embedding vs ideal-answer benchmark); fluency from speech-rate + filler frequency.
- Composite per-answer → averaged → `ReportCard`.
- `scoring.service` invokes it after a session ends.

### 14 Report Card UI + Frontend Build-out + Dashboard v1  (Modules 5, 6)
- Report Card page: overall gauge, three sub-score bars, per-question breakdown, weak areas.
- Dashboard v1: recent sessions, basic progress.
- Polish auth/profile/setup/interview screens.

---

# Phase 3 — 100% Milestone

### 15 Dashboard & Progress Tracking + Replay  (Module 6)  ✅
- Trend lines by interview type; session history; replay with synchronized transcript highlighting.
- Built as: `GET /api/progress` (pure `computeProgress`), Recharts dashboard, `/history` (filters, pagination, delete), `/replay/:id` (VAPI recording + timestamps captured at call end, browser timings, or estimated timeline).

### 16 Mobile App (Flutter) — optional  (Module 8)  ⏸ deferred by the user
- Only if time allows and explicitly scoped. Mirrors core web flows against the same REST API.

### 17 Integration Testing, Deployment & Final Report  ✅
- End-to-end testing; deploy frontend (Vercel/Netlify), API (Render/Railway/EC2 + MongoDB Atlas), FastAPI model server.
- Final report + 100% presentation.
- Built as: API integration test + unit tests (57 total) + GitHub Actions CI; `DEPLOYMENT.md` + `render.yaml` + `vercel.json` + Dockerfiles/compose (model service on a Hugging Face Space); thesis chapters 5–7 in `project-details/`.

---

## Total Feature Count

| Phase | Features |
| ----- | -------- |
| Phase 1 — 30% Milestone | 9 (+ docs) |
| Phase 2 — 60% Milestone | 5 |
| Phase 3 — 100% Milestone | 3 |
| **Total** | **17 (+ docs)** |
