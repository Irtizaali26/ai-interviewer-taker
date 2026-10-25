# Project Overview

## About the Project

SmartPrep is an AI-powered mock interview coach built around real-time Voice AI. A student signs up, sets up a lightweight profile, picks an interview type (HR/Behavioral, Python, System Design, or Web Development) and an AI interviewer persona, and then holds a real, spoken, back-and-forth mock interview with an AI interviewer. The AI listens, asks adaptive follow-up questions based on what the candidate actually said, and — for coding questions — opens an inline workspace. When the session ends, the transcript is scored by an NLP pipeline and turned into a Report Card (relevance, keyword coverage, fluency). Every session feeds a progress dashboard the student can track over time.

The voice layer is powered by VAPI, which internally chains Speech-to-Text (Deepgram) → LLM (GPT-4o) → Text-to-Speech (ElevenLabs) into a single sub-800ms pipeline. The Web Development track is additionally backed by a **custom fine-tuned subject model** (served from a separate FastAPI inference server) instead of general-purpose prompting — this is the project's novel research contribution.

This is a Final Year Project for the BS Computer Science degree at COMSATS University Islamabad, Abbottabad Campus.

**Team:** Irtiza Ali (SP23-BCS-012), Haseeb Lodhi (SP23-BCS-031), Muhammad Mustafa (SP23-BCS-002)
**Supervisor:** Dr. Imran Ali Khan

---

## The Problem It Solves

University graduates often have strong academic knowledge but underperform in interviews because of poor verbal practice, no structured feedback, and interview anxiety. The existing tools sit at two extremes: static coding platforms (LeetCode, HackerRank, GeeksForGeeks) that only test text-based Q&A with zero verbal practice, and human coaching that is effective but expensive and inaccessible to most students. Intermediate tools (LinkedIn Interview Prep, Big Interview) only support one-way recordings with delayed feedback — they miss the real-time, bidirectional, turn-taking dynamics of an actual interview.

SmartPrep closes this **"realism gap"**: it combines real-time voice conversation, adaptive AI questioning, and objective performance analytics into one affordable, 24/7 tool.

---

## Tech Stack (Authoritative — Updated)

This is the current, correct stack. It supersedes any Next.js / TypeScript / Flutter-first descriptions in the older proposal/SRS/SDD documents.

| Layer | Technology |
| ------ | ---------- |
| Frontend | React 19 + Vite (JavaScript / JSX) |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Client state | Zustand |
| Frontend data fetching | Dedicated `src/api/` service layer (axios) — no fetch calls inside components |
| Backend | Node.js + Express (JavaScript, ESM) |
| ODM | Mongoose |
| Database | MongoDB (MongoDB Atlas in production) |
| Auth | JWT (email/password) + OAuth 2.0 (Google/GitHub) |
| Voice AI | VAPI SDK (STT: Deepgram → LLM: GPT-4o → TTS: ElevenLabs) |
| LLM | OpenAI GPT-4o |
| Analytics/Scoring | Python NLP (NLTK keyword + TF-IDF similarity + fluency) + Gemini grading for open types |
| Subject model | Fine-tuned FLAN-T5 for **Database (DBMS)** served via FastAPI (Python) |
| Charts / editor | Recharts; react-simple-code-editor + Prism |
| Tests / CI | node:test (backend unit + API integration), Vitest (frontend), GitHub Actions |
| Hosting | Vercel (web), Render (API), MongoDB Atlas, Hugging Face Space (model service) — see `DEPLOYMENT.md` |

The frontend and backend are **two separate applications** in two separate folders. They communicate only over the REST API. There is no server-side rendering and no fullstack framework — the frontend is a Vite SPA, the backend is a standalone Express API.

> **Mobile note:** The proposal mentions a Flutter mobile app (Module 8). It is a *later-phase / optional* deliverable and is **not** part of the current React-web-first plan. Do not scaffold Flutter unless explicitly asked.

