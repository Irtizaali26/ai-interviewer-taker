# Progress Tracker

Update this file after every completed feature. Any AI agent reading this should immediately know what is done, what is in progress, and what is next. Use `/remember save` at the end of a working session and `/remember restore` at the start of the next.

The current priority is the **30% milestone (Phase 1)**. Do not start Phase 2/3 work until Phase 1 is complete and reviewed.

---

## Current Status

**Phase:** Phase 1 — 30% Milestone (in progress)
**Last completed:** SRS & SDD documentation + full system modeling (Use Case, Class, Sequence, Activity, ER, Package, Deployment). Frontend project scaffolded (React + Vite) with Tailwind v4 configured and a placeholder page rendering.
**In progress:** Frontend foundation (feature 01) — shadcn init, `@/` alias, routing, layout shell, Zustand stores, and the `api/client.js` layer still to do.
**Next:** Finish feature 01, then feature 02 (backend foundation — currently only `package.json` exists in `interview-buddy-backend`).

---

## Progress — Phase 1 (30% Milestone)

### Documentation
- [x] 00 SRS, SDD, and system modeling

### Foundation
- [~] 01 Frontend Foundation & App Shell
  - [x] Vite + React project created
  - [x] Tailwind v4 wired via Vite; `index.css` theme tokens present
  - [ ] `@/` alias (vite.config.js + jsconfig.json)
  - [ ] shadcn/ui initialised (components.json + base primitives)
  - [x] SmartPrep app tokens added to `@theme` (score/persona/status); removed broken `@import "shadcn/tailwind.css"`
  - [ ] `lib/utils.js` (cn) + `config/constants.js`
  - [ ] `api/client.js` + Zustand store scaffolds
  - [ ] React Router + Navbar + AppShell + ProtectedRoute + Landing
- [ ] 02 Backend Foundation & Health (Express, env, db, middleware, health route)

### Database
- [ ] 03 MongoDB Schema — Mongoose models (User, InterviewSession, Transcript, ReportCard, CodeSubmission)

### Auth & Profile (Module 1)
- [ ] 04 Auth — Backend (register/login/me, JWT, Google + GitHub OAuth, auth middleware)
- [ ] 05 Auth — Frontend (login/register UI, OAuth buttons, useAuthStore, protected routes, redirect)
- [ ] 06 Profile (backend GET/PUT + Profile page UI + completion flag)

### Interview (basic)
- [ ] 07 Interview Setup UI — type & persona selection
- [ ] 08 Interview Session API (create / get / transcript / end)
- [ ] 09 VAPI Core — basic (session init + live transcript + persistence)

---

## Backlog — Phase 2 (60%) — do not start yet

- [ ] 10 VAPI full-duplex + Dynamic Questioning (Modules 2, 3)
- [ ] 11 Web Development subject model (fine-tune) + FastAPI routing (Module 9)
- [ ] 12 Live Coding & Technical Workspace (Module 4)
- [ ] 13 Analytics & Scoring Engine — NLTK + embeddings (Module 5)
- [ ] 14 Report Card UI + frontend build-out + Dashboard v1 (Modules 5, 6)

## Backlog — Phase 3 (100%) — do not start yet

- [ ] 15 Dashboard & Progress Tracking + Replay (Module 6)
- [ ] 16 Mobile App (Flutter) — optional (Module 8)
- [ ] 17 Integration testing, deployment, final report

---

## Legend

`[x]` done · `[~]` in progress · `[ ]` not started

---

## Decisions Made During Build

- Stack is **React + Vite (JavaScript)** frontend and **Node/Express + Mongoose** backend as two separate apps — supersedes the Next.js/TypeScript/Flutter-first descriptions in the older proposal/SRS/SDD.
- State via **Zustand**; all HTTP through a dedicated **`src/api/`** service layer (axios); UI via **Tailwind v4 + shadcn/ui** using semantic tokens from the existing `index.css` (blue primary + Inter).
- Flutter mobile app is deferred to Phase 3 / optional — not built during the web-first phases.

_Add new decisions here as they are made._

---

## Notes

_Add workarounds, gotchas, and anything that differs from the context files here as the build progresses (e.g. exact VAPI event names once verified against the live SDK)._
