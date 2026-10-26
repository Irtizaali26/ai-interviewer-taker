# Architecture

SmartPrep's main clients are two separate applications that talk only over a REST API (a third, the Android app in `smartprep-mobile/`, uses the same API — see the section at the end): a **Vite + React SPA** (`interview-buddy-frontend`) and a **Node + Express + Mongoose API** (`interview-buddy-backend`). There is no fullstack framework, no SSR, and no shared runtime. Keep the boundary between them strict.

---

## Stack

| Layer | Tool | Purpose |
| ----- | ---- | ------- |
| Frontend framework | React 19 + Vite | SPA, fast dev server, build |
| Language | JavaScript (ESM, `.jsx`/`.js`) | Throughout (no TypeScript) |
| Styling | Tailwind CSS v4 + shadcn/ui | Tokens via `@theme`, primitives via shadcn |
| Client state | Zustand | Auth, interview session, UI state |
| Data fetching | axios via `src/api/` service layer | All HTTP lives here — never in components |
| Routing | React Router | Client-side routes |
| Backend | Node.js + Express | REST API, auth, session management |
| ODM | Mongoose | Schemas, validation, queries |
| Database | MongoDB / MongoDB Atlas | Users, sessions, transcripts, scores |
| Auth | JWT + OAuth 2.0 (Google/GitHub) | Stateless auth, third-party login |
| Voice AI | VAPI SDK (`@vapi-ai/web`) | Full-duplex STT→LLM→TTS pipeline |
| LLM | OpenAI GPT-4o | Adaptive questioning, code eval, scoring synthesis |
| Analytics (later) | Python / NLTK + embeddings | Transcript scoring |
| Web Dev model (later) | Fine-tuned model on FastAPI | Domain-specific Q generation + scoring |

---

## Frontend Folder Structure — `interview-buddy-frontend/`

```
interview-buddy-frontend/
├── index.html
├── vite.config.js
├── eslint.config.js
├── jsconfig.json                  → "@/*" path alias → ./src/*
├── components.json                → shadcn config
├── package.json
├── public/
└── src/
    ├── main.jsx                   → app entry: Router + providers
    ├── App.jsx                    → route definitions
    ├── index.css                  → Tailwind v4 + @theme tokens (source of truth: ui-tokens.md)
    │
    ├── pages/                     → one component per route, thin — compose feature components
    │   ├── Landing.jsx
    │   ├── Login.jsx
    │   ├── Register.jsx
    │   ├── Dashboard.jsx
    │   ├── InterviewSetup.jsx     → interview type + persona selection (30%)
    │   ├── Interview.jsx          → live VAPI voice session
    │   ├── Report.jsx             → Report Card
    │   ├── History.jsx            → all sessions: filters, pagination, delete (100%)
    │   ├── Replay.jsx             → audio/transcript replay with synced highlighting (100%)
    │   ├── NotFound.jsx
    │   └── Profile.jsx
    │
    ├── components/
    │   ├── ui/                    → shadcn/ui primitives ONLY (button, card, input, ...)
    │   ├── layout/                → Navbar, Footer, ProtectedRoute, AppShell
    │   ├── auth/                  → LoginForm, RegisterForm, OAuthButtons
    │   ├── interview/             → TypePicker, PersonaPicker, VoiceOrb, LiveTranscript, CodingPanel
    │   ├── dashboard/             → SessionList, ScoreTrendChart, ActivityChart, TypeProgress, FocusAreas, chartTheme.js
    │   ├── history/               → HistoryRow
    │   ├── replay/                → ReplayTimeline, ReplayTranscript
    │   ├── report/                → ScoreGauge, ScoreBar
    │   └── profile/               → ProfileForm
    │
    ├── api/                       → API SERVICE LAYER (clean, isolated) — see "API Layer" below
    │   ├── client.js              → axios instance + interceptors (baseURL, JWT, error normalise)
    │   ├── auth.api.js            → register, login, oauth, me, logout
    │   ├── profile.api.js         → getProfile, updateProfile
    │   ├── interview.api.js       → createSession, getSession, saveTranscript, endSession
    │   ├── report.api.js          → getReport, regenerateReport
    │   └── progress.api.js        → getProgress
    │
    ├── store/                     → Zustand stores (one per domain)
    │   ├── useAuthStore.js        → user, token, login/logout actions
    │   ├── useInterviewStore.js   → active session, live transcript, status
    │   └── useUIStore.js          → global UI (toasts, modals, theme)
    │
    ├── hooks/                     → reusable hooks (useVapiSession, useAuthGuard, ...)
    ├── lib/
    │   ├── utils.js               → cn() (clsx + tailwind-merge), formatters
    │   └── vapi.js                → VAPI client init + event wiring
    ├── config/
    │   └── constants.js           → INTERVIEW_TYPES, PERSONAS, route paths, score thresholds
    └── assets/
```