---

## Repository Layout (Two Apps)

```
project/
├── AGENTS.md                    → skills manifest + workflow rules (root)
├── skills-lock.json
├── .agents/skills/              → installed skills (architect, remember, review, recover, imprint)
├── interview-buddy-frontend/    → React + Vite SPA  (see architecture.md)
├── interview-buddy-backend/     → Node + Express + Mongoose API (see architecture.md)
└── provided_files/              → these context files
```

---

## Pages (Frontend)

```
/                  → Landing / marketing page
/login             → Login (email + Google/GitHub OAuth)
/register          → Sign up
/dashboard         → Overview, recent sessions, progress
/interview/setup   → Select interview type + persona   ← 30% deliverable
/interview/:id     → Live voice interview (VAPI)        ← core
/report/:id        → Report Card for a session
/profile           → Profile view + edit
```

## Navigation

Top navbar only. No sidebar. Items: **Dashboard · New Interview · Profile**. Full-width layout on all pages. Logged-out users on protected routes are redirected to `/login`.

---

## Core User Flow

### Onboarding
- User registers via email/password (JWT) or Google/GitHub OAuth 2.0.
- On success → redirect to `/dashboard`.
- Dashboard shows a "complete your profile" prompt if the profile is incomplete.

### Profile Setup
- Standard fields: name, email (from auth, read-only), academic background, target roles, preferred interview domains.
- Profile is stored once and reused to tailor sessions. It is never modified by an interview or scoring operation.

### Start an Interview (Setup)
- User picks an **interview type**: HR/Behavioral, Python, System Design, or Web Development.
- User picks an **AI persona**: Strict, Friendly, or Technical.
- Clicking Start creates an `InterviewSession` and opens the live interview screen.

### Live Voice Interview (VAPI Core)
- The frontend starts a VAPI session configured with a system prompt built from the selected type + persona.
- The AI asks the first question aloud; the candidate answers by voice; VAPI streams STT → LLM → TTS in real time.
- The AI generates **adaptive follow-up questions** from the candidate's actual answers (not a fixed script).
- For the **Web Development** track, question generation + answer scoring route to the fine-tuned subject model instead of GPT-4o.
- If a coding question is asked, an inline **coding workspace** appears (later phase).
- On end, the full transcript is retrieved from VAPI and persisted to the backend.

### Scoring & Report Card
- The backend queues the transcript for the Analytics engine.
- Each answer is scored on **Relevance**, **Keyword Coverage**, and **Fluency/Clarity**; per-question scores aggregate into one overall session score.
- A structured Report Card is stored and shown on `/report/:id`, with weak areas highlighted.

### Dashboard & Progress
- Historical session scores, trend lines by interview type, and access to past sessions.
- Replay of past sessions with synchronized transcript highlighting (later phase).

---

## Modules (from the proposal / SRS)

| # | Module | Notes |
| - | ------ | ----- |
| 1 | User Authentication & Profile | JWT + OAuth 2.0. **30% deliverable.** |
| 2 | Voice Interview Simulation (VAPI Core) | Full-duplex STT→LLM→TTS. Basic session + transcript is a **30% deliverable**; full pipeline is 60%. |
| 3 | Dynamic Questioning & Interview Logic | Adaptive follow-ups, persona system. 60%. |
| 4 | Live Coding & Technical Workspace | Inline editor, GPT-4o code eval. 60%. |
| 5 | Analytics & Scoring Engine | NLTK keyword + embedding similarity. 60%. |
| 6 | Dashboard & Progress Tracking | Trends, replay. 100%. |
| 7 | Backend API & Database | Express + Mongoose + MongoDB. Skeleton + schema is a **30% deliverable**. |
| 8 | Mobile App (Flutter) | Later / optional. 100%. |
| 9 | Web Development Subject Model | Fine-tuned model on FastAPI. 60%. Novel research contribution. |

