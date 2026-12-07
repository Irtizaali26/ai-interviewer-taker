# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next. Use `/remember save` at the end of a working session and `/remember restore` at the start of the next.

All three milestones are built, including the optional Android app (feature 16).

---

## Current Status

**Phase:** Phase 3 — 100% Milestone (web app complete, 2026-10-25)
**Last completed:** Feature 15 (progress tracking, history, replay) and Feature 17 (integration testing, CI, deployment setup, final report chapters 5–7).
**In progress:** nothing.
**Next:** run the app on the user's phone (`run-mobile.ps1`), deploy with `DEPLOYMENT.md` (needs the user's accounts), and fix VAPI recording storage if audio replay is wanted.

**History of updates**
- 2026-09-30 (60%): Features 10–14 — Database (DBMS) subject on the FastAPI model service (fine-tuned FLAN-T5, 1,793-question bank), scoring engine, Report Card, Dashboard v1, coding workspace, difficulty levels.
- 2026-10-01: the service loads the merged fine-tuned FLAN-T5 from `smart_prep_Model/`; code review moved to Gemini Flash.
- 2026-10-03: transcript segmentation before scoring (13b); Gemini grading for open interview types (13c).
- 2026-10-25 (100%): features 15 + 17, below.
- 2026-10-26: feature 16 — Android app (Flutter), verified on an emulator incl. a live voice call.

---

## Progress — Phase 1 (30% Milestone)

### Documentation
- [x] 00 SRS, SDD, and system modeling

### Foundation
- [x] 01 Frontend Foundation & App Shell
  - [x] Vite + React project created
  - [x] Tailwind v4 wired via Vite; `index.css` theme tokens present
  - [x] `@/` alias (vite.config.js + tsconfig.json `paths` — no separate jsconfig.json needed, same effect)
  - [x] shadcn/ui initialised (components.json + base primitives: button, card, input, label, badge, dropdown-menu, skeleton — all `.jsx`, no TypeScript)
  - [x] SmartPrep app tokens added to `@theme` (score/persona/status); removed broken `@import "shadcn/tailwind.css"`
  - [x] `lib/utils.js` (cn) + `config/constants.js`
  - [x] `api/client.js` + Zustand store scaffolds (useAuthStore with sessionStorage rehydrate, useUIStore, useInterviewStore)
  - [x] React Router + Navbar + AppShell + ProtectedRoute + Landing (all 8 routes wired to thin placeholder pages)
- [x] 02 Backend Foundation & Health (Express, env, db, middleware, health route)
  - [x] ESM conversion; deps: express, mongoose, dotenv, cors, helmet, morgan, zod, jsonwebtoken
  - [x] `config/env.js` (fail-fast on missing `MONGODB_URI`/`JWT_SECRET`) + `config/db.js` (`connectDB`)
  - [x] `utils/` (ApiError, asyncHandler, token) + `middleware/` (error, notFound, auth, validate-zod)
  - [x] `constants/index.js` (INTERVIEW_TYPES, PERSONAS, SESSION_STATUS, AUTH_PROVIDERS, ROLES, CODE_LANGUAGES)
  - [x] `routes/index.js` + `GET /api/health`; `app.js` + `server.js`; `.env.example`
  - [x] Verified: fail-fast env, health route + 404 error-envelope (app-level). Live Atlas connect not yet verified (DNS SRV `ECONNREFUSED` on dev machine — network/whitelist, not code).

### Database
- [x] 03 MongoDB Schema — Mongoose models (User, InterviewSession, Transcript, ReportCard, CodeSubmission)
  - [x] All five schemas pure (no business logic) — enums sourced from `constants/index.js`
  - [x] `User.profile` embedded sub-doc; `passwordHash` `select: false`; no bcrypt/hooks on the model (lives in auth.service, feature 04)
  - [x] Indexes: `User.email` (unique), `InterviewSession.user`, `Transcript.session`, `ReportCard.session` (unique), `CodeSubmission.session`
  - [x] `models/index.js` barrel export
  - [x] Verified: compile/registration smoke test (import all five, `mongoose.modelNames()`, `validateSync()` on valid + invalid docs)
  - [x] Verified: live insert/read round-trip against local MongoDB (`User` + `InterviewSession`)