### Frontend layering rules
```
pages/  →  components/  →  hooks/  →  api/  →  backend
                    ↘  store/  ↙
```
- `pages/` compose feature `components/`; they hold little logic themselves.
- Components read/write state through **Zustand stores** and trigger data operations through the **api layer** (usually via a hook). Components never call `axios` directly.
- `api/` is the *only* place that knows HTTP details (URLs, headers, axios).
- `lib/` and `config/` hold pure helpers and constants — no React, no HTTP.

---

## Backend Folder Structure — `interview-buddy-backend/`

Modular layering: **routes → controllers → services → models**. Each layer has one job.

```
interview-buddy-backend/
├── package.json                   → "type": "module"
├── .env                           → secrets (never committed)
├── .env.example                   → documents required vars (committed)
└── src/
    ├── server.js                  → boot: connect DB, then app.listen()
    ├── app.js                     → express() app: middleware, mount routers, error handler
    │
    ├── config/
    │   ├── db.js                  → mongoose.connect()
    │   └── env.js                 → reads + validates process.env, exports typed config object
    │
    ├── models/                    → Mongoose schemas + models
    │   ├── User.js
    │   ├── InterviewSession.js
    │   ├── Transcript.js
    │   ├── ReportCard.js
    │   └── CodeSubmission.js
    │
    ├── routes/                    → Express routers (paths only, no logic)
    │   ├── index.js               → mounts all routers under /api
    │   ├── auth.routes.js
    │   ├── profile.routes.js
    │   ├── interview.routes.js
    │   └── report.routes.js
    │
    ├── controllers/               → parse request → call service → shape response
    │   ├── auth.controller.js
    │   ├── profile.controller.js
    │   ├── interview.controller.js
    │   └── report.controller.js
    │
    ├── services/                  → business logic; the only layer that touches models + 3rd-party APIs
    │   ├── auth.service.js
    │   ├── profile.service.js
    │   ├── interview.service.js   → sessions; routes DBMS question planning to the model service
    │   ├── subjectModel.service.js→ HTTP client for the FastAPI model service (fine-tuned FLAN-T5 + scoring)
    │   ├── gemini.service.js      → shared Gemini client (JSON schema output, model fallback chain)
    │   ├── segmentation.service.js→ transcript → clean question/answer pairs (Gemini labels + code fallback)
    │   ├── answerGrading.service.js→ Gemini grading for open interview types (relevance, key points, grade)
    │   ├── scoring.service.js     → segment → score (DBMS: model service; others: Gemini, then model service) → ReportCard
    │   ├── code.service.js        → coding workspace review (Gemini, offline fallback)
    │   ├── sessionAccess.service.js → findOwnedSession (404 for missing or foreign ids)
    │   ├── vapi.service.js        → VAPI server API: recording + timestamps after a call (private key)
    │   ├── replay.service.js      → replay timeline: VAPI capture (retries) / browser timings / estimate
    │   └── progress.service.js    → loads sessions + reports for the dashboard analytics
    │
    ├── middleware/
    │   ├── auth.middleware.js     → verify JWT, attach req.user
    │   ├── error.middleware.js    → centralised error handler (last middleware)
    │   ├── notFound.middleware.js → 404 handler
    │   └── validate.middleware.js → request body validation (zod/joi)
    │
    ├── validators/                → per-resource request schemas
    ├── utils/
    │   ├── asyncHandler.js        → wraps async controllers, forwards errors to error middleware
    │   ├── ApiError.js            → typed error with statusCode
    │   ├── token.js               → sign/verify JWT helpers
    │   ├── textScoring.js         → built-in fallback scorer + text helpers
    │   ├── interviewDomains.js    → per-type interview scope text shared by LLM prompts
    │   ├── answerGrading.js       → grading prompt, schema, validation, metric composition (pure)
    │   ├── segmentationPrompt.js  → segmentation prompt + response schema (pure)
    │   ├── transcriptSegmentation.js → turn rebuild, label validation, pair assembly, code fallbacks (pure)
    │   ├── replayTimeline.js      → VAPI messages / browser turns / transcript → replay turns (pure)
    │   └── progressStats.js       → computeProgress: totals, timeline, per-type, activity, streak (pure)
    └── constants/
        └── index.js               → enums: INTERVIEW_TYPES, PERSONAS, SESSION_STATUS, ROLES
```

