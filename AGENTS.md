# AGENTS.md — SmartPrep

Root manifest for the SmartPrep project (AI-Powered Mock Interview Coach using Voice AI). Read this first, every session.

---

## What This Project Is

SmartPrep is **two separate applications** that communicate only over a REST API:

- **`interview-buddy-frontend/`** — React 19 + Vite SPA in **JavaScript (JSX)**. Tailwind v4 + shadcn/ui, Zustand for client state, and a dedicated `src/api/` axios service layer for all HTTP.
- **`interview-buddy-backend/`** — Node + Express in **JavaScript (ESM)** with Mongoose + MongoDB. Modular layering: `routes → controllers → services → models`. JWT + OAuth 2.0 auth.

Voice interviews run through **VAPI** (STT → LLM(GPT-4o) → TTS). The **Database (DBMS)** track is backed by a **fine-tuned FLAN-T5 on a separate FastAPI service** (`smartprep-model-service/`); Gemini segments transcripts, grades open interview types and reviews code.

A third client, **`smartprep-mobile/`** (Flutter, Android only), uses the same REST API — see `smartprep-mobile/README.md`.

**This is NOT a Next.js / TypeScript / Flutter-first project** (the web app is primary). Ignore any Next.js, TypeScript, InsForge, Adzuna, or Browserbase references from older templates — they do not apply here.

**Status: all three milestones are built, plus the Android app (`smartprep-mobile/`, Flutter, feature 16).** Deployment steps live in `DEPLOYMENT.md`; the app is run with `run-mobile.ps1`.

---

## Read Before Anything Else

Read in this exact order before any implementation:

1. `context/project-overview.md`
2. `context/architecture.md`
3. `context/ui-tokens.md`
4. `context/ui-rules.md`
5. `context/ui-registry.md`
6. `context/code-standards.md`
7. `context/library-docs.md`
8. `context/build-plan.md`
9. `context/progress-tracker.md`
10. `context/data-model-and-diagrams.md`

**Supplementary reference:** `context/data-model-and-diagrams.md` — current DB design + ER, use-case, and sequence diagrams (including the Phase 1 / 30% flow). Read it before touching the schema, auth, or the interview/VAPI flow.

---

## Rules That Never Change

- **Two-app boundary is absolute.** The frontend reaches the backend only through `src/api/*`. No component or store calls `axios`/`fetch` directly.
- **Backend layering is one-directional:** `routes → controllers → services → models`. Controllers never import models directly; models hold no business logic.
- **Every API response is the envelope** `{ success, data?, error? }`. Every async controller is wrapped so errors reach the central error middleware.
- **Scope every user query to `req.user.id`.** Never return another user's data.
- **Secrets are backend-only.** Only `VITE_`-prefixed, non-secret values ever reach the browser. The VAPI *private* key and `GEMINI_API_KEY` never leave the backend.
- **Never use hardcoded hex/oklch values or raw Tailwind color classes.** Use the semantic tokens from `ui-tokens.md`. The single brand accent is `--primary` (blue). Font is Inter — never a system fallback.
- **Enums live once** in `constants/` (backend) and `config/constants.js` (frontend) — never inline string literals.
- **Update `progress-tracker.md` and `ui-registry.md` after every feature.**
- **Before any third-party library** (VAPI, OpenAI, Mongoose, JWT/OAuth, shadcn, axios, Zustand) — load its installed skill first (if any), then read `library-docs.md` for the project-specific rules. Verify VAPI/OpenAI SDK surfaces against live docs before implementing.
- **Stay in scope.** Build only what the current request requires; check `progress-tracker.md` for what exists.
- **Run the tests before declaring anything done:** `npm test` in `interview-buddy-backend` (unit + API integration, needs MongoDB) and `npm run lint && npm test && npm run build` in `interview-buddy-frontend`, and `flutter analyze && flutter test` in `smartprep-mobile`.
- **If the same problem persists after one corrective prompt — stop immediately and run `/recover`.**

---

## Workflow

| When | Do |
| ---- | -- |
| Start of a complex feature | `/architect` — think and plan before building |
| After building any UI component/page | `/imprint` — capture the pattern into `ui-registry.md` |
| After any logic-heavy feature | `/review` — check against plan, architecture, and standards |
| Broken after one failed correction | `/recover` — diagnose the failure mode, fix in one pass |
| End of a session with real work | `/remember save` — compress what happened |
| Returning to multi-session work | `/remember restore` — reload context |

New feature with no prior save: read these context files. Continuing after a save: use `/remember restore` instead of re-reading everything.

---

## Available Skills

- `/architect` — before any complex feature. Think before building.
- `/imprint` — after any new UI component. Capture patterns into `ui-registry.md`.
- `/review` — before a demo, milestone check, or when something feels off.
- `/recover` — when something breaks after one failed correction.
- `/remember save` — when a feature spans multiple sessions.
- `/remember restore` — when returning after a multi-session feature.
