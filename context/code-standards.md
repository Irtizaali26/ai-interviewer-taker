# Code Standards

Implementation rules and conventions for SmartPrep. The AI agent must follow these in every session without exception. These rules prevent pattern drift across sessions and keep the two apps (`interview-buddy-frontend`, `interview-buddy-backend`) consistent.

The project is **JavaScript (ESM)**, not TypeScript. Frontend is React + Vite (`.jsx`/`.js`); backend is Node + Express + Mongoose (`.js`, `"type": "module"`). Do not introduce TypeScript unless explicitly asked.

---

## Engineering Mindset

The AI agent operates as a senior engineer:

- **Think before implementing.** Understand what is being built and why before writing a line. For anything non-trivial, run `/architect` first.
- **Read context files first.** Never assume — verify against `architecture.md`, `project-overview.md`, and this file.
- **Scope is sacred.** Build only what the current feature requires. All milestones are built; the Flutter app is out of scope until the user asks.
- **Everything must be testable.** If a feature can't be verified right after building it, it isn't done.
- **Clean over clever.** Simple, readable code a junior can follow beats clever abstractions.
- **One thing at a time.** Finish one feature fully before starting the next.
- **Failures are expected.** Wrap risky operations in try/catch, log with context, never let one failure crash the app.

---

## JavaScript (General)