---

## System Boundaries

| Location | Owns | Never does |
| -------- | ---- | ---------- |
| FE `pages/` | Route composition | HTTP calls, business logic |
| FE `components/` | Presentation + local interaction | Direct axios calls, direct DB concepts |
| FE `store/` | Client state (Zustand) | HTTP calls (delegates to `api/`) |
| FE `api/` | All HTTP to the backend | Rendering, React |
| FE `lib/`,`config/` | Pure helpers, constants | Side effects, HTTP |
| BE `routes/` | URL → controller mapping | Business logic, DB access |
| BE `controllers/` | Request/response shaping | Direct DB queries, 3rd-party API calls |
| BE `services/` | Business logic, DB access, 3rd-party APIs | Reading `req`/`res` objects |
| BE `models/` | Schema, validation, indexes | Business logic |
| BE `middleware/` | Cross-cutting concerns | Feature logic |

**One direction only:** controllers call services; services call models. Never the reverse. Controllers never import models directly.

---

## API Layer (Frontend) — the "separate clean folder for fetching operations"

Every network call goes through `src/api/`. Components and stores import from `api/`, never construct requests themselves.

```js
// src/api/client.js
import axios from "axios";
import { useAuthStore } from "@/store/useAuthStore";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL, // e.g. http://localhost:5000/api
  withCredentials: false,
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Normalise errors so callers always get a clean message
api.interceptors.response.use(
  (res) => res.data, // unwrap the { success, data } envelope at the edge
  (error) => {
    const message =
      error.response?.data?.error || "Something went wrong. Please try again.";
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(new Error(message));
  },
);
```

```js
// src/api/interview.api.js
import { api } from "./client";

export const createSession = (payload) => api.post("/interviews", payload);
export const getSession = (id) => api.get(`/interviews/${id}`);
export const saveTranscript = (id, entries) =>
  api.post(`/interviews/${id}/transcript`, { entries });
export const endSession = (id) => api.post(`/interviews/${id}/end`);
```

**Rules**
- One file per backend resource: `auth.api.js`, `profile.api.js`, `interview.api.js`, `report.api.js`.
- Each function returns a promise that resolves to the already-unwrapped `data`.
- No component or store ever imports `axios` directly — only `api/*` modules do.
- The base URL always comes from `import.meta.env.VITE_API_URL` — never hardcode `localhost`.

---

## Data Flow

### Auth (JWT)
```
LoginForm  →  api/auth.api.login()  →  POST /api/auth/login
        →  backend verifies password (bcrypt), signs JWT
        →  { user, token } returned
        →  useAuthStore.setAuth(user, token)  (token kept in memory + optionally sessionStorage)
        →  redirect to /dashboard
```

### Start & run an interview (VAPI)
```
InterviewSetup (type + persona chosen)
        →  api/interview.api.createSession()  →  POST /api/interviews  →  InterviewSession doc created
        →  navigate /interview/:id
Interview page
        →  lib/vapi starts VAPI web session with system prompt built from type + persona
        →  VAPI streams STT → LLM(GPT-4o) → TTS in real time (adaptive follow-ups)
        →  live transcript pushed into useInterviewStore
        →  on end: api/interview.api.saveTranscript() + endSession()
        →  backend persists Transcript entries, marks session Completed, queues scoring
```