### Auth & Profile (Module 1)
- [x] 04 Auth — Backend (register/login/me, JWT, Google + GitHub OAuth, auth middleware)
  - [x] `bcryptjs` password hashing; `axios` for the OAuth token/profile exchange
  - [x] `POST /api/auth/register` (409 on duplicate email), `POST /api/auth/login` (401 on bad credentials or OAuth-only account), `GET /api/auth/me` (behind `requireAuth`)
  - [x] `validators/auth.validator.js` (zod: name/email/password rules)
  - [x] OAuth structure: Google + GitHub authorize + callback routes, account-linking-by-email upsert — **coded but not live-tested** (no real `GOOGLE_/GITHUB_CLIENT_*` credentials yet); verified redirects behave correctly (missing code → error redirect, unsupported provider → 400)
  - [x] `config/env.js` extended with optional OAuth config (not in `REQUIRED_VARS` — server still boots without them)
  - [x] Verified (curl): register → login → `/me` full round-trip; `passwordHash` never appears in any response; test user cleaned up after verification
- [x] 05 Auth — Frontend (login/register UI, OAuth buttons, useAuthStore, protected routes, redirect)
  - [x] `api/auth.api.js` — `register`, `login`, `me`, `oauthStartUrl(provider)`
  - [x] `components/auth/LoginForm.jsx`, `RegisterForm.jsx` (client-side validation mirrors backend zod rules), `OAuthButtons.jsx` (full-page redirect, never axios)
  - [x] `pages/Login.jsx`, `Register.jsx` rewritten as thin Card compositions; `pages/OAuthCallback.jsx` new (reads `?token`/`?error`, calls `/me`, `setAuth`, redirects)
  - [x] `ProtectedRoute.jsx` captures `location` via `state={{ from: location }}`; Login/Register read it back and return the user to their intended page (fallback `/dashboard`)
  - [x] `config/constants.js` — added `ROUTES.OAUTH_CALLBACK`; `App.jsx` — registered the new public route
  - [x] Verified: `npm run lint` and `npm run build` pass clean. **Not verified**: interactive browser click-through (register → login → protected-route bounce-back → OAuth redirect) — skipped this session at the user's request; do a manual pass before considering feature 05 fully signed off.