- ES Modules everywhere (`import`/`export`) — both apps. No CommonJS `require`.
- `const` by default; `let` only when reassignment is real; never `var`.
- Named exports for everything except a page component that a router lazy-loads (a default export is fine there).
- Prefer pure functions and early returns over deep nesting.
- Use optional chaining (`?.`) and nullish coalescing (`??`) instead of manual guards.
- Every `async` function handles its own errors or is wrapped by something that does (see error handling). Never leave a promise unhandled.
- Use **JSDoc** for non-obvious function inputs/outputs and for shared "shapes" (since there's no TS). Keep it light and accurate — stale JSDoc is worse than none.
- ESLint (the config already in the frontend) must pass — no disabling rules to force code through.

---

## Frontend — React + Vite

### Components
- Function components only (the single exception is `components/layout/ErrorBoundary.jsx` — React only supports error boundaries as classes). One component per file. Named export matching the filename.
- File naming: **PascalCase** for components (`InterviewSetup.jsx`, `StatsBar.jsx`), **camelCase** for non-components (`useVapiSession.js`, `utils.js`).
- Folder naming: **kebab-case** (`components/interview/`, `components/job-details/`).
- Component file order:
  ```jsx
  // 1. External imports (react, libraries)
  import { useState } from "react";
  import { Button } from "@/components/ui/button";

  // 2. Internal imports (@/… aliases)
  import { useInterviewStore } from "@/store/useInterviewStore";
  import { createSession } from "@/api/interview.api";

  // 3. Component
  export function InterviewSetup() {
    // hooks / store selectors
    // derived values
    // handlers
    // return JSX
  }
  ```
- Props are destructured in the signature. Validate non-trivial props with a short JSDoc `@param` block (or `prop-types` if a component is widely reused).
- No business logic in JSX. Compute in handlers/derived values above the return.

### State — Zustand
- One store per domain in `src/store/`: `useAuthStore`, `useInterviewStore`, `useUIStore`. Don't create a store per component.
- Store shape: state fields + action functions that mutate via `set`. Keep async work (API calls) either in the action or in a hook that calls the action — pick one pattern per store and stay consistent.
- **Select narrowly.** `const token = useAuthStore((s) => s.token)` — never subscribe to the whole store in a component that only needs one field.
- Read state outside React with `useAuthStore.getState()` (e.g. inside the axios interceptor). Never call hooks outside components.
- Don't duplicate server data into a store "just in case" — fetch where it's needed; store only what genuinely needs to be shared/persisted (auth, active session, UI flags).

```js
// src/store/useAuthStore.js
import { create } from "zustand";

export const useAuthStore = create((set) => ({
  user: null,
  token: null,
  setAuth: (user, token) => set({ user, token }),
  logout: () => set({ user: null, token: null }),
}));
```

### Data fetching — the `src/api/` layer
- **All HTTP goes through `src/api/*`.** Components and stores never call `axios`/`fetch` directly.
- One file per backend resource (`auth.api.js`, `profile.api.js`, `interview.api.js`, `report.api.js`), each exporting small named functions.
- The shared `client.js` axios instance owns `baseURL` (from `import.meta.env.VITE_API_URL`), the JWT request interceptor, and response/error normalisation. See `architecture.md` for the reference implementation.
- API functions return the unwrapped `data` (the interceptor strips the `{ success, data }` envelope). Callers get data or a thrown `Error` with a clean message.
- Wrap calls in the caller with try/catch (or a small `useAsync` hook) to drive loading/error UI.

### Routing
- React Router. Route paths centralised in `config/constants.js` — never scatter string literals.
- Protected routes wrapped in `<ProtectedRoute>` (redirects to `/login` when unauthenticated).

### Styling
- Tailwind v4 utilities with **semantic tokens only** (`ui-tokens.md`). No hardcoded colors, no raw Tailwind color scales.
- Compose conditional classes with `cn()` from `lib/utils.js`. No inline `style` except a genuinely dynamic value (e.g. a computed width `%`).
- Use shadcn/ui primitives from `components/ui/` — don't rebuild what shadcn provides.

### Env (frontend)
- Only `VITE_`-prefixed vars are available (via `import.meta.env`). Never put a secret in a `VITE_` var. Never hardcode URLs/keys.

---

## Backend — Express + Mongoose

### Layering
Strict one-direction flow: **routes → controllers → services → models**.
- `routes/` map URLs to controllers. No logic.
- `controllers/` read `req`, call a service, send `res`. No DB queries, no third-party calls.
- `services/` hold all business logic, DB access (via models), and third-party API calls (VAPI, OpenAI, Web Dev model). Services never touch `req`/`res`.
- `models/` are Mongoose schemas only. No business logic.
- Controllers never import models directly.

### Controllers + async errors
Every controller is wrapped in `asyncHandler` so thrown/rejected errors reach the central error middleware.

```js
// src/utils/asyncHandler.js
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
```

```js
// src/controllers/interview.controller.js
import { asyncHandler } from "../utils/asyncHandler.js";
import * as interviewService from "../services/interview.service.js";

export const createSession = asyncHandler(async (req, res) => {
  const session = await interviewService.createSession(req.user.id, req.body);
  res.status(201).json({ success: true, data: session });
});
```

### Response envelope
Every response uses `{ success: boolean, data?, error? }`.
- Success: `res.status(2xx).json({ success: true, data })`.
- Error: thrown as an `ApiError`; the error middleware formats `{ success: false, error }`.
- Never return raw model documents without the envelope. Never leak Mongoose internals or stack traces to the client.

```js
// src/utils/ApiError.js
export class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}
```

```js
// src/middleware/error.middleware.js
export const errorMiddleware = (err, req, res, next) => {
  const status = err.statusCode || 500;
  const message = err.statusCode ? err.message : "Internal server error";
  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(status).json({ success: false, error: message });
};
```

### Validation
- Validate request bodies at the boundary with `validate.middleware.js` (zod or joi schema per route). Reject early with 400 + a clean message.
- Never trust `req.body` shape inside a service.

### Services + Mongoose
- Every DB read/write for user data is **scoped to the user id**: `.find({ user: userId })`. Never query user-owned data without the user filter.
- Always `await` and handle the outcome; check for `null` on single-doc lookups and throw a 404 `ApiError` when appropriate.
- Use `lean()` for read-only queries returning plain objects to the client.
- Keep enums in `src/constants/` and reference them in schemas (`enum: Object.values(INTERVIEW_TYPES)`) — never inline string literals.
- Never store plaintext passwords — bcrypt hash in the auth service; never return `passwordHash` to the client (use `select: false` on the field or strip it before sending).

### Auth
- JWT signed in `services/auth.service.js` via `utils/token.js`. `auth.middleware.js` verifies the token and attaches `req.user`. OAuth (Google/GitHub) exchange happens in the auth service, then issues the same app JWT.
- Protected routers mount `auth.middleware` before their controllers.

### Env (backend)
- All secrets in `.env`, read + validated once in `config/env.js`, imported from there — never `process.env.X` scattered across files, never hardcoded.

---

## Third-Party Calls (VAPI, OpenAI, Web Dev Model)

- Live only in backend `services/` (or, for VAPI's browser SDK, in the frontend `lib/vapi.js` + a hook). Never in controllers, routes, or React components directly.
- Every external call is wrapped in try/catch; failures are logged with context and surfaced as a clean `ApiError` (backend) or thrown `Error` (frontend) — never a raw provider error to the user.
- The VAPI **private** key is backend-only. The frontend uses only the VAPI **public** key via `VITE_VAPI_PUBLIC_KEY`.
- Web Development track routing (fine-tuned model vs GPT-4o) lives in `interview.service` only — see `library-docs.md`.

---

## Error Handling (Both Apps)

- Never empty catch blocks — always log or handle.
- Log with a context prefix: backend `[METHOD /path]`, frontend `[area/function]`.
- User-facing messages are human-readable; internal details are logged, not shown.
- Backend API errors return the right status (400 validation, 401 auth, 404 not found, 500 otherwise) with a generic message for 500s.

---

## Naming Summary

| Thing | Convention | Example |
| ----- | ---------- | ------- |
| React component file | PascalCase `.jsx` | `InterviewSetup.jsx` |
| Hook / util / store file | camelCase `.js` | `useVapiSession.js`, `useAuthStore.js` |
| Folder | kebab-case | `components/interview/` |
| Backend model | PascalCase `.js` | `InterviewSession.js` |
| Backend route/controller/service | `resource.layer.js` | `interview.controller.js` |
| Constant / enum value | UPPER_SNAKE | `INTERVIEW_TYPES.WEB_DEVELOPMENT` |
| Mongoose model name | PascalCase singular | `"InterviewSession"` |
| API function | camelCase verb | `createSession`, `getReport` |

---

## Import Aliases

Frontend uses the `@/` alias (configured in `vite.config.js` + `jsconfig.json`) → `./src/`.

```js
// Correct
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/useAuthStore";
import { createSession } from "@/api/interview.api";

// Never — deep relative climbs
import { Button } from "../../../components/ui/button";
```

Backend uses relative imports within `src/` with explicit `.js` extensions (required by ESM).

---

## Comments

- Comment **why**, not **what** — code should be self-explanatory.
- A brief comment is welcome for a non-obvious VAPI/Mongoose/OAuth decision.
- Never leave `TODO`s in committed code — track remaining work in `progress-tracker.md`.

---

## Dependencies

Never add a package without a clear reason. Before installing, ask: does shadcn/ui already cover this? Does React/Express already? Is there a simpler native option?

**Approved — frontend:**
- `react`, `react-dom`
- `react-router-dom` — routing
- `zustand` — client state
- `axios` — HTTP (the `api/` layer)
- `@vapi-ai/web` — voice sessions
- `tailwindcss` (v4) + `@tailwindcss/vite` — styling
- `@fontsource-variable/inter` — font
- `shadcn/ui` components + their deps (`class-variance-authority`, `clsx`, `tailwind-merge`, `tailwindcss-animate`/`tw-animate-css`)
- `lucide-react` — icons
- `recharts` — dashboard charts (score trend, weekly activity)
- `react-simple-code-editor` + `prismjs` — coding-workspace editor with syntax highlighting (unwrap the CJS default export: `Module.default ?? Module`)
- `vitest` (dev) — frontend unit tests for `src/lib/` helpers

**Approved — backend:**
- `express`
- `mongoose`
- `jsonwebtoken` — JWT
- `bcrypt` (or `bcryptjs`) — password hashing
- `passport` + `passport-google-oauth20` + `passport-github2` (or equivalent) — OAuth 2.0
- `cors`, `helmet`, `morgan` — middleware/security/logging
- `dotenv` — env loading
- `zod` (or `joi`) — request validation
- `openai` — GPT-4o
- `@vapi-ai/server-sdk` (or REST via `axios`) — VAPI server calls

Backend tests use Node's built-in `node:test` runner (no extra dependency).

**Approved — Android app (`smartprep-mobile/`, Dart):** `flutter_riverpod` (state), `go_router` (routing), `dio` (HTTP, only in `features/*/data/`), `flutter_secure_storage` (token), `shared_preferences` (settings), `google_fonts` (Inter / JetBrains Mono), `fl_chart` (charts), `just_audio` (replay audio), `daily_flutter` + `permission_handler` (voice calls), `re_editor` + `re_highlight` (code editor), `flutter_web_auth_2` (OAuth deep link), `intl` (dates); dev: `flutter_launcher_icons`. Dart follows the same rules: one widget per file where practical, screens never call HTTP, enums only from `core/config/constants.dart`, colours only from `AppColors` / `AppPalette`.

Do not install anything outside these lists without updating this file first. Analytics/Web-Dev-model tooling (Python/NLTK/FastAPI) is a **separate service**, not an npm dependency.