### Web Development track routing (server-side decision)
```
interview.service.getNextQuestion(transcript, domain, difficulty):
    if domain === "WebDevelopment":  question = webDevModel.generate(...)   // FastAPI
    else:                            question = gpt4o.generate(...)          // OpenAI
```

### Scoring → Report Card (later phase)
```
Session ends  →  segmentation.service splits the transcript into question/answer pairs
                 (Gemini labels turn numbers → code validates → pairs rebuilt from original text;
                  fallback: plan markers for DBMS, rules for open interviews)
        →  scoring.service scores the pairs:
             Database → model service (fine-tuned grade + NLP metrics)
             others   → Gemini (key points + relevance + grade → same metrics), else model service rules
        →  keywordScore  (NLTK frequency vs domain corpus)
        →  relevanceScore (cosine similarity: answer embedding vs ideal-answer benchmark)
        →  fluencyScore   (speech-rate + filler-word frequency)
        →  composite per question → averaged → ReportCard saved
        →  GET /api/reports/:id renders it on the frontend
```

---

### Progress, History and Replay (100%)
```
Dashboard  →  GET /api/progress  →  progress.service (sessions + reports + summed answer time)
                                 →  utils/progressStats.computeProgress → totals, timeline, byType, activity, weak areas
History    →  GET /api/interviews?type=&status=&sort=&page=&limit=   (validateQuery)
           →  DELETE /api/interviews/:id  (cascades transcripts, report, code)
Call ends  →  POST /:id/transcript { entries, turns, durationSec }  → session.replay (source "client")
           →  POST /:id/end  → scoring (background) + replay.captureAfterCall (8/20/60 s)
                             → vapi.service GET /call/:id → session.replay (source "vapi": recording + exact timestamps)
Replay     →  GET /api/interviews/:id/replay → stored replay, else estimated from Transcript pairs
           →  useReplayPlayback (audio or virtual clock) + activeTurnIndex → synced highlight
```

## MongoDB Schema (Mongoose)

Collections mirror the SDD ER diagram. All `_id`s are Mongo ObjectIds; foreign keys are `ref`-linked ObjectIds. Enums are centralised in `src/constants/`.

### `User`
| Field | Type | Notes |
| ----- | ---- | ----- |
| name | String | required |
| email | String | required, unique, lowercased, indexed |
| passwordHash | String | required unless OAuth-only account |
| authProvider | String | enum: `local` \| `google` \| `github` |
| oauthId | String | provider user id (OAuth accounts) |
| role | String | enum: `free` \| `premium` \| `admin`; default `free` |
| profile | Object | `{ academicBackground, targetRoles: [String], preferredDomains: [String] }` |
| isProfileComplete | Boolean | default false |
| timestamps | — | `createdAt`, `updatedAt` |

### `InterviewSession`
| Field | Type | Notes |
| ----- | ---- | ----- |
| user | ObjectId → User | required, indexed |
| type | String | enum: `hr` \| `python` \| `system_design` \| `web_development` \| `database` |
| persona | String | enum: `strict` \| `friendly` \| `technical` |
| status | String | enum: `created` \| `in_progress` \| `completed` \| `interrupted`; default `created` |
| vapiCallId | String | id returned by VAPI for the call |
| startTime | Date | |
| endTime | Date | |
| difficulty | String | enum: `easy` \| `medium` \| `hard` |
| questionPlan | Array | planned DBMS questions (subject model) |
| replay | Object | `{ source: vapi\|client\|estimated, recordingUrl, durationSec, turns: [{ role, text, startSec, endSec }], capturedAt }` |
| timestamps | — | |

### `Transcript`
| Field | Type | Notes |
| ----- | ---- | ----- |
| session | ObjectId → InterviewSession | required, indexed |
| order | Number | position in the conversation |
| question | String | |
| answerText | String | |
| timestamp | Date | |

### `ReportCard`
| Field | Type | Notes |
| ----- | ---- | ----- |
| session | ObjectId → InterviewSession | required, unique (one per session) |
| relevanceScore | Number | 0–100 |
| keywordScore | Number | 0–100 |
| fluencyScore | Number | 0–100 |
| overallScore | Number | 0–100 |
| perQuestion | Array | `[{ question, relevance, keyword, fluency, notes }]` |
| weakAreas | [String] | |