- [x] 06 Profile (backend GET/PUT + Profile page UI + completion flag)
  - [x] `validators/profile.validator.js` (zod: partial patch, all fields optional, non-empty body required, `preferredDomains` values restricted to `INTERVIEW_TYPES`)
  - [x] `services/profile.service.js` — `getProfile`, `updateProfile` (merges patch into existing `profile`, recomputes `isProfileComplete` from the merged result, never trusts the client's flag)
  - [x] Extracted `utils/sanitizeUser.js` (was private to `auth.service.js`) since profile.service now needs the same logic
  - [x] `controllers/profile.controller.js`, `routes/profile.routes.js` mounted at `/api/profile` in `routes/index.js`
  - [x] `api/profile.api.js` (getProfile/updateProfile); `components/profile/ProfileForm.jsx`; `pages/Profile.jsx` (fetches on mount, `setAuth` on save so the store/Dashboard react immediately)
  - [x] Dashboard "Complete your profile" `Card` — shown only when `user.isProfileComplete === false`
  - [x] Verified: `npm run lint` + `npm run build` clean. Backend verified end-to-end via curl (register → GET incomplete → PUT partial roles → PUT partial domains → PUT academicBackground flips `isProfileComplete` to true → invalid domain 400 → empty body 400 → no-auth 401). **Not verified**: interactive browser click-through of `/profile` and the Dashboard prompt — skipped this session at the user's request in favor of the curl-level check; do a manual pass before considering feature 06 fully signed off.

### Interview (basic)
- [x] 07 Interview Setup UI — type & persona selection
  - [x] `validators/interview.validator.js` (zod: `type`/`persona` enums), `services/interview.service.js` (`createSession`), `controllers/interview.controller.js`, `routes/interview.routes.js` mounted at `/api/interviews` — only `POST /` implemented (pulled forward from feature 08); `GET`/`transcript`/`end` remain in feature 08
  - [x] `api/interview.api.js` (`createSession`); `config/constants.js` — added `PERSONA_DESCRIPTIONS`
  - [x] `pages/InterviewSetup.jsx` rebuilt: selectable `<Card>` grids (type ×4, persona ×3 with description), Start button disabled until both chosen, creates session → `useInterviewStore.setSession` → navigates to `/interview/:id`
  - [x] Ran `/imprint` — added InterviewSetup Card-toggle entry to `ui-registry.md` (sibling of `ProfileForm`'s pill-toggle, same selected/unselected tokens)
  - [x] Verified: `npm run lint` + `npm run build` clean. Backend verified end-to-end via curl (valid create → session persisted scoped to user; invalid type → 400; missing persona → 400; no-auth → 401); test user/session cleaned up after. **Not verified**: interactive browser click-through of `/interview/setup` (card selection clicks, Start-disabled state, navigation on success) — skipped this session at the user's request, same pattern as features 05/06.
- [x] 08 Interview Session API (get / transcript / end — create already done in 07)
  - [x] `validators/interview.validator.js` — added `saveTranscriptSchema` (`entries: [{order, question, answerText}]`) and `endSessionSchema` (`status?: completed|interrupted` default `completed`, optional `vapiCallId`)
  - [x] `services/interview.service.js` — shared `findOwnedSession(userId, sessionId)` guard (invalid id or wrong owner → 404, never 403); `getSession` (session + ordered transcript), `saveTranscript` (delete-all + bulk-insert replace, sets `startTime` + flips `created → in_progress` on first write), `endSession` (sets `endTime`/`status`/optional `vapiCallId`; no-ops if already terminal — added after `/review` caught this was planned but missing)
  - [x] `controllers/interview.controller.js` — `getSession`, `saveTranscript`, `endSession`; `routes/interview.routes.js` — `GET /:id`, `POST /:id/transcript`, `POST /:id/end`, all behind `requireAuth`
  - [x] Verified: `/review` found + fixed 1 Important issue (terminal-status guard), 2 Minor issues left as-is by developer choice (non-atomic transcript replace, no duplicate-order guard). Backend verified end-to-end via curl: full happy path (register → create → GET empty → POST transcript → GET in_progress → POST end completed → GET final state correct), negative cases (foreign-user 404 ×3, malformed id 404, invalid status 400, no-auth 401), double-`end` does not downgrade a completed session. Test data cleaned up after both verification runs.
- [x] 09 VAPI Core — basic (session init + live transcript + persistence)
  - [x] `lib/vapi.js` (VAPI web client singleton), `config/assistantConfig.js` (single system-prompt builder from type + persona), `lib/transcriptMapper.js` (folds VAPI's flat role-tagged stream into `{order, question, answerText}` pairs at save time; candidate speech before any question is dropped, not fabricated into a fake question)
  - [x] `hooks/useVapiSession.js` — wires `call-start`/`speech-start`/`speech-end`/`message`(final)/`call-end`/`error` into `useInterviewStore`; `start`/`stop`/`toggleMute`; persists transcript + ends session on clean end, on error, and defensively on mid-call unmount
  - [x] `pages/Interview.jsx` — fetches session (+ restores any previously saved transcript) on mount, voice orb (speaking/listening), live transcript panel, session timer, Begin/Mute/End controls; `App.jsx` gained an `InterviewRoute` wrapper keying `<Interview key={id}>` so id-to-id navigation fully remounts instead of leaking stale state
  - [x] Backend `vapi.service.js` **deliberately not built** — basic scope captures the transcript live from web-SDK events and builds the config client-side, so the VAPI private key is genuinely unused this feature; `vapiCallId` is saved so server-side retrieval can be added in feature 10 if needed
  - [x] Ran `/code-review` (high effort, 8 finder angles) — 10 findings, 8 fixed this session: saved transcript not restored on load, stale session state on id-to-id nav (fixed via the `key={id}` wrapper above), `persistAndEnd` swallowing errors/blocking retry, End-then-navigate race mislabeling `completed` as `interrupted`, `error` event leaving session stuck at `in_progress` forever, mute state leaking across sessions via the singleton, fabricated placeholder text in the transcript mapper, `speaking` not reset on new session. 2 left as-is (low severity, no behavior change): redundant unused `sessionMeta.status` field, hand-written cancelled-flag fetch effect (matches existing `Profile.jsx` convention, not worth a shared hook yet). `npm run lint` + `npm run build` clean after every fix.
  - [x] Ran `/imprint` — added Interview voice-orb + live-transcript-panel + `max-w-2xl` page-width-tier entries to `ui-registry.md`
  - **Two real bugs found only during live browser testing** (not caught by lint/build/review, since both are runtime-only failures): (1) `@vapi-ai/web`'s CJS build sets `__esModule` via `Object.defineProperty` rather than a literal assignment, which esbuild's static interop detection misses — Vite's pre-bundled chunk exported the raw CJS exports object instead of the unwrapped class, so `import Vapi from "@vapi-ai/web"` bound `Vapi` to an object, not a constructor (blank white screen, "Vapi is not a constructor" in console). Fixed in `lib/vapi.js` by pulling `VapiModule.default ?? VapiModule`. (2) The mute-state-reset fix above originally called `vapi.setMuted(false)` *before* `vapi.start()`, but the SDK's internal Daily call object doesn't exist until `start()` resolves — `setMuted` threw "Call object is not available." on every "Begin Interview" click. Fixed by moving the reset to after `vapi.start()` resolves.
  - Verified live by the user during the 60% milestone (AI speaks, candidate answers, transcript persists, `completed`/`interrupted` statuses) — 20 real calls are in the local database.

---

## Progress — Phase 2 (60% Milestone)

- [x] 10 Dynamic Questioning — difficulty (easy/medium/hard) on sessions + setup step 3; persona + difficulty in the VAPI prompt; subject-model question plan injected into the prompt (asked in order, ≤1 follow-up each); interruption instruction. Full-duplex/VAD is VAPI's native behaviour.
- [x] 11 Subject model + FastAPI routing — **subject is Database (DBMS), not Web Development** (user decision). `smartprep-model-service/` (FastAPI): `/questions`, `/score`, `/generate`, `/health`; the merged fine-tuned FLAN-T5 (`smart_prep_Model/`) loads in a background thread; routing via `SUBJECT_MODEL_TYPES` in `interview.service`; graceful fallback (GPT-4o questions, JS scorer). (The earlier untrained-LoRA blocker was resolved on 2026-10-01.)
- [x] 12 Live Coding Workspace — `CodingPanel` (textarea editor, 4 languages), `POST /api/interviews/:id/code`, Gemini review when `GEMINI_API_KEY` set else offline structural check; `CodeSubmission` gained `question/score/reviewer`.
- [x] 13 Analytics & Scoring Engine — Python: NLTK-stemmed keyword coverage, TF-IDF relevance vs ideal answer, fluency (wpm from transcript timestamps + filler words + length), model grade blend; `scoring.service` generates the ReportCard in the background on `end` and on demand via `GET /api/reports/:id`.
- [x] 13b Transcript segmentation (scoring fix) — `segmentation.service` splits the saved transcript into clean question/answer pairs before scoring. Gemini (`gemini.service`, fixed `responseSchema`, temperature 0, model fallback chain, one repair retry) labels turns **by number only**; `utils/transcriptSegmentation.js` validates the labels strictly and rebuilds every pair from the original text. Planned (DBMS) interviews pass the plan + planned follow-ups as context and score exactly the planned questions that were asked, in bank wording; open interviews pass the domain scope. Fallbacks: plan markers (DBMS) / rules (others). Labels are stored on `ReportCard.segmentation` and reused on re-score (same transcript hash → same result). Unit tests: `npm test` in the backend (11 tests). Verified live: 11-entry DBMS transcript → 5 questions, HR 7 entries → 3, re-score identical, Gemini-off fallback, browser flow 16/16.
- [x] 13c Gemini answer grading for open interview types — `answerGrading.service` + `utils/answerGrading.js`. One Gemini call per interview (fixed `responseSchema`, temperature 0, repair retry): per question, 3-6 expected key points (derived from the question alone) with covered flags, relevance 0-100, grade 0-10 and feedback. Code computes the report metrics with the Database formulas: keyword = % key points covered, fluency = same pace/filler/length formula, content = 50% (0.55·relevance + 0.45·keyword) + 50% grade, overall = 0.8·content + 0.2·fluency. Grades stored on `ReportCard.aiGrading`, reused on re-score. Fallback when Gemini can't grade: the model service's rule metrics (previous behaviour), then the JS scorer. Database scoring unchanged. Report shows "AI-graded (Gemini)" + "AI grade: x/10"; the key-points toggle now also shows when every point was covered. Verified live: correct/wrong/prompt-injection Python answers 92/17/19 (rule scorer gave 64/53/33), HR strong/weak 96/26, re-score identical, Gemini-off fallback, browser checks.
- [x] 14 Report Card UI (gauge, bars, per-question breakdown with reference answer, weak areas/strengths, re-score) + Dashboard v1 (real stats, per-subject progress, recent sessions) + `GET /api/interviews` list.
- Verified: model service + scoring (DBMS test split: 100% question match, r=0.95 vs dataset scores), backend services with model service up/down, validation/auth, frontend lint + build, headless render of Setup/Interview/Report/Dashboard (desktop + mobile, no console errors). **Not verified:** MongoDB round-trip, live VAPI call, trained-model outputs (no MongoDB/mic/HF access in the build environment) — run the checklist in `USER_GUIDE.md` §9.

## Progress — Phase 3 (100% Milestone)

- [x] 15 Dashboard & Progress Tracking + Replay (Module 6)
  - [x] **Progress API** `GET /api/progress` → `progress.service` + pure `utils/progressStats.computeProgress()`: totals (sessions, completed/interrupted, average/best/latest score, improvement = last-3 vs first-3 scored average, practice minutes, this week, day streak), chronological score timeline, per-type average/best/latest/change, sub-score averages, 8-week activity, recurring weak areas/strengths (case-insensitive counts). Practice minutes use the recorded call length, else the start→end span, never below the summed measured answer time. (Older sessions had start≈end because `startTime` was stamped when the transcript was saved at call end — fixed: it is now back-dated by the browser-measured call length.)
  - [x] **Dashboard rebuilt**: 7 stat tiles, Recharts score-trend line chart (type filter, overall vs sub-score view, dots coloured per type, click → report, strong-band reference line), per-subject progress with change since first, weekly activity bar chart, "What to practise next" (recurring weak areas/strengths), 5 recent sessions + "View all".
  - [x] **History** `/history`: `GET /api/interviews` now takes `type`, `status`, `sort`, `page`, `limit` (zod `validateQuery`; returns `{sessions, total, page, pages}`); pill filters, pagination, per-row Report/Replay/Open, two-step inline delete. `DELETE /api/interviews/:id` cascades transcripts, report and code submissions.
  - [x] **Replay** `/replay/:id` + `GET /api/interviews/:id/replay`: timeline of `{role, text, startSec, endSec}` turns from three sources — `vapi` (recording + exact timestamps copied by `replay.service.captureAfterCall` at +8/20/60 s after `end`, plus one late try on GET while inside the plan's 14-day call-history window), `client` (browser-captured turn timings sent with the transcript), `estimated` (rebuilt from Q/A pairs for pre-replay sessions). Stored on `InterviewSession.replay`. Page: audio or virtual clock (`useReplayPlayback`, falls back automatically if the recording link fails), segment timeline scrubber, synced highlighted transcript (binary-search `activeTurnIndex`), click-to-seek, 1–2× speed, Space/←/→ shortcuts, "follow playback" toggle. Linked from Report, History and the ended Interview screen.
  - [x] VAPI assistant config enables recording (`artifactPlan: { recordingEnabled: true, recordingFormat: "mp3" }`).
  - [x] Verified against the real local database: progress totals/timeline/byType/weak areas, estimated replay of a real HR call, history filters — plus headless Chrome screenshots at 1366px and 390px (no console errors, no horizontal overflow) in dev and in the production build.
- [x] 16 Mobile App (Flutter, Android) — `smartprep-mobile/` (2026-10-26)
  - [x] **Scope:** every website feature against the same Express API + MongoDB: login/register (same zod-equivalent validation), Google/GitHub via deep link, splash with saved-login restore (Retry / Server settings when the server is unreachable), dashboard (stat tiles, fl_chart score trend with type filter / sub-scores / tap→report, subject progress, weekly activity, focus areas, recent sessions), interview setup, **live voice interview**, coding workspace (re_editor + re_highlight, spoken review), report card (gauge, bars, per-question, key points, re-score), history (filters, sort, infinite scroll, pull-to-refresh, delete), replay (just_audio or virtual clock, segmented timeline, ±10 s, 1–2×, tap-to-seek, follow), profile, light/dark/system theme, launcher icon.
  - [x] **Architecture:** `lib/core/` (ApiClient on dio with the `{success,data}` contract, json helpers, env via `--dart-define`, constants mirroring the web, go_router with auth redirects + bottom nav, secure token storage, settings, theme converted from the oklch tokens) + `lib/features/<feature>/{data,providers,screens,widgets}` with Riverpod 3.
  - [x] **Voice:** own client `voice_client.dart` on `daily_flutter` (VAPI's Flutter SDK 0.1.0 casts `assistantId`/`assistantOverrides`/`monitor`/`transport` from the create-call response, which a transient assistant doesn't return). Same protocol: POST /call/web with the public key → join the Daily room → `playable` handshake → app messages (`listening`, `speech-update`, `transcript`). Speakerphone by default. `assistant_config.dart` and `transcript_mapper.dart` are line-by-line ports of the web builders. `LiveInterviewController` persists exactly once (End, 10-min cap, drop → interrupted, leaving the screen; leave confirmation dialog).
  - [x] **Backend change:** `GET /api/auth/:provider?client=mobile` sets an `oauth_client` cookie; the callback then redirects to the fixed `MOBILE_OAUTH_REDIRECT` (`smartprep://oauth`) instead of the website. Integration test added (47 backend tests).
  - [x] **Tests:** `flutter analyze` clean; `flutter test` 23 — unit (mapper, replay math, formatting, URL normalising, validators, prompt builder, ApiClient envelope/token/401/errors via a fake dio adapter, model parsing) + 6 full-app widget flows against a fake backend (login validation→dashboard, dashboard analytics, history delete, setup→interview, report expand, replay playback). The widget tests caught 4 real row overflows (fixed with Wrap/Flexible). CI job added.
  - [x] **Verified on an Android 15 emulator against the real backend + MongoDB:** login, dashboard analytics/charts, history, report card (real Gemini grades), replay playback with highlighting, setup → **live VAPI call** (interviewer spoke, live transcript, End → transcript + `completed` saved, backend captured the VAPI timeline: `replay.source = "vapi"`), profile, dark mode, launcher icon, token survives reinstall.
  - **Known limitation:** VAPI on this account stores recordings in a **private Cloudflare R2 bucket** — the recording URLs return HTTP 400 without the bucket's credentials (even with the VAPI private key), so web and mobile replay fall back to the timestamped text timeline. Fix on the VAPI side (public bucket/custom domain, or remove the custom storage provider) — no code change needed.
  - **Needs the user:** run on the physical phone (`run-mobile.ps1`), Google/GitHub sign-in on the phone (needs the deployed HTTPS backend).
- [x] 17 Integration testing, deployment, final report
  - [x] **Tests: 57 automated.** Backend 46 (`npm test`): 32 unit (segmentation, grading, replay timeline, progress stats) + 14 API integration (`test/api.integration.test.js`: real app on a throwaway `smartprep_test` DB, full journey over HTTP, ownership 404s, cascade delete, rate limit, history validation, and a **fake VAPI server** covering the recording-capture path). Frontend 11 (Vitest: transcript mapper, replay sync, formatting, score bands). Lint + production build clean.
  - [x] **CI**: `.github/workflows/ci.yml` — backend tests against a MongoDB service container, frontend lint/test/build, model-service boot + question-bank smoke test.
  - [x] **Production hardening**: multi-origin CORS (`CLIENT_ORIGIN` comma list), `trust proxy` in production, `x-powered-by` off, 1 MB JSON limit, in-memory rate limit on register/login (20 / 15 min / IP), 4xx logged as one line (stack traces only for 5xx), model-service shared secret (`API_KEY` ↔ `MODEL_SERVICE_API_KEY`, `X-API-Key` header, constant-time compare), orphan guards (scoring/replay never resurrect a deleted session).
  - [x] **Frontend hardening**: lazy-loaded signed-in pages (charts + VAPI SDK in their own chunks), `ErrorBoundary`, 404 page, `<title>`/meta description, Base UI `nativeButton` handled centrally in `Button`.
  - [x] **Deployment**: `DEPLOYMENT.md` (Atlas → Hugging Face Space for the model → Render API → Vercel web → OAuth URLs → smoke test), `render.yaml`, `vercel.json`, Dockerfiles for all three apps, `docker-compose.yml` (full stack); the model service can load weights from the Hugging Face Hub (`MODEL_REPO`). Docker files are **not built locally** (Docker isn't installed on the dev machine) — the Vercel/Render/HF path is primary.
  - [x] **Leftovers from 60% closed**: syntax-highlighted code editor (react-simple-code-editor + Prism, token-based colours) and spoken code-review feedback (`notifyInterviewer` → `vapi.send({ type: "add-message" })`).
  - [x] **Final report**: chapters 5–7 (Implementation, Testing & Evaluation, Conclusion & Future Work) in `project-details/SmartPrep_Thesis_Report_Ch1-7.docx (+ PDF)`.
  - **Not verified (needs the user):** a live deployment (accounts required); a fresh live VAPI call exercising the new recording capture end-to-end (VAPI shows no calls in the last 14 days, so the path was tested against a fake VAPI server); live Google/GitHub OAuth on production URLs.

---

## Legend

`[x]` done · `[~]` in progress · `[ ]` not started

---

## Decisions Made During Build

- Stack is **React + Vite (JavaScript)** frontend and **Node/Express + Mongoose** backend as two separate apps — supersedes the Next.js/TypeScript/Flutter-first descriptions in the older proposal/SRS/SDD.
- State via **Zustand**; all HTTP through a dedicated **`src/api/`** service layer (axios); UI via **Tailwind v4 + shadcn/ui** using semantic tokens from the existing `index.css` (blue primary + Inter).
- Flutter mobile app was deferred until the website was finished, then built on 2026-10-26 — **Android only** (user decision), same API + database, no direct DB access from the app.
- **Replay data is copied at call end**, not fetched on demand: the VAPI plan keeps call history for 14 days only.
- **Model service is hosted on a Hugging Face Docker Space** (needs ~2 GB RAM, more than free Node hosts); weights come from a Hub model repo.
- **Progress analytics are computed server-side in one endpoint** (`/api/progress`) from a pure, unit-tested function.
- **New frontend deps** (approved in `code-standards.md`): `recharts` (charts), `react-simple-code-editor` + `prismjs` (editor), `vitest` (dev).

- **60%: fine-tuned subject is Database (DBMS)** (user request), served by `smartprep-model-service` (FastAPI). "OOP" in the SRS/SDD was a misprint (user has updated the SRS).
- **Questions for DBMS come from the curated dataset bank; the fine-tuned model grades answers** (`QUESTION_SOURCE=bank`). Model-written questions are possible (`QUESTION_SOURCE=model`) but have no reference answer to grade against.
- **Open interview types are graded by Gemini, the Database type by the fine-tuned model.** Gemini judges content only (key points, relevance, grade); every report number is computed by code with the same formulas as the Database path, so engines stay comparable.
- **Transcript segmentation:** Gemini returns turn numbers only — never text — so it cannot reword what the candidate said; code is the source of truth and the fallback. Only planned questions that were actually asked are scored (an interrupted interview is not penalised for questions it never reached).
- **Model service is optional at runtime**: every call from the backend is failure-tolerant (null → fallback), so the app never breaks when it is down.
- **Prompt format for the fine-tuned model lives in `smartprep-model-service/prompts.json`** and must match the training notebook.

_Add new decisions here as they are made._

---

## Notes

_Add workarounds, gotchas, and anything that differs from the context files here as the build progresses (e.g. exact VAPI event names once verified against the live SDK)._

- **shadcn flavor is `@base-ui/react`, not Radix.** `components.json` uses style `base-nova` / baseColor `mist`. Polymorphic components (`Button`, `Badge`) take a `render={<Element />}` prop, not Radix's `asChild` — e.g. `<Button render={<NavLink to="/login" />}>Get Started</Button>`.
- **shadcn CLI generated `button.tsx` / `lib/utils.ts` initially** despite `components.json` having `"tsx": false` (pre-existing from before feature 01 started). Converted both to `.jsx`/`.js` by stripping type annotations; all primitives added since are correctly `.jsx`.
- **Backend runs Express 5 + Mongoose 9** (installed fresh in feature 02). Express 5 auto-forwards async errors, but `asyncHandler` is still used for consistency with the code standards. Mongoose 9's `connect()` needs no legacy options.
- **Validation lib is `zod`** (chosen over joi). `validate(schema)` middleware uses `schema.safeParse(req.body)`, replaces `req.body` with parsed data, and throws `ApiError(400, ...)` with joined issue messages. Per-resource schemas go in `src/validators/`.
- **Dev DB switched to local MongoDB** (`mongodb://127.0.0.1:27017/smartprep`) — Atlas was tried first but the `mongodb+srv://` SRV DNS lookup was refused (`querySrv ECONNREFUSED`) on the dev machine; switched to local instead of debugging DNS/whitelisting. Requires a local `mongod` running. `.env.example` documents both options (local default, Atlas commented as an alternative). Live connection against local Mongo not yet verified — do that before relying on it.
- **`GET /api/health`** returns `{ success:true, data:{ status:"ok", db:"connected"|"disconnected" } }` — `db` (from `mongoose.connection.readyState`) is nested inside `data` to respect the `{success,data,error}` envelope invariant (fixed after `/review` flagged it as a top-level field originally).
- **Mongoose connection** (`config/db.js`) also registers `on('error')`/`on('disconnected')` listeners after the initial connect, so a runtime network blip logs instead of crashing the process with an unhandled `EventEmitter` error.
- **Feature 03 models are code-complete but DB-unverified.** Compile/registration smoke test passed (all five register, schema validation/enum enforcement works) but no real Mongo instance was available to insert/read against. Do a real round-trip test as soon as MongoDB is running — don't assume the schemas are bug-free against a live driver just because they pass local validation.
- **`/review` on feature 03 found + fixed:** `.env`'s `MONGODB_URI` line was missing its `=` (dotenv silently failed to parse it — `process.env.MONGODB_URI` was `undefined`, causing the fail-fast check to correctly block boot). Also removed a redundant `index: true` alongside `unique: true` on `User.email` (the latter already builds a unique index), and dropped an undocumented `{ timestamps: true }` from `ReportCard` to match the spec exactly.
- **Dev DB switched back to local MongoDB** (`mongodb://127.0.0.1:27017/smartprep`) after an Atlas attempt. As of this session, **no local MongoDB is actually running** — no `mongod` process, no Windows service (checked via `Get-Service *mongo*` — zero matches), nothing listening on port 27017 — despite it being expected to be installed as a service. User is restarting their machine to sort this out. **Next session: verify the MongoDB service exists and is running before trusting any DB-dependent feature** (health route `db` status, feature 03 round-trip, feature 04 auth).
- **Feature 04 OAuth is structurally complete but live-untested.** Google/GitHub authorize + callback routes, token exchange, and account-linking-by-email are coded in `auth.service.js`, but `GOOGLE_CLIENT_ID/SECRET` and `GITHUB_CLIENT_ID/SECRET` are still empty in `.env` — do a real round-trip (register a Google Cloud OAuth app + a GitHub OAuth app, fill in `.env`, hit `/api/auth/google` and `/api/auth/github` in a browser) before relying on it in feature 05's OAuth buttons.
- **`api/client.js`'s response interceptor had a latent bug since feature 01**: it only unwrapped axios's own `res.data`, not the app's `{success,data}` envelope, so every `api/*.js` function was actually returning `{success,data}` instead of the documented unwrapped `data`. Nothing exercised it until feature 05's real endpoints. Fixed the interceptor itself (`res.data.data`) rather than patching around it in `auth.api.js`, so all `*.api.js` files (present and future) can rely on the "returns unwrapped data" contract in `code-standards.md` as written.
- **CJS default-export interop (again):** `react-simple-code-editor` hit the same esbuild interop problem as `@vapi-ai/web` — the default import was the raw exports object, so the editor crashed only at runtime ("Element type is invalid ... got: object"). Fixed in `CodeEditor.jsx` with `Module.default ?? Module` (also applied to `prismjs/components/prism-core`). For any new CommonJS-only package: check it in the browser, not just with lint/build.
- **Base UI `nativeButton`:** `<Button render={<NavLink/>}>` renders an `<a>`; Base UI logs an a11y error unless `nativeButton={false}`. `components/ui/button.jsx` now sets it automatically when `render` isn't a `<button>`.
- **Lint rule `react-hooks/set-state-in-effect`:** don't `setLoading(true)` inside an effect; use `hooks/useApiResource(key, load)`, which derives `loading` from "result belongs to an older key".
- **`buttonVariants`/`badgeVariants` live in sibling `*-variants.js` files** (`button-variants.js`, `badge-variants.js`), not inline in the component file. The shadcn CLI's default output colocates them, which trips `eslint-plugin-react-refresh`'s `only-export-components` rule (the rule's `allowConstantExport` doesn't cover a `cva()` function result). If re-running `npx shadcn add button` in the future, re-split the variants export again rather than disabling the lint rule.