---

## Iteration Scope

### 30% Milestone (current priority — must be exactly on target)
- ✅ Requirements gathering, SRS & SDD documentation, system modeling.
- User Authentication & Profile module: registration, login, OAuth 2.0 / JWT, profile creation (Module 1).
- Backend API skeleton (Express) + MongoDB schema design via Mongoose (Module 7).
- VAPI Core basics: voice session initiation + transcript retrieval (Module 2, partial).
- Basic interview UI: interview type & persona selection screen in React (part of Module 3 UI).

### 60% Milestone
- Complete VAPI full-duplex pipeline + Dynamic Questioning Logic (Module 3).
- Fine-tune and integrate the Web Development question/answer-scoring model (Module 9).
- Live Coding & Technical Workspace (Module 4).
- Analytics & Scoring Engine — NLTK keyword + semantic similarity (Module 5).
- React frontend build-out + user dashboard.

### 100% Milestone — ✅ built (web)
- ✅ Dashboard & progress tracking + History + Replay (Module 6).
- ⏸ Mobile app (Flutter, optional) (Module 8) — deferred by the user until the web app is signed off.
- ✅ Integration testing (57 automated tests + CI), deployment setup (`DEPLOYMENT.md`), final report chapters 5–7.

---

## Features In Scope

- Landing page, top navbar (Dashboard · New Interview · Profile).
- Auth: email/password (JWT) + Google/GitHub OAuth 2.0; redirect to dashboard after login.
- Profile: create/edit academic background, target roles, preferred domains.
- Interview setup: type (HR/Behavioral, Python, System Design, Web Development) + persona (Strict, Friendly, Technical).
- Real-time voice interview via VAPI with adaptive follow-up questioning.
- Web Development track routed to a fine-tuned subject model.
- Inline live coding workspace for technical questions with AI evaluation.
- NLP scoring (relevance, keyword coverage, fluency) → Report Card.
- Progress dashboard with trends and session history; replay.

## Features Out of Scope

- Training a foundational LLM — all core AI is via third-party APIs (VAPI/GPT-4o); only the Web Dev subject model is fine-tuned (parameter-efficient / LoRA).
- Video, facial-expression, or body-language analysis — voice/text only.
- Full IDE virtualization, compiler infrastructure, or sandboxed remote code execution.
- Payment/subscription billing system (freemium is conceptual for the FYP).
- Team/multi-tenant accounts.
- Browser extension.

---

## Data Model (High Level)

Five core collections (detailed schema in `architecture.md`):

- **users** — account + profile.
- **interviewsessions** — one interview attempt (type, persona, timings, status).
- **transcripts** — per-session question/answer entries.
- **reportcards** — one scoring summary per session.
- **codesubmissions** — zero or more code answers per session.

Relationships: User `1..*` InterviewSession · InterviewSession `1..*` Transcript · InterviewSession `1..1` ReportCard · InterviewSession `0..*` CodeSubmission.

---

## Target User

A final-year university student or fresh graduate who:
- Is preparing for technical and/or behavioral job interviews.
- Wants realistic spoken practice without scheduling a human coach.
- Wants objective, data-driven feedback on their answers.
- Is comfortable with a modern web application and has a microphone + stable internet.

---

## Success Criteria

- A new user can sign up, complete a basic profile, and start an interview in under 5 minutes.
- The voice interview feels real: sub-800ms conversational latency for the VAPI pipeline under normal network conditions.
- Adaptive follow-ups clearly reference what the candidate actually said.
- The Web Development track demonstrably uses the fine-tuned model (not GPT-4o).
- Report Card scores feel fair and the breakdown is understandable.
- Transcripts and scores persist correctly in MongoDB and survive a mid-session disconnect.
- The dashboard shows meaningful progress after several sessions.
- UI is visually consistent across all pages (verified via `/imprint` + `ui-registry.md`).