### `CodeSubmission`
| Field | Type | Notes |
| ----- | ---- | ----- |
| session | ObjectId → InterviewSession | required, indexed |
| code | String | |
| language | String | enum: `python` \| `java` \| `cpp` \| `javascript` |
| feedback | String | GPT-4o evaluation |
| timestamps | — | |

**Relationships:** User `1..*` InterviewSession · InterviewSession `1..*` Transcript · InterviewSession `1..1` ReportCard · InterviewSession `0..*` CodeSubmission.

**Example model:**
```js
// src/models/InterviewSession.js
import mongoose from "mongoose";
import { INTERVIEW_TYPES, PERSONAS, SESSION_STATUS } from "../constants/index.js";

const interviewSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: Object.values(INTERVIEW_TYPES), required: true },
    persona: { type: String, enum: Object.values(PERSONAS), required: true },
    status: { type: String, enum: Object.values(SESSION_STATUS), default: SESSION_STATUS.CREATED },
    vapiCallId: { type: String },
    startTime: { type: Date },
    endTime: { type: Date },
  },
  { timestamps: true },
);

export const InterviewSession = mongoose.model("InterviewSession", interviewSessionSchema);
```

---

## Authentication

- **Local:** email/password. Password hashed with bcrypt. On login the server signs a JWT (`{ sub: userId, role }`, short-ish expiry) returned to the client.
- **OAuth 2.0:** Google + GitHub. Backend handles the OAuth exchange, upserts a `User` with `authProvider` + `oauthId`, then issues the same app JWT so the rest of the API is auth-mechanism-agnostic.
- **Token handling (frontend):** JWT stored in `useAuthStore` (memory), optionally mirrored to `sessionStorage` for reload survival. Attached as `Authorization: Bearer <token>` by the axios request interceptor.
- **Protected API routes:** `auth.middleware.js` verifies the JWT and attaches `req.user`. All resource queries are scoped to `req.user.id`.
- **Protected frontend routes:** `<ProtectedRoute>` wrapper redirects to `/login` when there is no valid session. Protected: `/dashboard`, `/interview/*`, `/report/*`, `/profile`. Public: `/`, `/login`, `/register`, OAuth callback.

---

## VAPI Integration Pattern

VAPI runs primarily **client-side** in the browser (microphone access, real-time audio). The backend configures the session (system prompt from type + persona) and receives the final transcript.

```js
// src/lib/vapi.js  (frontend)
import Vapi from "@vapi-ai/web";
export const vapi = new Vapi(import.meta.env.VITE_VAPI_PUBLIC_KEY);
```

```js
// inside a hook, e.g. src/hooks/useVapiSession.js
import { vapi } from "@/lib/vapi";
import { useInterviewStore } from "@/store/useInterviewStore";

export function useVapiSession() {
  const push = useInterviewStore((s) => s.pushTranscriptEntry);

  const start = async (assistantConfig) => {
    vapi.on("message", (m) => {
      if (m.type === "transcript" && m.transcriptType === "final") push(m);
    });
    vapi.on("call-end", () => useInterviewStore.getState().markEnded());
    await vapi.start(assistantConfig); // config carries the type+persona system prompt
  };

  const stop = () => vapi.stop();
  return { start, stop };
}
```

> VAPI's SDK surface changes; **verify method/event names against the VAPI skill (see `AGENTS.md`) or the official docs before implementing.** `library-docs.md` holds the project-specific VAPI rules.

---

## Deployment Topology (target)

```
Client (React/Vite build)  ──►  Vercel / Netlify (static hosting)
        │ voice stream
        ▼
   VAPI Cloud (STT/LLM/TTS)
        │ transcript / events
        ▼
Express REST API (Render / Railway / AWS EC2)  ──►  MongoDB Atlas
        │ domain questions (Web Dev track)
        ▼
FastAPI inference server (fine-tuned Web Dev model)   ← later phase
```

---

## Environment Variables

**Frontend** (`interview-buddy-frontend/.env`) — Vite exposes only `VITE_`-prefixed vars to the browser:
| Var | Purpose |
| --- | ------- |
| `VITE_API_URL` | Base URL of the Express API (e.g. `http://localhost:5000/api`) |
| `VITE_VAPI_PUBLIC_KEY` | VAPI browser public key |

