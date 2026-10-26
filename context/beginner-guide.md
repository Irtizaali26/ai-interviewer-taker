# SmartPrep — The Complete Beginner's Guide

> **Who this is for:** you know a little bit of Node.js (you can start a server), you've heard of REST APIs, and you've studied SQL in a course. You have **not** built a real full-stack app before. This guide starts from that point and walks you, piece by piece, through the entire SmartPrep project — what it is, how the pieces talk to each other, why each technology was chosen, and how data flows from a user's click all the way to the database, through the AI services, and back.
>
> Read it top to bottom once. Then keep it open as a map while you read the actual code.
>
> **Project status:** this guide describes the **finished project (100% milestone)** — accounts and profiles, live voice interviews, the fine-tuned Database model, AI scoring and report cards, the coding workspace, progress tracking with charts, session replay, automated tests, deployment, and the **Android app** (Section 19).

---

## Table of Contents

1. [The Big Picture — What Is SmartPrep?](#1-the-big-picture--what-is-smartprep)
2. [Foundations You Need Before Anything Else](#2-foundations-you-need-before-anything-else)
3. [The Tech Stack — What Each Piece Is and Why It's Here](#3-the-tech-stack--what-each-piece-is-and-why-its-here)
4. [The Three-Service Architecture](#4-the-three-service-architecture)
5. [Frontend Folder Structure, Explained](#5-frontend-folder-structure-explained)
6. [Backend Folder Structure, Explained](#6-backend-folder-structure-explained)
7. [The Database — MongoDB Explained for a SQL Student](#7-the-database--mongodb-explained-for-a-sql-student)
8. [Authentication — How Login Actually Works](#8-authentication--how-login-actually-works)
9. [The Complete User Journey](#9-the-complete-user-journey)
10. [Voice AI — What VAPI Is and How It Works](#10-voice-ai--what-vapi-is-and-how-it-works)
11. [The Fine-Tuned Database Model (the research part)](#11-the-fine-tuned-database-model-the-research-part)
12. [From Transcript to Report Card — the Scoring Pipeline](#12-from-transcript-to-report-card--the-scoring-pipeline)
13. [The Live Coding Workspace](#13-the-live-coding-workspace)
14. [Progress Dashboard, History and Replay](#14-progress-dashboard-history-and-replay)
15. [State Management — Zustand, Explained](#15-state-management--zustand-explained)
16. [Styling System — Tailwind + Design Tokens](#16-styling-system--tailwind--design-tokens)
17. [Full Request Lifecycle — Tracing One Login From Click to Database](#17-full-request-lifecycle--tracing-one-login-from-click-to-database)
18. [Testing — How We Know It Works](#18-testing--how-we-know-it-works)
19. [The Android App (Flutter)](#19-the-android-app-flutter)
20. [Running It Locally and Deploying It](#20-running-it-locally-and-deploying-it)
21. [Where the Project Stands](#21-where-the-project-stands)
22. [Glossary](#22-glossary)

---

## 1. The Big Picture — What Is SmartPrep?

SmartPrep is a website that helps a student **practice job interviews out loud, by voice, with an AI**, instead of just reading questions on a screen.

Here's the real-world flow a student experiences:

1. They sign up and fill in a short profile (background, target roles, preferred domains).
2. They pick an **interview type** (HR/Behavioral, Python, System Design, Web Development, or **Database (DBMS)**), an **AI interviewer persona** (Strict, Friendly, Technical), and a **difficulty** (Easy, Medium, Hard).
3. They click **Start**, and a real spoken conversation begins — the AI asks a question **out loud**, the student **speaks their answer**, and the AI reacts and asks a follow-up based on what was actually said.
4. If the interviewer asks for code, the student writes it in a **coding workspace** with syntax highlighting; the code is reviewed by AI and the interviewer comments on it out loud.
5. When the interview ends, everything that was said is turned into a **Report Card** — an overall score plus relevance, keyword coverage and fluency, question by question, with weak areas and strengths.
6. The **Dashboard** charts their scores over time, per subject, and shows what to practise next. **History** lists every session, and **Replay** plays an old interview back with the transcript highlighted in sync.

Why does this matter? Existing tools are either:
- **Text-only practice** (LeetCode-style) — no speaking practice at all, or
- **One-way recording tools** — you record yourself, but there's no live back-and-forth, and feedback comes late.

SmartPrep closes that gap: a live, two-way, spoken conversation with instant, data-driven feedback — available any time, without booking a human coach.

This is a **Final Year Project (FYP)** for a BS Computer Science degree, built in three phases (30% → 60% → 100%). Section 20 shows what each phase delivered.

---

## 2. Foundations You Need Before Anything Else

Before touching SmartPrep's code, make sure these ideas are solid. If you already know some of this, skim it — but read the MongoDB-vs-SQL section carefully, since your SQL background will actually work *against* you slightly if you assume MongoDB is "just SQL with different syntax."

### 2.1 Client–Server, still

You already know the basic shape: a **client** (the browser) sends a request to a **server**, the server does some work (maybe touching a database), and sends a **response** back. SmartPrep does exactly this, but split cleanly:

- The **frontend** (what runs in the browser) is a website built with React.
- The **backend** (what runs on a server somewhere) is a Node.js program that only ever answers HTTP requests — it renders no HTML pages itself.
- A third, smaller server — the **model service** — is a Python program that runs our own fine-tuned AI model. Only the backend talks to it.

These are **separate applications**, in separate folders, that only ever talk over HTTP. Neither one can "see inside" another. This separation is one of the most important rules of the project (Section 4).

### 2.2 What "REST API" really means here

- The frontend never touches the database. It only ever sends HTTP requests like `POST /api/auth/login` or `GET /api/interviews/123` to the backend.
- Every single response from the backend, success or failure, is wrapped the same way:
  ```json
  { "success": true, "data": { "...": "..." } }
  { "success": false, "error": "Invalid credentials" }
  ```
  This wrapper is called an **envelope**. Every endpoint uses it, without exception. That consistency means the frontend can write **one piece of code** that unwraps every response, instead of guessing the shape each time (see Section 17).

### 2.3 SQL vs. MongoDB — the important mental shift

You've studied SQL, where data lives in **tables** with a fixed set of **columns**, tables reference each other with **foreign keys**, and you query with `SELECT ... JOIN ...`.

SmartPrep uses **MongoDB** instead, a **NoSQL / document database**. Here's the translation table:

| SQL concept | MongoDB equivalent | Notes |
|---|---|---|
| Database | Database | Same idea |
| Table | **Collection** | e.g. the `users` collection |
| Row | **Document** | A single JSON-like object |
| Column | **Field** | Fields inside a document |
| Primary key (`id`) | `_id` (an `ObjectId`) | Auto-generated unique id |
| Foreign key | A field storing another document's `_id` | e.g. `InterviewSession.user` stores a `User._id` |
| `JOIN` | **`.populate()`** (via Mongoose), a second query, or embedding the data | MongoDB doesn't do classic joins; you either follow a reference or embed data inside the document |
| `GROUP BY` / `SUM` | the **aggregation pipeline** (`$match`, `$group`, `$sum`) | Used by the progress analytics to total answering time per session |
| Schema enforced by the DB engine | Schema enforced by **Mongoose** (in application code) | MongoDB itself doesn't force a shape on documents — Mongoose is the safety net |

A concrete example — a `User` document (notice it's just a JSON object, not a row):

```json
{
  "_id": "665f1a2b3c4d5e6f7a8b9c0d",
  "name": "Areeba Jadoon",
  "email": "areeba@example.com",
  "passwordHash": "$2a$12$...",
  "authProvider": "local",
  "role": "free",
  "profile": {
    "academicBackground": "BS Computer Science",
    "targetRoles": ["Backend Developer"],
    "preferredDomains": ["python", "system_design"]
  },
  "isProfileComplete": true,
  "createdAt": "2026-06-01T10:00:00Z"
}
```

`profile` is a **nested object inside the document** — in SQL you'd need a separate `profiles` table; here it's embedded because it always belongs to exactly one user and is always fetched with it.

**Mongoose** is the library between our Node.js code and MongoDB. It lets us define a `Schema` (fields, types, required-ness, allowed values) and turns that into a `Model` we query with methods like `.find()`, `.findById()`, `.create()` — similar in *purpose* to an ORM for SQL. Full schema details are in Section 7.

### 2.4 What "SPA" means

SmartPrep's frontend is a **Single Page Application (SPA)**. The browser loads **one** HTML page; after that, React swaps content in place as the user clicks around, without asking the server for new HTML. Page-to-page navigation (`/dashboard` → `/history`) is handled inside the browser by **React Router**. The backend only ever returns JSON.

One practical consequence: if you refresh the browser on `/replay/123`, the hosting server must still return `index.html` (React Router then shows the right page). That's what the "rewrite" rule in `vercel.json` and `nginx.conf` does (Section 19).

---

## 3. The Tech Stack — What Each Piece Is and Why It's Here

| Layer | Technology | What it is (plain terms) | Why it's used here |
|---|---|---|---|
| Frontend framework | **React 19** | A JS library for building UI out of reusable "components" that re-render when data changes | Industry-standard; the component model fits a multi-page app |
| Build tool | **Vite** | A fast dev server + bundler that turns source files into what the browser loads | Fast development; splits the app into per-page chunks |
| Language | **JavaScript (JSX)**, not TypeScript | Plain JS; `.jsx` files allow HTML-like syntax inside JS | Kept simple on purpose; JSDoc comments document shapes instead |
| Styling | **Tailwind CSS v4** | Small utility classes applied in JSX (`className="bg-card p-6 rounded-xl"`) | Fast, consistent styling; see Section 16 |
| UI components | **shadcn/ui** (on Base UI) | Accessible components (buttons, cards, dropdowns) whose source lives in our own `components/ui/` folder | Professional UI without building every button from scratch |
| Charts | **Recharts** | React components for line and bar charts | Dashboard score trend + weekly activity |
| Code editor | **react-simple-code-editor + Prism** | A lightweight textarea-based editor + a syntax highlighter | Coding workspace with highlighting, no heavy IDE |
| Client-side state | **Zustand** | A small global store for data many components share | Simpler than Redux; see Section 15 |
| HTTP client | **axios** | Like `fetch`, with interceptors | Used **only** inside `src/api/` |
| Routing | **React Router** | Client-side navigation between pages | Standard SPA navigation |
| Backend runtime | **Node.js** | JavaScript outside the browser, as a server | You know the basics already |
| Backend framework | **Express 5** | Defines HTTP routes and middleware | Lightweight, the most common Node API framework |
| ODM | **Mongoose** | Schemas/models for MongoDB | Structure and validation on a schema-less database |
| Validation | **zod** | Declares "what a valid request body/query looks like" | Rejects bad input before it reaches the business logic |
| Database | **MongoDB** (Atlas in production, local for dev) | Stores everything — see Section 7 | Flexible, nested documents (profiles, question plans, replay timelines) |
| Auth | **JWT** + **OAuth 2.0** (Google/GitHub) | A signed token proving "this request is from user X" + login with an existing account | See Section 8 |
| Voice AI | **VAPI** (Deepgram STT → GPT-4o → ElevenLabs TTS) | A service that runs the real-time spoken conversation | See Section 10 — the core of the product |
| LLM in the call | **OpenAI GPT-4o** (inside VAPI) | Understands answers and generates the next question | The "AI brain" of the interviewer |
| Grading / review LLM | **Google Gemini (Flash)** | Splits transcripts into Q/A pairs, grades open-ended answers, reviews code | Fast, cheap, supports strict JSON output |
| Subject model | **Fine-tuned FLAN-T5** on a **FastAPI** (Python) service | Our own model trained on a 1,793-question DBMS dataset | The research contribution — Section 11 |
| NLP scoring | **NLTK + scikit-learn** (TF-IDF) | Stemmed keyword coverage, text similarity, pace/filler analysis | Objective, explainable metrics — Section 12 |
| Tests | **node:test**, **Vitest** | Built-in Node test runner (backend) and Vite's test runner (frontend) | Section 18 |
| Deployment | **Vercel**, **Render**, **Hugging Face Spaces**, **MongoDB Atlas**, **Docker**, **GitHub Actions** | Hosting for each piece + containers + automatic testing on every push | Section 19 |

---

## 4. The Three-Service Architecture

The single most important structural fact about this project: **it is independent applications with hard boundaries between them.**

```mermaid
flowchart LR
    subgraph Browser["User's Browser"]
        FE["interview-buddy-frontend
React + Vite SPA"]
    end

    subgraph Cloud["Third-Party AI Services"]
        VAPI["VAPI
STT to GPT-4o to TTS"]
        GEM["Google Gemini
segmentation, grading, code review"]
    end

    subgraph Server["Backend Server"]
        BE["interview-buddy-backend
Node + Express + Mongoose API"]
    end

    MS["smartprep-model-service
FastAPI + fine-tuned FLAN-T5
+ NLP scoring"]

    DB[("MongoDB")]

    FE -- "REST API
JSON, JWT in header" --> BE
    FE -- "live voice
public key" --> VAPI
    BE -- "reads / writes" --> DB
    BE -- "question plans, scoring
X-API-Key" --> MS
    BE -- "grading, segmentation,
code review" --> GEM
    BE -- "recording + timestamps
private key" --> VAPI
```

**Why split it this way?**
- The frontend is deployed as a static site (Vercel) — it holds **no secrets**.
- The backend is the **only** place that holds real secrets (database password, JWT secret, Gemini key, VAPI private key, model-service key). Anything in frontend code is visible to every visitor, so this separation is a security requirement, not a style choice.
- VAPI's voice streaming runs **directly in the browser** (only a browser can access the microphone) using a **public** key. The backend uses a separate **private** key, after the call, to fetch the recording for replay.
- The model service is Python because the machine-learning ecosystem (PyTorch, Transformers, NLTK, scikit-learn) lives in Python. It's a separate server so the Node backend stays light, and so the app **keeps working if the model service is down** — every call to it has a fallback (Section 12).

---

## 5. Frontend Folder Structure, Explained

```
interview-buddy-frontend/
├── index.html                 → the single HTML page the whole SPA boots from
├── vite.config.js             → Vite build config + the "@/" import shortcut (→ src/)
├── vercel.json                → deployment: SPA rewrites + security/caching headers
├── Dockerfile + nginx.conf    → build the app and serve it with nginx (docker compose)
├── package.json               → npm packages + scripts (dev, build, lint, test)
└── src/
    ├── main.jsx               → entry point: mounts <App />
    ├── App.jsx                → every route; signed-in pages are lazy-loaded (own download chunk)
    ├── index.css              → Tailwind setup + every design token (colours, chart series, code-editor colours)
    │
    ├── pages/                 → one file per URL. Thin — they arrange components.
    │   ├── Landing.jsx           "/"            marketing homepage
    │   ├── Login.jsx / Register.jsx / OAuthCallback.jsx
    │   ├── Dashboard.jsx         "/dashboard"   stats, score trend, subject progress, activity, focus areas
    │   ├── InterviewSetup.jsx    "/interview/setup"  type + persona + difficulty
    │   ├── Interview.jsx         "/interview/:id"    the live voice call + coding workspace
    │   ├── Report.jsx            "/report/:id"       the report card
    │   ├── History.jsx           "/history"          every session, filters, pagination, delete
    │   ├── Replay.jsx            "/replay/:id"       audio/transcript replay with sync highlighting
    │   ├── Profile.jsx           "/profile"
    │   └── NotFound.jsx          any unknown URL
    │
    ├── components/
    │   ├── ui/                   shadcn primitives ONLY: Button, Card, Input, Badge, Skeleton...
    │   ├── layout/               Navbar, AppShell, ProtectedRoute, ErrorBoundary
    │   ├── auth/                 LoginForm, RegisterForm, OAuthButtons, AuthLayout
    │   ├── interview/            CodingPanel, CodeEditor
    │   ├── report/               ScoreGauge, ScoreBar
    │   ├── dashboard/            ScoreTrendChart, ActivityChart, TypeProgress, FocusAreas, SessionList, chartTheme.js
    │   ├── history/              HistoryRow
    │   ├── replay/               ReplayTimeline, ReplayTranscript
    │   └── profile/              ProfileForm
    │
    ├── api/                   → THE ONLY PLACE ALLOWED TO DO HTTP. One file per backend resource.
    │   ├── client.js             shared axios instance + interceptors (Section 17)
    │   ├── auth.api.js           register, login, me, oauthStartUrl
    │   ├── profile.api.js        getProfile, updateProfile
    │   ├── interview.api.js      createSession, listSessions, getSession, deleteSession, getReplay,
    │   │                         saveTranscript, endSession, submitCode
    │   ├── report.api.js         getReport, regenerateReport
    │   └── progress.api.js       getProgress
    │
    ├── store/                 → Zustand global state (Section 15)
    ├── hooks/
    │   ├── useVapiSession.js     wires the voice call's events into the store and saves the result
    │   ├── useReplayPlayback.js  the replay "clock" (audio element or a virtual timer)
    │   └── useApiResource.js     load data for a key; gives { data, error, loading }
    ├── lib/                   → pure helpers (no React, no HTTP) — easy to unit-test
    │   ├── utils.js              cn() — merges Tailwind classes safely
    │   ├── vapi.js               creates the VAPI browser client
    │   ├── transcriptMapper.js   raw voice events → Q/A pairs + replay timeline
    │   ├── replay.js             "which transcript line is playing right now?"
    │   ├── score.js              score bands (strong / good / weak)
    │   ├── format.js             clock, date and +/− formatting
    │   └── __tests__/            Vitest unit tests for the helpers above
    └── config/
        ├── constants.js          interview types, personas, statuses, routes — defined ONCE
        ├── interviewMeta.js      icon + colour per type/persona (incl. chart series colours)
        └── assistantConfig.js    builds the AI interviewer's system prompt (Section 10)
```

**The golden rule of this folder structure** — data flows in one direction:

```mermaid
flowchart LR
    pages["pages/"] --> components["components/"]
    components --> hooks["hooks/"]
    hooks --> api["api/"]
    api -->|"HTTP"| backend[("Backend")]
    components -. "read/write state" .-> store["store/ Zustand"]
    components -. "pure helpers" .-> lib["lib/ + config/"]
```

A component never imports `axios` and never hardcodes a URL. It calls a function from `api/` (often through a hook) and reads/writes shared data through a Zustand store. If the backend URL changes, you only touch the `VITE_API_URL` environment variable — nothing else.

**Lazy loading.** `App.jsx` uses `React.lazy(() => import("@/pages/Dashboard"))` for signed-in pages. The chart library and the voice SDK are large, so they're only downloaded when a page that needs them is opened. While a page downloads, `AppShell` shows skeleton placeholders; if a page crashes, `ErrorBoundary` shows a friendly "Reload page" message instead of a blank screen.

---

## 6. Backend Folder Structure, Explained

```
interview-buddy-backend/
├── package.json             → "type": "module" (import/export) + scripts: start, dev, test
├── Dockerfile               → container image for any host
├── .env / .env.example      → real secrets (never committed) / the documented list of settings
├── test/                    → unit tests (pure helpers) + an API integration test
└── src/
    ├── server.js            → boot: connect to MongoDB, THEN start listening
    ├── app.js               → Express app: helmet, CORS, JSON parsing (1 MB cap), logging, routes, error handler
    │
    ├── config/
    │   ├── db.js               connectDB()
    │   └── env.js              reads process.env ONCE, fails fast if something required is missing
    │
    ├── models/              → Mongoose SCHEMAS ONLY (no logic)
    │   ├── User.js  InterviewSession.js  Transcript.js  ReportCard.js  CodeSubmission.js
    │
    ├── routes/              → URL + verb → controller. No logic.
    │   ├── index.js            mounts everything under /api
    │   ├── health.routes.js    GET /api/health
    │   ├── auth.routes.js      register / login (rate-limited), me, OAuth
    │   ├── profile.routes.js
    │   ├── interview.routes.js list / create / get / delete / replay / transcript / end / code
    │   ├── report.routes.js    get / regenerate
    │   └── progress.routes.js  GET /api/progress
    │
    ├── controllers/         → read req, call ONE service, send res
    │
    ├── services/            → ALL business logic + database + third-party calls
    │   ├── auth.service.js           bcrypt, JWT, OAuth exchange
    │   ├── profile.service.js
    │   ├── interview.service.js      sessions, question plans, transcript save, end, delete, history
    │   ├── sessionAccess.service.js  "does this session belong to this user?" (404 otherwise)
    │   ├── subjectModel.service.js   HTTP client for the Python model service
    │   ├── gemini.service.js         shared Gemini client (strict JSON output, model fallback)
    │   ├── segmentation.service.js   transcript → clean question/answer pairs
    │   ├── answerGrading.service.js  Gemini grading for open interview types
    │   ├── scoring.service.js        builds the ReportCard
    │   ├── code.service.js           coding-workspace review
    │   ├── vapi.service.js           VAPI server API (private key): recording + timestamps
    │   ├── replay.service.js         builds the replay timeline
    │   └── progress.service.js       loads data for the dashboard analytics
    │
    ├── middleware/
    │   ├── auth.middleware.js        verify JWT, attach req.user
    │   ├── validate.middleware.js    validate(schema) for bodies, validateQuery(schema) for ?query
    │   ├── rateLimit.middleware.js   max 20 login/register attempts per IP per 15 min
    │   ├── notFound.middleware.js    unknown route → 404
    │   └── error.middleware.js       the ONE place that turns any error into JSON
    │
    ├── validators/          → zod schemas per resource
    ├── utils/               → pure helpers (unit-tested): token, ApiError, asyncHandler,
    │                          textScoring (fallback scorer), transcriptSegmentation, answerGrading,
    │                          replayTimeline, progressStats, interviewDomains, sanitizeUser
    └── constants/index.js   → every enum: INTERVIEW_TYPES, PERSONAS, SESSION_STATUS, DIFFICULTY,
                               SCORING_ENGINES, REPLAY_SOURCES, ...
```

**The golden rule of the backend** — a strict, one-directional chain:

```mermaid
flowchart LR
    Client(("Frontend / Postman")) -->|"HTTP request"| mw["middleware
auth, validate, rate limit"]
    mw --> routes["routes/
URL to controller"]
    routes --> controllers["controllers/
read req, call service, send res"]
    controllers --> services["services/
ALL business logic + 3rd-party calls"]
    services --> models["models/
Mongoose schemas"]
    models --> db[("MongoDB")]
    services --> ext(("Model service,
Gemini, VAPI"))
```

**Why layer it like this?**
- A **controller** never touches the database — change *how* a session is created in `interview.service.js` and every route that creates sessions benefits.
- **Pure helpers** in `utils/` (no database, no network) hold the tricky logic — scoring formulas, timeline building, progress maths — so they can be tested in milliseconds without starting a server.
- Every error is funnelled to `error.middleware.js`, the **only** place that decides what error the client sees, so no stack trace or raw database error ever leaks. Expected client errors (400/401/404) are logged as one line; real server errors (500) keep the full stack trace.

### 6.1 The API at a glance

| Method & path | What it does |
|---|---|
| `GET /api/health` | Is the server up? Is the database connected? Is the model service reachable? |
| `POST /api/auth/register`, `POST /api/auth/login` | Create account / log in → `{ user, token }` (rate-limited) |
| `GET /api/auth/me` | The logged-in user |
| `GET /api/auth/google`, `/github` (+ `/callback`) | OAuth login |
| `GET /api/profile`, `PUT /api/profile` | Read / update the profile |
| `GET /api/interviews?type=&status=&sort=&page=&limit=` | History list with filters + pagination, each with its score |
| `POST /api/interviews` | Create a session (DBMS sessions get a question plan from the model) |
| `GET /api/interviews/:id` | Session + transcript + code submissions |
| `DELETE /api/interviews/:id` | Delete a session and its transcript, report and code |
| `POST /api/interviews/:id/transcript` | Save the transcript (+ replay timings) |
| `POST /api/interviews/:id/end` | End the call → background scoring + recording capture |
| `POST /api/interviews/:id/code` | Submit code for review |
| `GET /api/interviews/:id/replay` | Replay timeline (+ recording link if available) |
| `GET /api/reports/:id`, `POST /api/reports/:id/regenerate` | Report card / re-score |
| `GET /api/progress` | All dashboard analytics in one call |

Every route except health, register/login and OAuth requires a valid JWT, and **every query is scoped to the logged-in user** — asking for someone else's session id returns 404, exactly like a session that doesn't exist (so ids can't be probed).

---

## 7. The Database — MongoDB Explained for a SQL Student

There are five **collections** (collection = table):

| Collection | Purpose in plain English |
|---|---|
| **users** | One document per person: login credentials (or OAuth identity) and profile. |
| **interviewsessions** | One per interview attempt: type, persona, difficulty, status, times, the DBMS question plan, and the **replay timeline**. |
| **transcripts** | One per question–answer pair in a session (with how long the answer took). |
| **reportcards** | One per finished session: all the scores, per-question breakdown, weak areas, strengths. |
| **codesubmissions** | Zero or more per session: the code, language, AI feedback and score. |

### 7.1 Relationships (translated from SQL foreign keys)

- **User → InterviewSession**: one-to-many (`InterviewSession.user` stores the `User._id`).
- **InterviewSession → Transcript**: one-to-many (`Transcript.session`).
- **InterviewSession → ReportCard**: one-to-one — `ReportCard.session` is `unique`, so a session can never get two report cards.
- **InterviewSession → CodeSubmission**: one-to-many, optional.

Deleting a session deletes its transcripts, report card and code submissions too (the backend does this explicitly — MongoDB has no `ON DELETE CASCADE`).

### 7.2 ER Diagram

```mermaid
erDiagram
    USER ||--o{ INTERVIEW_SESSION : initiates
    INTERVIEW_SESSION ||--o{ TRANSCRIPT : contains
    INTERVIEW_SESSION ||--o| REPORT_CARD : produces
    INTERVIEW_SESSION ||--o{ CODE_SUBMISSION : "may include"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string authProvider
        string oauthId
        string role
        object profile
        boolean isProfileComplete
    }

    INTERVIEW_SESSION {
        ObjectId _id PK
        ObjectId user FK
        string type
        string persona
        string difficulty
        array questionPlan
        string questionSource
        string status
        string vapiCallId
        date startTime
        date endTime
        object replay
    }

    TRANSCRIPT {
        ObjectId _id PK
        ObjectId session FK
        number order
        string question
        string answerText
        number durationSec
    }

    REPORT_CARD {
        ObjectId _id PK
        ObjectId session FK
        number overallScore
        number relevanceScore
        number keywordScore
        number fluencyScore
        array perQuestion
        array weakAreas
        array strengths
        string engine
        boolean modelUsed
    }

    CODE_SUBMISSION {
        ObjectId _id PK
        ObjectId session FK
        string code
        string language
        string question
        string feedback
        number score
        string reviewer
    }
```

### 7.3 Embedded data: when to nest instead of making a new collection

Two fields on `InterviewSession` are **embedded arrays** rather than separate collections:
- `questionPlan` — the 5 questions the fine-tuned model picked for a DBMS interview. They only make sense inside that session.
- `replay` — `{ source, recordingUrl, durationSec, turns: [{ role, text, startSec, endSec }] }`, the timeline the Replay page plays. Always read together with the session, never on its own.

Rule of thumb: **embed** when the data belongs to exactly one parent and is always loaded with it; **reference** (separate collection) when it grows without limit or is queried on its own (transcripts, report cards).

### 7.4 A note on **enums**

Fields like `type` (`hr | python | system_design | web_development | database`), `persona` (`strict | friendly | technical`), `difficulty` (`easy | medium | hard`) and `status` (`created | in_progress | completed | interrupted`) are **enums** — a fixed list of allowed values. Mongoose enforces them, and each list is defined **exactly once**, in `constants/index.js` on the backend and mirrored in `config/constants.js` on the frontend — never typed as a raw string elsewhere.

### 7.5 Why `passwordHash` has `select: false`

It tells Mongoose: "never include this field in a query result unless I explicitly ask." A normal `User.findById(id)` therefore **cannot** leak the hash by accident; only the login logic opts in with `.select("+passwordHash")`.

---

## 8. Authentication — How Login Actually Works

### 8.1 What is a JWT, in plain terms?

A **JWT (JSON Web Token)** is a string the backend hands to the browser after a successful login. It's like a wristband at a concert: it proves "this person already checked in" without re-checking ID at every door. It contains the user's id and role, **signed** with a secret (`JWT_SECRET`) only the backend knows. Anyone can *read* a JWT, but nobody can *forge* one without the secret.

After login, the frontend attaches the token to every request:
```
Authorization: Bearer <the-long-token-string>
```
`auth.middleware.js` checks the signature on every protected route and attaches `req.user`, so every controller knows who is asking.

### 8.2 Local login (email + password) sequence

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant BE as Backend
    participant DB as MongoDB

    U->>FE: Types email + password, clicks Login
    FE->>BE: POST /api/auth/login email, password
    BE->>BE: rate limit check (20 tries / 15 min / IP)
    BE->>DB: User.findOne email .select passwordHash
    DB-->>BE: user document
    BE->>BE: bcrypt.compare password, user.passwordHash
    alt password correct
        BE->>BE: signToken sub user._id, role
        BE-->>FE: success true, data user, token
        FE->>FE: useAuthStore.setAuth(user, token)
        FE->>U: redirect to /dashboard
    else password wrong
        BE-->>FE: success false, error Invalid credentials, 401
        FE->>U: show inline error message
    end
```

The password is never sent back, never logged, never stored in plain text — only its **bcrypt hash** (a one-way scrambled version) is stored, and login only *compares* against it. The **rate limiter** stops someone from guessing passwords thousands of times per minute.

### 8.3 OAuth login (Google/GitHub)

The user clicks "Continue with Google." The browser goes to the backend (`/api/auth/google`), which redirects to Google. Google sends the user back to `/api/auth/google/callback` with a code; the backend exchanges it for the user's profile, finds-or-creates the matching `User` (linked by email), and issues **the exact same kind of app JWT** as local login. It then redirects to the frontend's `/oauth/callback?token=...` page, which stores the token. From then on nothing in the app cares *how* someone logged in.

### 8.4 Protected routes, both sides

- **Backend:** protected routes run `requireAuth` before the controller.
- **Frontend:** signed-in pages sit under `<ProtectedRoute>`, which redirects to `/login` when there's no token and returns the user to the page they wanted after login.

---

## 9. The Complete User Journey

```mermaid
flowchart TD
    Start(["Visitor lands on Landing page"]) --> Choice{"Has an account?"}
    Choice -- "No" --> Register["Register
email/password or Google/GitHub"]
    Choice -- "Yes" --> Login["Login"]
    Register --> Dashboard
    Login --> Dashboard["Dashboard
stats, score trend, subject progress"]

    Dashboard --> ProfileCheck{"Profile complete?"}
    ProfileCheck -- "No" --> Profile["Fill Profile"]
    Profile --> Dashboard
    ProfileCheck -- "Yes" --> NewInterview["New Interview"]

    NewInterview --> Setup["Setup: type + persona + difficulty"]
    Setup --> CreateSession["Backend creates InterviewSession
(DBMS: fine-tuned model plans 5 questions)"]
    CreateSession --> LiveInterview["Live Interview: voice call via VAPI"]

    LiveInterview --> Talk["AI asks aloud, candidate answers,
AI reacts + follows up"]
    Talk -- "loop" --> Talk
    Talk -. "coding question" .-> Code["Coding workspace:
submit, AI review, spoken feedback"]
    Code -.-> Talk
    Talk --> End["End Interview (or time limit / dropped call)"]
    End --> Persist["Save transcript + replay timings,
mark completed / interrupted"]

    Persist --> Score["Background: segment, score,
save Report Card"]
    Persist --> Capture["Background: copy VAPI recording
+ exact timestamps"]
    Score --> ReportPage["Report Card"]
    ReportPage --> Replay["Replay with synced transcript"]
    ReportPage --> DashboardAgain["Dashboard + History updated"]
    DashboardAgain --> NewInterview
```

Every step in this diagram is built — on the website and in the Android app.

---

## 10. Voice AI — What VAPI Is and How It Works

### 10.1 The problem VAPI solves

A real spoken conversation with an AI needs three things chained together, in well under a second, every time someone talks:

1. **Speech-to-Text (STT)** — candidate's audio → text (Deepgram, inside VAPI).
2. **LLM** — text → the interviewer's reply (GPT-4o, inside VAPI).
3. **Text-to-Speech (TTS)** — reply → spoken audio (ElevenLabs, inside VAPI).

VAPI provides all three as one product, including microphone streaming, turn-taking and letting the candidate **interrupt** the AI mid-sentence (full-duplex).

```mermaid
flowchart LR
    Mic(["Candidate speaks"]) --> STT["Speech-to-Text
Deepgram"]
    STT --> LLM["GPT-4o
understands answer,
generates next question"]
    LLM --> TTS["Text-to-Speech
ElevenLabs"]
    TTS --> Speaker(["Candidate hears the reply"])
```

Our job is to (1) tell VAPI *what kind of interviewer to be* and (2) capture the conversation.

### 10.2 The system prompt — "what kind of interviewer to be"

`config/assistantConfig.js` builds the interviewer's instructions from the session:
- **Persona** sets the tone (Strict: direct and exacting; Friendly: warm; Technical: deep-dives into trade-offs).
- **Difficulty** sets the level (fundamentals → internals and edge cases).
- **Domain lock**: an HR interview stays HR even if the candidate drifts to another topic.
- **Assessor, not teacher**: the AI reacts in one short sentence, never explains or gives away answers (scoring happens afterwards).
- **DBMS interviews** get the 5 questions planned by our fine-tuned model, asked in order with at most one follow-up each (Section 11).
- The call is capped at **10 minutes** (`maxDurationSeconds`), and **recording is enabled** (`artifactPlan`) so it can be replayed.

### 10.3 Two keys, two places

| | Runs in | Uses key | Why |
|---|---|---|---|
| **Browser client** (`@vapi-ai/web`) | The user's browser | **Public** key (`VITE_VAPI_PUBLIC_KEY`) | Needs microphone access; the public key can only start calls |
| **Server client** (`vapi.service.js`) | The backend | **Private** key (`VAPI_PRIVATE_KEY`) | Reads a finished call's recording + timestamps; this key can do account-level things, so it never reaches the browser |

### 10.4 The interview sequence

```mermaid
sequenceDiagram
    actor C as Candidate
    participant FE as Frontend
    participant BE as Backend
    participant MS as Model service
    participant DB as MongoDB
    participant V as VAPI

    C->>FE: Picks type, persona, difficulty; Start
    FE->>BE: POST /api/interviews
    opt Database (DBMS) interview
        BE->>MS: POST /questions (difficulty, 5)
        MS-->>BE: planned questions from the 1,793-question bank
    end
    BE->>DB: create InterviewSession
    BE-->>FE: session (+ question plan)

    FE->>V: vapi.start(assistantConfig)
    V-->>C: asks the first question aloud
    loop each turn
        C-->>V: speaks
        V-->>FE: message: final transcript segment
        FE->>FE: push into useInterviewStore (with arrival time)
    end

    C->>FE: End Interview
    FE->>V: vapi.stop()
    FE->>BE: POST /:id/transcript (Q/A pairs + replay turns + call length)
    FE->>BE: POST /:id/end (status, vapiCallId)
    BE->>DB: status completed, endTime
    par background
        BE->>BE: score the transcript, save ReportCard
    and background
        BE->>V: GET /call/:id (private key) after a few seconds
        V-->>BE: recording URL + exact timestamps
        BE->>DB: session.replay = VAPI timeline
    end
```

### 10.5 Key event names used in code (`useVapiSession.js`)

| VAPI event | What it means | What we do with it |
|---|---|---|
| `call-start` | The call connected | Status `in_progress`; remember the start time |
| `speech-start` / `speech-end` | The AI started/stopped talking | Drives the voice-orb animation |
| `message` (`transcript`, `final`) | A finished piece of speech-to-text | Appended to the live transcript with its arrival time |
| `call-end` | The call ended | Save transcript + end session (`completed` or `interrupted`) |
| `error` | Something went wrong | Show a message, save what we have as `interrupted` |

The hook also exposes `notifyInterviewer(text)`, which sends a hidden system message into the live call (`vapi.send({ type: "add-message", ... })`). The coding workspace uses it so the interviewer **speaks** the code-review feedback (Section 13).

### 10.6 What if the connection drops?

It's treated as an expected case: the session becomes `interrupted` (not `completed`), whatever was said so far is saved and still scored, and only the questions actually asked are scored — the candidate isn't penalised for questions they never reached. Leaving the page mid-call does the same thing.

---

## 11. The Fine-Tuned Database Model (the research part)

General-purpose models like GPT-4o are good at conversation but are not specialised in grading one subject consistently. SmartPrep's research contribution is a **subject model** for **Database Management Systems (DBMS)**:

- **Dataset:** 1,793 DBMS interview questions across 21 topics (fundamentals, ER modelling, SQL, joins, normalisation, transactions, concurrency, indexing, NoSQL, ...) with reference answers, keywords and graded example answers — in `smart_prep_Model/smartprep_dbms_dataset/` (with the generator scripts that built it) and `smartprep-model-service/data/`.
- **Model:** Google's **FLAN-T5** (a text-to-text transformer) fine-tuned on that dataset to grade an answer against the question (excellent / good / average / poor / incorrect → a 0–10 grade). The merged weights (~1 GB) live in `smart_prep_Model/` — too large for git, so they're kept locally and uploaded to the Hugging Face Hub for deployment.
- **Service:** `smartprep-model-service/` is a small **FastAPI** app:

| Endpoint | Purpose |
|---|---|
| `GET /health` | Status, question-bank size, whether the model finished loading |
| `POST /questions` | Pick N questions for a difficulty from the bank (balanced across topics) |
| `POST /score` | Score answers: NLP metrics + the fine-tuned model's grade |
| `POST /generate` | Raw model generation (testing) |
| `GET /topics` | Topics in the bank |

The model loads in a **background thread**, so the service answers immediately while the weights load. In production every endpoint except `/health` requires a shared secret header (`X-API-Key`) that only our backend knows.

**Routing rule (one place only):** `SUBJECT_MODEL_TYPES = ["database"]` in `constants/index.js`. `interview.service.js` asks the model service for a question plan only for those types; every other type is driven by GPT-4o in the call. If the model service is down, DBMS interviews fall back to GPT-4o questions — the app never breaks.

---

## 12. From Transcript to Report Card — the Scoring Pipeline

When a session ends, `scoring.service.js` runs in the background (so ending the call stays instant). If it fails, opening the report re-runs it on demand.

```mermaid
flowchart TD
    T["Saved transcript
(raw question/answer turns)"] --> S["1. Segmentation
Gemini labels turns BY NUMBER;
code validates + rebuilds pairs"]
    S -->|"Gemini unavailable"| SF["Fallback: plan markers (DBMS)
or rules (others)"]
    S --> P["Clean pairs: real questions only,
follow-ups merged, chatter dropped"]
    SF --> P
    P --> Q{"Interview type?"}
    Q -- "Database" --> M["2a. Model service:
keyword + TF-IDF relevance + fluency
+ fine-tuned FLAN-T5 grade"]
    Q -- "HR / Python / System Design / Web" --> G["2b. Gemini grading:
key points covered, relevance, grade 0-10"]
    G -->|"unavailable"| M2["Model service rule metrics"]
    M -->|"down"| JS["3. Built-in JS scorer
(last resort)"]
    M2 -->|"down"| JS
    M --> R["ReportCard saved"]
    G --> R
    M2 --> R
    JS --> R
```

### 12.1 Step 1 — Segmentation (why it exists)

A raw transcript contains greetings, "can you repeat that?", follow-ups and goodbyes. If each became a "question", the score would be nonsense. Gemini is asked to label which turn numbers are questions, follow-ups, answers or chatter — it returns **numbers only, never text**, so it cannot reword what the candidate said. Code then checks the labels strictly and rebuilds every pair from the original words. If Gemini's answer is invalid, deterministic fallbacks take over. The labels are stored, so re-scoring the same transcript gives the same result.

### 12.2 Step 2 — The metrics

| Metric | How it's measured |
|---|---|
| **Keyword coverage** | DBMS: % of the reference answer's key terms the candidate said (NLTK Porter stemming, so "normalise" matches "normalisation"). Open types: % of Gemini's 3–6 expected key points covered. |
| **Relevance** | DBMS: TF-IDF cosine similarity between the answer and the reference answer. Open types: Gemini's 0–100 relevance judgement. |
| **Fluency** | 45% speaking pace (110–170 words/min is ideal, from the measured answer duration) + 35% filler words ("um", "like", "basically"...) + 20% answer length. |
| **Grade** | DBMS: the fine-tuned model's 0–10 grade. Open types: Gemini's 0–10 grade. |

Combining them (the same formula for every engine, so scores are comparable):

```
content = 50% × (0.55 × relevance + 0.45 × keyword)  +  50% × (grade × 10)
overall = 0.8 × content + 0.2 × fluency
session score = average of the questions' overall scores (unanswered = 0)
```

Weak areas (topics/skills that scored low) and strengths (80+) are attached, and the report records which **engine** produced it (fine-tuned model, Gemini, or fallback) — shown as a badge on the Report page.

---

## 13. The Live Coding Workspace

On the Interview page, the collapsible **Coding Workspace** (`CodingPanel.jsx` + `CodeEditor.jsx`) lets the candidate:

1. Pick a language (Python, JavaScript, Java, C++) and optionally type the task.
2. Write code in an editor with **syntax highlighting** (Prism) — Tab indents, colours follow the design tokens so it works in light and dark mode.
3. Submit → `POST /api/interviews/:id/code` → `code.service.js` asks Gemini to review logic, correctness and readability (an offline structural check is used if Gemini is unavailable) → a `CodeSubmission` is saved with feedback and a 0–100 score.
4. The feedback appears in the panel **and** is sent into the live call, so the interviewer acknowledges it **out loud** in a sentence or two (without reading the code or giving away the solution).

The code is **not executed** — sandboxed code execution was out of scope; it's reviewed, like a human interviewer reading your whiteboard.

---

## 14. Progress Dashboard, History and Replay

### 14.1 The Dashboard (`GET /api/progress`)

`progress.service.js` loads every session the user owns with its report card, and the pure function `computeProgress()` in `utils/progressStats.js` turns them into:

| Output | Meaning |
|---|---|
| `totals` | sessions, completed, average / best / latest score, **improvement** (average of your last 3 scored sessions minus your first 3), practice minutes, sessions this week, **day streak** |
| `timeline` | every scored session in date order → the **score trend line chart** (filter by type; switch to sub-scores; click a dot to open that report) |
| `byType` | average, best, latest and change per interview type → **Progress by subject** |
| `activity` | sessions per week for the last 8 weeks → **Weekly activity** bar chart |
| `weakAreas` / `strengths` | the weak areas/strengths that recur most across report cards → **What to practise next** |

Doing this in one endpoint means the dashboard makes one request instead of dozens.

### 14.2 History (`/history`)

Every session, newest or oldest first, filterable by type and status, 10 per page (`GET /api/interviews?type=hr&status=completed&page=2`). Each row links to the Report and Replay, and can be deleted with a two-step "Confirm delete".

### 14.3 Replay (`/replay/:id`) — how the sync works

A replay is a **timeline**: a list of turns `{ role, text, startSec, endSec }` plus, when available, the call recording. There are three sources, best first:

| Source | Where it comes from | Accuracy |
|---|---|---|
| `vapi` | The backend copies the call's **recording link and exact speaker timestamps** from VAPI a few seconds after the call ends (retries at 8s, 20s, 60s). VAPI only keeps call history for **14 days** on the current plan, which is why it's copied immediately instead of fetched later. | Exact, with audio |
| `client` | During the call, the browser notes when each speech segment arrived; start times are estimated from its length. Saved with the transcript. | Good, text only |
| `estimated` | For sessions recorded before replay existed: rebuilt from the saved Q/A pairs at an average speaking pace (2.5 words/second). | Approximate, text only |

> **Audio needs a readable recording link.** On the current VAPI account the recordings are written to a private Cloudflare R2 bucket, so the links can't be played (HTTP 400) and replay uses the exact VAPI timestamps with the text only. Making that bucket public — or letting VAPI use its default storage — turns audio on without any code change.

The Replay page's **clock** (`useReplayPlayback`) is the `<audio>` element when there's a recording, or a virtual timer otherwise (it also takes over automatically if the recording link has expired). Many times a second, `activeTurnIndex(turns, time)` — a binary search in `lib/replay.js` — finds the line being spoken, which is highlighted and kept in view. You can click any line to jump there, scrub the timeline (interviewer and candidate segments are drawn in different colours), change speed (1×–2×), and use Space / ← / → shortcuts.

---

## 15. State Management — Zustand, Explained

### 15.1 Why do we need this at all?

Some data — "who is logged in?" — is needed by many components at once (Navbar, ProtectedRoute, Dashboard). Passing it down manually through every component ("prop drilling") gets messy. **Zustand** gives you a small global store any component can read or write.

### 15.2 The three stores

| Store | Holds | Used by |
|---|---|---|
| `useAuthStore` | `user`, `token`, `setAuth()`, `logout()` (mirrored to `sessionStorage` so a refresh keeps you logged in) | Navbar, ProtectedRoute, `api/client.js`, Login/Register |
| `useInterviewStore` | `sessionId`, `status`, `speaking`, `muted`, `vapiCallId`, live `transcript[]` | Interview page, `useVapiSession` |
| `useUIStore` | UI-only things (theme) | Anywhere |

### 15.3 How a component uses it

```jsx
// Subscribe to the ONE field you need — the component re-renders only when it changes.
const token = useAuthStore((state) => state.token);
```

```js
// src/store/useAuthStore.js — simplified
import { create } from "zustand";

export const useAuthStore = create((set) => ({
  user: null,
  token: null,
  setAuth: (user, token) => set({ user, token }),
  logout: () => set({ user: null, token: null }),
}));
```

Outside a React component (e.g. inside the axios interceptor) you can't use the hook form; call `useAuthStore.getState().token` instead (Section 17).

### 15.4 Server data is *not* put in stores

Lists of sessions, reports or progress are fetched where they're shown, with the small `useApiResource(key, load)` hook: it re-loads whenever `key` changes (e.g. a filter), ignores responses that arrive after you've moved on, and returns `{ data, error, loading }` — so each page handles its loading skeleton, error message and empty state.

---

## 16. Styling System — Tailwind + Design Tokens

Tailwind lets you style directly in JSX:

```jsx
<div className="bg-card text-card-foreground border border-border rounded-xl p-6 shadow-sm">
  ...
</div>
```

The project adds one rule on top: **never** write a raw colour like `bg-blue-600` or a hex value. Every colour is a **semantic token** — a CSS variable declared once in `index.css` (`--primary`, `--card`, `--muted`, `--color-score-strong`, ...) that Tailwind turns into classes like `bg-primary`.

**Why?**
1. **Dark mode for free** — each token has a light and a dark value; components only reference the token.
2. **Consistency** — change `--primary` in one place and the whole app updates.

The same rule covers the newer parts: chart lines use `var(--primary)` and per-type series tokens (`--color-type-hr`, `--color-type-database`, ...), sub-score lines use `--color-metric-*`, and the code editor's syntax colours are mapped onto existing tokens. Charts share one theme file (`components/dashboard/chartTheme.js`) for axes, grid and tooltips.

**shadcn/ui** provides components like `<Button>` and `<Card>` that already use these tokens. A link that should *look* like a button is written `<Button render={<NavLink to="/history" />}>`; the Button detects that it isn't rendering a real `<button>` and adjusts its accessibility behaviour automatically.

---

## 17. Full Request Lifecycle — Tracing One Login From Click to Database

```mermaid
sequenceDiagram
    participant Comp as LoginForm.jsx
    participant Api as api/auth.api.js
    participant Client as api/client.js (axios)
    participant MW as rate limit + validate
    participant Ctrl as auth.controller.js
    participant Svc as auth.service.js
    participant Model as models/User.js
    participant DB as MongoDB

    Comp->>Api: login(email, password)
    Api->>Client: api.post("/auth/login", body)
    Client->>Client: request interceptor attaches a token if one exists
    Client->>MW: HTTP POST /api/auth/login
    MW->>Ctrl: under the limit + body is valid
    Ctrl->>Svc: authService.login(email, password)
    Svc->>Model: User.findOne(email).select("+passwordHash")
    Model->>DB: query
    DB-->>Model: user document
    Model-->>Svc: user
    Svc->>Svc: bcrypt.compare, then signToken
    Svc-->>Ctrl: { user, token }
    Ctrl-->>Client: 200 { success: true, data: { user, token } }
    Client->>Client: response interceptor unwraps the envelope
    Client-->>Api: { user, token }
    Api-->>Comp: { user, token }
    Comp->>Comp: setAuth(user, token), navigate("/dashboard")
```

Why each step exists:

1. **The component never calls axios** — it calls `login()` from `api/auth.api.js`.
2. **`client.js` handles cross-cutting concerns once**: attaching the JWT, unwrapping `{ success, data }`, turning any error into a clean message, and logging the user out on a 401 (expired token).
3. **Middleware runs before the controller**: the rate limiter, then `validate(schema)` rejects a malformed body with a 400.
4. **The controller is a thin translator**: read the request, call one service function, shape the response.
5. **The service holds every real decision**: looking up the user, comparing the hash, signing the token.
6. **The model only defines shape.**
7. **Errors are just as disciplined**: the service throws `ApiError(401, "Invalid credentials")`, `asyncHandler` catches it, and `error.middleware.js` is the only place that turns it into `{ success: false, error }`.

---

## 18. Testing — How We Know It Works

| Suite | Where | What it checks | Run |
|---|---|---|---|
| Backend unit tests (32) | `interview-buddy-backend/test/*.test.js` | Pure logic: transcript segmentation, Gemini-grading validation and formulas, replay timeline builders, progress analytics | `npm run test:unit` |
| Backend API integration test (14) | `test/api.integration.test.js` | Boots the real app against a throwaway `smartprep_test` database and walks the whole journey over HTTP: register/login, profile, create → transcript → end, report generation, replay (browser timeline, estimated timeline, and a **fake VAPI server** for the recording path), progress, history filters, ownership (another user gets 404), cascade delete, rate limiting | `npm run test:integration` |
| Frontend unit tests (11) | `interview-buddy-frontend/src/lib/__tests__/` | Transcript → pairs/timeline mapping, replay sync lookup, formatting, score bands | `npm test` |
| Lint + build | frontend | Code style + React hooks rules; production build succeeds | `npm run lint`, `npm run build` |
| Model service smoke test | CI | Service starts and serves the question bank | GitHub Actions |
| Browser checks | manual / headless Chrome | Every page at desktop and phone width: no console errors, no horizontal scrolling | see `progress-tracker.md` |

`npm test` in the backend runs both unit and integration tests. The integration test **skips itself** if no MongoDB is running, and refuses to run against a database whose name doesn't contain "test".

**Continuous Integration:** `.github/workflows/ci.yml` runs all of this automatically on every push — the backend tests against a real MongoDB container, the frontend lint/tests/build, and the model-service smoke test. A red ❌ on GitHub means something broke.

**Why the external services are switched off in tests:** tests must be repeatable and free. With the model service unreachable and Gemini disabled, the tests exercise the **fallback** paths — which also proves the app keeps working when those services are down.

---

## 19. The Android App (Flutter)

SmartPrep also has an **Android app** in `smartprep-mobile/`. It is a fourth client-side application with the same features as the website — and it is important to understand what it is *not*: it has **no database of its own and no backend of its own**. It calls the exact same Express API as the website, so one account, one history and one set of report cards are shared between web and phone.

```mermaid
flowchart LR
    Web["Website
React (browser)"] -- "REST + JWT" --> API["Express API"]
    App["Android app
Flutter"] -- "REST + JWT" --> API
    API --> DB[("MongoDB")]
    Web -. "voice (public key)" .-> VAPI["VAPI"]
    App -. "voice (public key)" .-> VAPI
```

### 19.1 Flutter in one paragraph

**Flutter** is Google's toolkit for building mobile apps from one codebase in the **Dart** language. Like React, the screen is built from small reusable **widgets** that re-draw when data changes; unlike React, Flutter draws every pixel itself, so the app looks the same on every Android phone. If you know React, the translation is roughly:

| Website (React) | App (Flutter) |
|---|---|
| Component (`.jsx`) | Widget (`.dart`) |
| Zustand store | **Riverpod** provider / Notifier |
| axios + `src/api/` | **dio** + `features/*/data/*_api.dart` |
| React Router | **go_router** |
| Tailwind tokens in `index.css` | `AppColors` + `AppTheme` (same colours, converted from oklch to hex) |
| Recharts | **fl_chart** |
| `@vapi-ai/web` | `daily_flutter` (the WebRTC library VAPI calls run on) |
| `sessionStorage` token | **flutter_secure_storage** (Android Keystore, encrypted) |

### 19.2 Folder structure

```
smartprep-mobile/lib/
├── main.dart                 entry point (Riverpod + theme + router)
├── core/                     shared plumbing — used by every feature
│   ├── api/                  ApiClient: base URL, JWT header, {success,data} unwrapping, readable errors, 401 → logout
│   ├── config/               env (build-time settings), constants (mirror the website's), icons per type/persona
│   ├── router/               routes, login redirects, bottom navigation bar
│   ├── storage/              secure token storage; settings (server address, theme)
│   ├── theme/                colours + Material theme
│   └── widgets/              AppCard, ScoreBar, ScoreGauge, pills, empty/error/loading states, top bar
└── features/                 one folder per feature, same pages as the website
    ├── auth/  dashboard/  interview/  report/  history/  replay/  profile/
    └── (each one)  data/ → providers/ → screens/ + widgets/
```

The one-direction rule is the same as on the website: **screens never make HTTP calls**. A screen reads a Riverpod provider; the provider calls an `*_api.dart` class; only `ApiClient` knows about HTTP.

### 19.3 How the phone finds the backend

On a phone, `localhost` means *the phone itself*. So the app needs the PC's **Wi-Fi address** (e.g. `http://192.168.1.9:5000/api`). Three ways to set it:

1. `run-mobile.ps1` detects the PC's IP and passes it at build time (`--dart-define=API_URL=...`).
2. The **Server settings** sheet on the login screen (server icon, top right) changes it at runtime and has a **Test connection** button that calls `/api/health`.
3. After deployment it is simply the Render HTTPS URL.

The Android emulator uses the special address `10.0.2.2`, which always means "the PC running the emulator".

### 19.4 The voice interview on Android

The website uses VAPI's browser SDK. VAPI also publishes a Flutter SDK, but while building the app we found it **requires response fields that an inline ("transient") assistant does not return** — exactly the kind of assistant SmartPrep uses, since the prompt is built per session. So the app has its own small client, `features/interview/services/voice_client.dart`, that follows the same protocol:

1. Ask for **microphone permission**.
2. `POST https://api.vapi.ai/call/web` with the public key and the assistant config → receive the call `id` and a Daily **room URL**.
3. **Join** the room with `daily_flutter` (WebRTC audio) and switch to the **speakerphone**.
4. Listen to the room's **app messages**: `"listening"` (call started), `speech-update` (interviewer speaking or not), `transcript` (final speech-to-text), and leave events (call ended).

`assistant_config.dart` is a line-by-line port of the website's `assistantConfig.js` (same persona tone, difficulty, domain lock, question plan, 10-minute cap and recording), and `transcript_mapper.dart` is a port of `transcriptMapper.js`, so a phone interview is saved and scored exactly like a web one — including the replay timeline and the VAPI call id that lets the backend copy the recording.

`LiveInterviewController` (a Riverpod Notifier) owns one call: it saves the transcript and ends the session **exactly once** — when you press End, when the 10-minute cap is reached, when the connection drops (`interrupted`) or when you leave the screen mid-call (the screen also asks "End the interview?" first).

### 19.5 Google / GitHub login on the phone

The app opens the backend's `/api/auth/google?client=mobile` in a browser tab. The backend remembers `client=mobile` in a short-lived cookie and, after Google/GitHub, redirects to the app's own link `smartprep://oauth?token=...` instead of the website. Android hands that link back to the app (`flutter_web_auth_2`), which stores the token. The return address is fixed in the backend config — never taken from the request — so it can't be abused as an open redirect.

Because Google only accepts `localhost` for non-HTTPS callbacks, phone OAuth works with the **deployed** backend; with the local backend use email + password.

### 19.6 Running and testing

```bash
# from the project folder, with the backend running (start-dev.bat):
.\run-mobile.ps1            # your phone (USB debugging on, same Wi-Fi)
.\run-mobile.ps1 -Emulator  # Android emulator
.\run-mobile.ps1 -Release   # build an installable APK

# in smartprep-mobile/
flutter analyze             # static checks
flutter test                # unit tests + full-app widget tests against a fake backend
```

The widget tests start the **real app** — router, screens, providers — but replace the HTTP layer with a fake that returns canned API responses, then tap through login, dashboard, history (including delete), interview setup, report card and replay.

---

## 20. Running It Locally and Deploying It

### 19.1 Locally (three terminals)

```bash
# 1. Model service (Python)                      → http://localhost:8000
cd smartprep-model-service && python -m uvicorn app.main:app --port 8000
# 2. Backend (needs MongoDB running)             → http://localhost:5000/api/health
cd interview-buddy-backend && npm run dev
# 3. Frontend                                    → http://localhost:5173
cd interview-buddy-frontend && npm run dev
```

Settings live in each app's `.env` (copy `.env.example`). `HOW_TO_RUN.txt` has the full checklist; `docker compose up --build` from the project root starts all four pieces (MongoDB, model, API, web on http://localhost:8080) if you have Docker.

### 19.2 Production

```mermaid
flowchart LR
    U(("Users")) --> V["Vercel
web app (static)"]
    V -- "HTTPS /api" --> R["Render
Express API"]
    R --> A[("MongoDB Atlas")]
    R -- "X-API-Key" --> H["Hugging Face Space
model service (Docker)"]
    H -. "downloads weights" .-> HUB[("Hugging Face Hub
fine-tuned FLAN-T5")]
    R --> GM["Gemini"]
    R --> VP["VAPI API"]
    V -. "voice (browser)" .-> VP
```

- **Frontend → Vercel**: builds with `VITE_API_URL` pointing at the API; `vercel.json` adds the SPA rewrite and security headers.
- **Backend → Render**: `render.yaml` (a "Blueprint") describes the service; secrets are typed into the Render dashboard, never committed. `CLIENT_ORIGIN` must be the Vercel URL (CORS), and OAuth callback URLs must use the Render URL.
- **Database → MongoDB Atlas** (free tier is enough).
- **Model service → Hugging Face Docker Space**: the fine-tuned model needs ~2 GB of RAM, more than free Node hosts give; Spaces provide 16 GB on CPU for free. The weights are uploaded to a Hub model repo and loaded via `MODEL_REPO`.

Step-by-step instructions, including every environment variable, are in **`DEPLOYMENT.md`** at the project root.

### 19.3 Security checklist that's already in place

- Secrets only on the server; `.env` files are git-ignored.
- Passwords hashed with bcrypt; JWT-protected routes; every query scoped to the user (404 for anything not yours).
- Request validation with zod; JSON body size capped at 1 MB.
- Login/register rate-limited; `helmet` security headers (HSTS, nosniff, ...); CORS restricted to the web app's origin(s).
- Model service protected by a shared API key; VAPI private key never leaves the backend.

---

## 21. Where the Project Stands

| Phase | Delivered |
|---|---|
| **30%** | SRS/SDD and diagrams · React + Express foundations · MongoDB schemas · email/password + Google/GitHub login · Profile · Interview setup · basic VAPI voice call with transcript saving |
| **60%** | Persona + difficulty-tuned interviewer with follow-ups and interruption handling · **fine-tuned DBMS model** + FastAPI service + question bank · coding workspace with AI review · NLP scoring engine · transcript segmentation · Gemini grading for open types · Report Card · Dashboard v1 |
| **100%** | **Progress tracking** (score trend, per-subject trends, weekly activity, streak, improvement, recurring weak areas) · **History** (filters, pagination, delete) · **Replay** (recording + synced transcript, three timeline sources) · syntax-highlighted editor + spoken code feedback · error boundary, 404 page, lazy-loaded pages · rate limiting and production hardening · **57 automated tests** + CI · Docker, Vercel, Render and Hugging Face deployment setup · final report chapters |
| **100% (mobile)** | **Android app** (Flutter): every website feature on the phone — login (incl. Google/GitHub via deep link), dashboard charts, interview setup, **live voice interview**, coding workspace, report card, history, replay, profile — against the same API; unit + full-app widget tests |

For the exact, feature-by-feature record of what was built and how each part was verified, read `context/progress-tracker.md` — it's the most current source of truth.

---

## 22. Glossary

| Term | Plain-English meaning |
|---|---|
| **SPA (Single Page Application)** | A website that loads once, then updates itself in place instead of reloading pages |
| **REST API** | A convention for HTTP endpoints (`GET /api/interviews/:id`) that clients call to read/write data |
| **Envelope** | The `{ success, data, error }` wrapper every API response uses |
| **ODM** | A library (Mongoose) that maps JS objects to database documents — like an ORM for SQL |
| **Collection / Document** | MongoDB's version of a table / row |
| **Embedding vs referencing** | Storing related data inside a document vs in a separate collection linked by `_id` |
| **Aggregation pipeline** | MongoDB's way of grouping and summing data (like `GROUP BY` / `SUM`) |
| **Schema** | The defined shape of a document — enforced by Mongoose |
| **Enum** | A field restricted to a fixed list of allowed values |
| **JWT** | A signed string proving a request comes from an authenticated user |
| **bcrypt hash** | A one-way scrambled password, safe to store, impossible to reverse |
| **OAuth 2.0** | Logging in with an existing Google/GitHub account |
| **Middleware** | A function that runs before/around a request handler (auth, validation, rate limiting) |
| **Rate limiting** | Refusing requests from one client after too many in a short time |
| **CORS** | The browser rule that decides which websites may call our API |
| **Controller / Service** | The request-shaping layer / the business-logic layer |
| **STT / TTS** | Speech-to-Text / Text-to-Speech |
| **Full-duplex** | Both sides can talk at once — the candidate can interrupt the AI |
| **LLM** | Large Language Model (GPT-4o, Gemini) |
| **Fine-tuning** | Further training an existing model on your own dataset to specialise it |
| **FLAN-T5** | Google's open text-to-text transformer model; our DBMS grader is a fine-tuned version |
| **FastAPI** | A Python web framework, used for the model service |
| **TF-IDF / cosine similarity** | A way to turn text into numbers and measure how similar two texts are |
| **Stemming** | Reducing words to their root ("normalising" → "normal") so variants match |
| **Segmentation** | Splitting a raw transcript into clean question/answer pairs |
| **Replay timeline** | The list of spoken turns with start/end seconds the Replay page plays |
| **Binary search** | Finding an item in a sorted list by repeatedly halving it — how replay finds the current line quickly |
| **Lazy loading / code splitting** | Downloading a page's code only when it's first opened |
| **Error boundary** | A React component that catches a crash in part of the page and shows a fallback |
| **Zustand store** | A small global state container components can read/write |
| **Design token** | A named CSS variable (`--primary`) used instead of a hardcoded colour |
| **Interceptor (axios)** | Code that runs on every request/response through an axios instance |
| **Env var** | A configuration value (URL, API key) kept outside the code in `.env` |
| **Unit / integration test** | A test of one function in isolation / of several parts working together |
| **CI (Continuous Integration)** | Running all tests automatically on every push (GitHub Actions) |
| **Flutter / Dart** | Google's toolkit for mobile apps / the language it uses |
| **Widget (Flutter)** | A piece of UI in Flutter — the equivalent of a React component |
| **Riverpod** | The state-management library of the Android app (the equivalent of Zustand) |
| **Deep link** | A URL like `smartprep://oauth` that opens an app instead of a web page |
| **Emulator** | A virtual Android phone running on the PC |
| **Docker / container** | Packaging an app with everything it needs so it runs the same anywhere |

---

**How to use this guide going forward:** before reading or writing code in an area, jump back to the matching section (Sections 5/6 for "where does this file go", 7 for "how is this data shaped", 8 for auth, 10 for voice, 11–12 for the model and scoring, 14 for dashboard/replay, 18 for tests, 19 for running and deploying). Once these concepts feel obvious, read `architecture.md` and `code-standards.md` directly — this guide was the ramp, those are the full reference.