**Backend** (`interview-buddy-backend/.env`) — never exposed to the browser:
| Var | Purpose |
| --- | ------- |
| `PORT` | API port (e.g. 5000) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Signing secret for app JWTs |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth |
| `OAUTH_CALLBACK_URL` | OAuth redirect base |
| `VAPI_PRIVATE_KEY` | VAPI server key (session config, transcript fetch) |
| `OPENAI_API_KEY` | GPT-4o |
| `WEBDEV_MODEL_URL` | FastAPI inference server (later) |
| `CLIENT_ORIGIN` | Allowed CORS origin (the frontend URL) |

Anything secret lives **only** in the backend. The browser never sees `JWT_SECRET`, `OPENAI_API_KEY`, `VAPI_PRIVATE_KEY`, or OAuth secrets.

---

## Invariants

Rules the AI agent must never violate:

- The frontend and backend are separate apps. The frontend reaches the backend **only** through `src/api/*`. No component or store calls `axios`/`fetch` directly.
- Backend flow is one-directional: `routes → controllers → services → models`. Controllers never touch models directly; models never contain business logic.
- Every controller is wrapped so async errors reach the central `error.middleware.js`. Every API response is the envelope `{ success: boolean, data?, error? }`.
- Every DB query for user-owned data is scoped to `req.user.id`. Never return another user's sessions, transcripts, or reports.
- Secrets live only in the backend `.env`. Only `VITE_`-prefixed, non-secret values ever reach the frontend.
- No hardcoded colors or raw Tailwind color classes in components — use the shadcn/`@theme` tokens defined in `ui-tokens.md`.
- VAPI runs client-side for audio; the backend owns session config + transcript persistence. Never put the VAPI **private** key in the frontend.
- Web Development track question generation/scoring routes to the fine-tuned model; all other domains route to GPT-4o. This branch lives in `interview.service`, nowhere else.
- Enums (interview types, personas, statuses, roles) are defined once in `src/constants/` (backend) and `src/config/constants.js` (frontend) — never inline string literals.
- Do not scaffold Flutter/mobile unless explicitly requested — it is a later/optional deliverable.

---

## Android App (smartprep-mobile)

Flutter (Dart), Android only. A pure API client — no database access, no secrets beyond the VAPI **public** key.

```
smartprep-mobile/lib/
├── main.dart                 ProviderScope (retry disabled) + MaterialApp.router
├── core/
│   ├── api/                  ApiClient (dio): base URL from settings, JWT header, {success,data} unwrap, ApiException, 401 → logout
│   ├── config/               env.dart (--dart-define API_URL / VAPI_PUBLIC_KEY), constants.dart (mirror of the web), interview_meta.dart
│   ├── router/               go_router: auth redirect (restoring → splash, logged out → login), StatefulShellRoute bottom nav
│   ├── storage/              token_storage (flutter_secure_storage), settings_storage (server URL, theme)
│   ├── theme/                AppColors (oklch tokens → hex), AppPalette (light/dark), AppTheme
│   └── widgets/              AppCard, ScoreBar/Gauge, pills, states, BrandAppBar
└── features/<auth|dashboard|interview|report|history|replay|profile>/
    ├── data/                 models + *_api.dart (the only HTTP callers)
    ├── providers/            Riverpod 3 Notifiers / FutureProviders
    ├── services/             pure logic (assistant_config, transcript_mapper, replay_math, voice_client)
    └── screens/ widgets/
```

| Concern | Website | Android |
|---|---|---|
| State | Zustand | Riverpod 3 |
| HTTP | axios `src/api/` | dio `features/*/data/*_api.dart` |
| Routing | React Router | go_router |
| Charts | Recharts | fl_chart |
| Code editor | react-simple-code-editor + Prism | re_editor + re_highlight |
| Voice | `@vapi-ai/web` | own `VoiceCall` on `daily_flutter` (VAPI web-call protocol) |
| Token | sessionStorage | flutter_secure_storage |
| OAuth return | `/oauth/callback?token=` | `smartprep://oauth?token=` (backend `?client=mobile`) |
