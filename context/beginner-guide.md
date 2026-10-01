# SmartPrep — The Complete Beginner's Guide

> **Who this is for:** you know a little bit of Node.js (you can start a server), you've heard of REST APIs, and you've studied SQL in a course. You have **not** built a real full-stack app before. This guide starts from that point and walks you, piece by piece, through the entire SmartPrep project — what it is, how the pieces talk to each other, why each technology was chosen, and how data flows from a user's click all the way to the database and back.
>
> Read it top to bottom once. Then keep it open as a map while you read the actual code.

---

## Table of Contents

1. [The Big Picture — What Is SmartPrep?](#1-the-big-picture--what-is-smartprep)
2. [Foundations You Need Before Anything Else](#2-foundations-you-need-before-anything-else)
3. [The Tech Stack — What Each Piece Is and Why It's Here](#3-the-tech-stack--what-each-piece-is-and-why-its-here)
4. [The Two-App Architecture](#4-the-two-app-architecture)
5. [Frontend Folder Structure, Explained](#5-frontend-folder-structure-explained)
6. [Backend Folder Structure, Explained](#6-backend-folder-structure-explained)
7. [The Database — MongoDB Explained for a SQL Student](#7-the-database--mongodb-explained-for-a-sql-student)
8. [Authentication — How Login Actually Works](#8-authentication--how-login-actually-works)
9. [The Complete User Journey](#9-the-complete-user-journey)
10. [Voice AI — What VAPI Is and How It Works](#10-voice-ai--what-vapi-is-and-how-it-works)
11. [State Management — Zustand, Explained](#11-state-management--zustand-explained)
12. [Styling System — Tailwind + Design Tokens](#12-styling-system--tailwind--design-tokens)
13. [Full Request Lifecycle — Tracing One Login From Click to Database](#13-full-request-lifecycle--tracing-one-login-from-click-to-database)
14. [Where the Project Stands Right Now](#14-where-the-project-stands-right-now)
15. [Glossary](#15-glossary)

---

## 1. The Big Picture — What Is SmartPrep?

SmartPrep is a website that helps a student **practice job interviews out loud, by voice, with an AI**, instead of just reading questions on a screen.

Here's the real-world flow a student experiences:

1. They sign up and fill in a short profile (background, target roles).
2. They pick an **interview type** (HR/Behavioral, Python, System Design, or Web Development) and an **AI interviewer persona** (Strict, Friendly, Technical).
3. They click **Start**, and a real spoken conversation begins — the AI asks a question **out loud**, the student **speaks their answer**, and the AI asks a follow-up question based on what was actually said (not a fixed script).
4. When the interview ends, everything that was said gets turned into a **Report Card** — scores for relevance, keyword coverage, and fluency.
5. Over time, a dashboard shows whether the student is improving.

Why does this matter? Existing tools are either:
- **Text-only practice** (LeetCode-style) — no speaking practice at all, and
- **One-way recording tools** — you record yourself, but there's no live back-and-forth, and feedback comes late.

SmartPrep tries to close that gap: a live, two-way, spoken conversation with instant, data-driven feedback — available any time, for free, without needing to book a human coach.

This is a **Final Year Project (FYP)** for a BS Computer Science degree, being built in phases. You are looking at it after **Phase 1 (the "30% milestone")** — the foundational 30% of the whole project — is complete: accounts, profiles, the database, and a basic version of the voice call. The "smart" parts (adaptive AI questioning, code evaluation, real scoring) come in later phases.

---

## 2. Foundations You Need Before Anything Else

Before touching SmartPrep's code, make sure these ideas are solid. If you already know some of this, skim it — but read the MongoDB-vs-SQL section carefully since your SQL background will actually work *against* you slightly if you assume MongoDB is "just SQL with different syntax."

### 2.1 Client–Server, still

You already know the basic shape: a **client** (the browser) sends a request to a **server**, the server does some work (maybe touching a database), and sends a **response** back. SmartPrep does exactly this, but with two clear halves:

- The **frontend** (what runs in the browser) is a website built with React.
- The **backend** (what runs on a server somewhere) is a Node.js program that only ever answers HTTP requests — it renders no HTML pages itself.

These two halves are **two entirely separate applications**, in two separate folders, that only ever talk over HTTP using a REST API. Neither one can "see inside" the other. This separation is one of the most important rules of this project (more on this in Section 4).

### 2.2 What "REST API" really means here

You've touched REST APIs already, so here's the SmartPrep-specific shape of it:

- The frontend never touches the database. It only ever sends HTTP requests like `POST /api/auth/login` or `GET /api/interviews/123` to the backend.
- Every single response from the backend, success or failure, is wrapped the same way:
  ```json
  { "success": true, "data": { "...": "..." } }
  { "success": false, "error": "Invalid credentials" }
  ```
  This wrapper is called an **envelope**. Every endpoint in this project uses it, without exception. That consistency means the frontend can write **one piece of code** that unwraps every response, instead of guessing the shape each time (see Section 13).

### 2.3 SQL vs. MongoDB — the important mental shift

You've studied SQL, where data lives in **tables** with a fixed set of **columns**, and tables reference each other with **foreign keys**, and you query with `SELECT ... JOIN ...`.

SmartPrep uses **MongoDB** instead, which is a **NoSQL / document database**. Here's the translation table:

| SQL concept | MongoDB equivalent | Notes |
|---|---|---|
| Database | Database | Same idea |
| Table | **Collection** | e.g. the `users` collection |
| Row | **Document** | A single JSON-like object |
| Column | **Field** | Fields inside a document |
| Primary key (`id`) | `_id` (an `ObjectId`) | Auto-generated unique id |
| Foreign key | A field storing another document's `_id` | e.g. `InterviewSession.user` stores a `User._id` |
| `JOIN` | **`.populate()`** (via Mongoose) or just storing embedded data | MongoDB doesn't do real joins; it either follows a reference manually or embeds data directly inside the document |
| Schema enforced by the DB engine | Schema enforced by **Mongoose** (in application code) | MongoDB itself doesn't force a shape on documents — Mongoose (see below) is what gives us that safety net |

A concrete example — a `User` document looks like this (notice it's just a JSON object, not a row):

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

Notice `profile` is a **nested object right inside the document** — in SQL you'd need a separate `profiles` table with a foreign key; here it's just embedded because it always belongs to exactly one user and is always fetched together with it.

**Mongoose** is the library that sits between our Node.js code and raw MongoDB. It lets us define a `Schema` (what fields a document should have, their types, which are required) and turns that into a `Model` we can query with JS methods like `.find()`, `.findById()`, `.create()` — similar in *purpose* to an ORM you may have heard of for SQL, but for a document database. Full schema details are in [Section 7](#7-the-database--mongodb-explained-for-a-sql-student).

### 2.4 What "SPA" means

SmartPrep's frontend is a **Single Page Application (SPA)**. In practice: the browser loads **one** HTML page, and after that, React swaps out content in place as the user clicks around — it never reloads the whole page or asks the server to render new HTML. All page-to-page navigation (`/dashboard` → `/profile`) is handled entirely inside the browser by a library called **React Router**. The backend never renders any HTML — it only ever returns JSON.

---

## 3. The Tech Stack — What Each Piece Is and Why It's Here

| Layer | Technology | What it is (plain terms) | Why it's used here |
|---|---|---|---|
| Frontend framework | **React 19** | A JS library for building UI out of reusable "components" (buttons, forms, pages) that re-render automatically when data changes | Industry-standard, component model fits a multi-page interview app well |
| Build tool | **Vite** | A fast dev server + bundler that turns your source files into what the browser actually loads | Much faster local development than older tools |
| Language | **JavaScript (JSX)**, not TypeScript | Plain JS, with `.jsx` files letting you write HTML-like syntax inside JS | Project explicitly avoids TypeScript to keep things simpler for now |
| Styling | **Tailwind CSS v4** | Instead of writing custom CSS files, you apply small utility classes directly in JSX (`className="bg-card p-6 rounded-xl"`) | Fast, consistent styling without hand-writing CSS; see Section 12 |
| UI components | **shadcn/ui** | Pre-built, accessible components (buttons, dialogs, dropdowns) that you own the source code of (they live in your own `components/ui/` folder, not a black-box package) | Professional-looking UI without building every button from scratch |
| Client-side state | **Zustand** | A small library for storing data that many components need to share (e.g. "is the user logged in?") without passing it through every component by hand | Simpler than alternatives like Redux; see Section 11 |
| HTTP client | **axios** | A library for making HTTP requests (like `fetch`, but with nicer syntax and interceptors) | Used **only** inside `src/api/` — see Section 5 |
| Routing | **React Router** | Client-side navigation between pages (`/login`, `/dashboard`, ...) without full page reloads | Standard SPA navigation |
| Backend runtime | **Node.js** | Lets JavaScript run outside the browser, as a server | You already know the basics of this |
| Backend framework | **Express** | A minimal framework for defining HTTP routes (`app.get("/api/health", ...)`) and middleware | Lightweight, the most common Node API framework |
| ODM (Object-Document Mapper) | **Mongoose** | Defines schemas/models for MongoDB and gives you `.find()`/`.create()`-style methods instead of raw driver calls | Adds structure/validation on top of a schema-less database |
| Database | **MongoDB** (Atlas in production, local for dev) | The actual database that stores everything — see Section 2.3 and Section 7 | Chosen for flexible, nested documents (a great fit for things like a `profile` object or a growing `transcript` array) |
| Auth | **JWT** (JSON Web Token) + **OAuth 2.0** (Google/GitHub) | A signed token proving "this request really is from user X" + the ability to log in via an existing Google/GitHub account | See Section 8 |
| Voice AI | **VAPI** | A third-party service that handles real-time voice conversations (listens to the mic, generates a spoken reply) | See Section 10 — this is the core innovation of the project |
| LLM | **OpenAI GPT-4o** | The large language model that VAPI uses "under the hood" to understand answers and generate the next question | Powers the "AI brain" of the interview |
| Analytics (later phase) | **Python + NLTK**, embeddings | A separate Python pipeline that will score transcripts (relevance/keyword/fluency) | Not built yet — 60% milestone |
| Web Dev subject model (later phase) | A **fine-tuned model** served by a separate **FastAPI** (Python) service | A custom AI model specifically trained for Web Development interview questions, instead of generic GPT-4o | Not built yet — 60% milestone; this is the project's research contribution |

---

## 4. The Two-App Architecture

The single most important structural fact about this project: **it is two independent applications**, and the boundary between them is a hard rule, not a suggestion.

```mermaid
flowchart LR
    subgraph Browser["User's Browser"]
        FE["interview-buddy-frontend
React + Vite SPA"]
    end

    subgraph Cloud["Third-Party Services"]
        VAPI["VAPI
Voice: STT to LLM to TTS"]
        OAI["OpenAI GPT-4o"]
    end

    subgraph Server["Backend Server"]
        BE["interview-buddy-backend
Node + Express + Mongoose API"]
    end

    DB[("MongoDB
Atlas")]

    FE -- "REST API calls
JSON, JWT in header" --> BE
    FE -- "real-time voice
mic audio" --> VAPI
    BE -- "reads/writes" --> DB
    BE -. "server-side transcript /
session config, later" .-> VAPI
    BE -. "adaptive questions,
scoring, later phases" .-> OAI
```

**Why split it this way?**
- The frontend can be deployed as a simple static site (Vercel/Netlify) — it has no server-side secrets.
- The backend can be deployed anywhere that runs Node, and is the **only** place that holds real secrets (database password, OpenAI key, VAPI private key). If a secret is ever visible in frontend code, it is visible to *every visitor of the website* — so this separation is a security requirement, not just a style choice.
- VAPI's voice streaming runs **directly in the browser** (it needs microphone access, which only a browser can grant) using a **public** key, while the backend, if it needs to touch VAPI at all, uses a separate **private** key that never reaches the browser.

---

## 5. Frontend Folder Structure, Explained

```
interview-buddy-frontend/
├── index.html                 → the single HTML page the whole SPA boots from
├── vite.config.js             → Vite build config + the "@/" import shortcut
├── package.json                → lists installed npm packages + run scripts
└── src/
    ├── main.jsx                → the true entry point: mounts <App /> into index.html, wraps it in the Router
    ├── App.jsx                 → defines every route ("/login" → <Login/>, "/dashboard" → <Dashboard/>, ...)
    ├── index.css                → Tailwind setup + all design tokens (colors, fonts, radius) — see Section 12
    │
    ├── pages/                  → one file per URL/route. Thin — they mostly just arrange components.
    │   ├── Landing.jsx           (marketing homepage, "/")
    │   ├── Login.jsx / Register.jsx
    │   ├── Dashboard.jsx          (logged-in home)
    │   ├── InterviewSetup.jsx     (pick interview type + persona)
    │   ├── Interview.jsx          (the live voice call screen)
    │   ├── Report.jsx             (score breakdown after a session)
    │   └── Profile.jsx
    │
    ├── components/             → reusable pieces of UI, grouped by what they belong to
    │   ├── ui/                    shadcn primitives ONLY: <Button>, <Card>, <Input>, <Badge>...
    │   ├── layout/                <Navbar>, <AppShell>, <ProtectedRoute> — the page "frame"
    │   ├── auth/                  <LoginForm>, <RegisterForm>, <OAuthButtons>
    │   ├── interview/              (future) type/persona pickers, voice orb, live transcript
    │   ├── dashboard/               (future) stat tiles, session list
    │   └── profile/               <ProfileForm>
    │
    ├── api/                    → THE ONLY PLACE ALLOWED TO CALL axios/HTTP. One file per backend resource.
    │   ├── client.js              the shared axios instance + interceptors (see Section 13)
    │   ├── auth.api.js            register(), login(), me(), oauthStartUrl()
    │   ├── profile.api.js         getProfile(), updateProfile()
    │   ├── interview.api.js       createSession(), getSession(), saveTranscript(), endSession()
    │   └── report.api.js          (future) getReport(), listReports()
    │
    ├── store/                  → Zustand global state — see Section 11
    │   ├── useAuthStore.js        current user + JWT token
    │   ├── useInterviewStore.js   the active interview session + live transcript
    │   └── useUIStore.js          UI-only state (toasts, theme)
    │
    ├── hooks/                  → reusable pieces of *logic* (not UI), e.g. useVapiSession.js
    ├── lib/
    │   ├── utils.js               cn() — merges Tailwind classes safely
    │   └── vapi.js                creates the VAPI browser client
    ├── config/
    │   └── constants.js           INTERVIEW_TYPES, PERSONAS, route paths — defined ONCE, used everywhere
    └── assets/                 → images/icons
```

**The golden rule of this folder structure** — data only flows in one direction:

```mermaid
flowchart LR
    pages["pages/"] --> components["components/"]
    components --> hooks["hooks/"]
    hooks --> api["api/"]
    api -->|"HTTP"| backend[("Backend")]
    components -. "read/write state" .-> store["store/ Zustand"]
```

A React **component** never imports `axios` directly and never hardcodes a URL. It calls a function from `api/`, usually through a `hook`, and reads/writes shared data through a Zustand `store`. This is why, if the backend URL changes, you only ever touch `client.js` — nothing else.

---

## 6. Backend Folder Structure, Explained

```
interview-buddy-backend/
├── package.json                → "type": "module" means this project uses import/export, not require()
├── .env                        → real secrets (never committed to git)
├── .env.example                → documents which env vars are needed, with placeholder values
└── src/
    ├── server.js                → the actual boot sequence: connect to DB, THEN start listening for requests
    ├── app.js                   → builds the Express app: security middleware, JSON parsing, mounts routes, error handler
    │
    ├── config/
    │   ├── db.js                  connectDB() — opens the Mongoose/MongoDB connection
    │   └── env.js                 reads process.env once, fails fast if something required is missing
    │
    ├── models/                 → Mongoose SCHEMAS ONLY. Just "what does this data look like." No logic.
    │   ├── User.js
    │   ├── InterviewSession.js
    │   ├── Transcript.js
    │   ├── ReportCard.js
    │   └── CodeSubmission.js
    │
    ├── routes/                 → maps a URL + HTTP verb to a controller function. NO logic lives here.
    │   ├── index.js               mounts every router under /api
    │   ├── auth.routes.js         e.g. router.post("/register", ctrl.register)
    │   ├── profile.routes.js
    │   └── interview.routes.js
    │
    ├── controllers/            → reads the incoming request, calls a service, sends the response back
    │   ├── auth.controller.js
    │   ├── profile.controller.js
    │   └── interview.controller.js
    │
    ├── services/                → ALL the real business logic lives here: talking to models, to VAPI, to OpenAI
    │   ├── auth.service.js         hashing passwords, signing JWTs, handling OAuth
    │   ├── profile.service.js
    │   ├── interview.service.js    creating/reading sessions, saving transcripts
    │   └── vapi.service.js         (later) server-side VAPI calls
    │
    ├── middleware/              → code that runs BEFORE/AROUND a request
    │   ├── auth.middleware.js      checks the JWT is valid, attaches req.user
    │   ├── error.middleware.js     the ONE place that turns any thrown error into a JSON response
    │   ├── notFound.middleware.js  handles unknown routes (404)
    │   └── validate.middleware.js  rejects a bad request body before it reaches a controller
    │
    ├── validators/               per-route "what should this request body look like" rules (using zod)
    ├── utils/
    │   ├── asyncHandler.js         wraps a controller so a thrown error can't crash the server
    │   ├── ApiError.js             a custom Error that also carries an HTTP status code
    │   └── token.js                sign/verify JWT helpers
    └── constants/
        └── index.js                 INTERVIEW_TYPES, PERSONAS, SESSION_STATUS, ROLES — the single source of truth for these values
```

**The golden rule of the backend** — a strict, one-directional chain of responsibility:

```mermaid
flowchart LR
    Client(("Frontend / Postman")) -->|"HTTP request"| routes["routes/
URL to controller mapping"]
    routes --> controllers["controllers/
read req, call service, send res"]
    controllers --> services["services/
ALL business logic + 3rd-party calls"]
    services --> models["models/
Mongoose schemas"]
    models --> db[("MongoDB")]
```

**Why layer it like this instead of putting everything in one file?**
- A **controller** never touches the database directly — if you decide to change *how* a session is created (e.g. add a new validation rule), you only ever touch `interview.service.js`, and every route that creates a session automatically benefits.
- If something throws an error anywhere in this chain, it's caught by `asyncHandler` and funneled to the single `error.middleware.js`, which is the **only place** in the whole backend that decides what error message/status code goes back to the client. This guarantees no internal detail (like a raw MongoDB error or a stack trace) ever leaks to a user by accident.

---

## 7. The Database — MongoDB Explained for a SQL Student

There are five **collections** (remember: collection = table). Here they all are, with plain-English purpose, followed by the official ER diagram.

| Collection | Purpose in plain English |
|---|---|
| **users** | One document per registered person: their login credentials (or OAuth identity), and their profile info. |
| **interviewsessions** | One document per interview attempt: which type, which persona, current status, when it started/ended. |
| **transcripts** | One document *per question-answer pair* inside a session — many of these belong to one session. |
| **reportcards** | One document per *finished* session: the computed scores. *(Not built yet — later phase.)* |
| **codesubmissions** | Zero or more documents per session, for coding-question answers. *(Not built yet — later phase.)* |

### 7.1 Relationships (translated from SQL foreign keys)

- **User → InterviewSession**: one-to-many. `InterviewSession.user` stores the `_id` of the `User` who owns it (like a foreign key column).
- **InterviewSession → Transcript**: one-to-many. `Transcript.session` stores the owning session's `_id`.
- **InterviewSession → ReportCard**: one-to-one, and `ReportCard.session` is marked `unique` so a session can never accidentally get two report cards.
- **InterviewSession → CodeSubmission**: one-to-many, optional.

### 7.2 ER Diagram

```mermaid
erDiagram
    USER ||--o{ INTERVIEW_SESSION : initiates
    INTERVIEW_SESSION ||--o{ TRANSCRIPT : contains
    INTERVIEW_SESSION ||--|| REPORT_CARD : produces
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
        string status
        string vapiCallId
        date startTime
        date endTime
    }

    TRANSCRIPT {
        ObjectId _id PK
        ObjectId session FK
        number order
        string question
        string answerText
    }

    REPORT_CARD {
        ObjectId _id PK
        ObjectId session FK
        number relevanceScore
        number keywordScore
        number fluencyScore
        number overallScore
    }

    CODE_SUBMISSION {
        ObjectId _id PK
        ObjectId session FK
        string code
        string language
        string feedback
    }
```

### 7.3 A note on **enums**

Fields like `type` (`hr | python | system_design | web_development`), `persona` (`strict | friendly | technical`), and `status` (`created | in_progress | completed | interrupted`) are all **enums** — a fixed list of allowed string values. In SQL you might have used a `CHECK` constraint or a lookup table for this. Here, Mongoose enforces it at the schema level, and the actual list of allowed values is defined **exactly once**, in `constants/index.js` on the backend and mirrored in `config/constants.js` on the frontend — never typed out as a raw string anywhere else in the codebase. This matters: if you ever typo `"webdevelopment"` instead of `"web_development"` inline somewhere, Mongoose will reject the document — but only if you're referencing the shared constant will you get an editor autocomplete telling you the correct spelling in the first place.

### 7.4 Why `passwordHash` has `select: false`

This tells Mongoose: "never include this field in a query result unless I explicitly ask for it." That way, a normal `User.findById(id)` — used constantly throughout the app — simply **cannot** leak the password hash by accident. You have to deliberately opt in with `.select("+passwordHash")`, which only happens in one place: the login logic.

---

## 8. Authentication — How Login Actually Works

### 8.1 What is a JWT, in plain terms?

A **JWT (JSON Web Token)** is a string the backend hands to the browser after a successful login. It's like a wristband at a concert: it proves "this person already checked in" without the venue needing to re-check your ID at every single door. Technically, it's a signed piece of data containing the user's id and role — signed with a secret key (`JWT_SECRET`) that only the backend knows. Anyone can *read* a JWT's contents, but nobody can *forge* one without the secret, because the signature would fail verification.

After login, the frontend attaches this token to every future request in the `Authorization` header:
```
Authorization: Bearer <the-long-token-string>
```
The backend's `auth.middleware.js` checks that signature on every protected route. If it's valid, it decodes the user id from the token and attaches it as `req.user` — that's how every controller downstream knows "who is making this request" without querying the database again just to check identity.

### 8.2 Local login (email + password) sequence

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant BE as Backend
    participant DB as MongoDB

    U->>FE: Types email + password, clicks Login
    FE->>BE: POST /api/auth/login email, password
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

Notice the password is never sent back, never logged, and never stored in plain text — only its **bcrypt hash** (a one-way scrambled version) lives in the database, and login only ever *compares* the entered password against that hash.

### 8.3 OAuth login (Google/GitHub)

Instead of typing a password, the user can click "Continue with Google." The backend handles a token exchange with Google directly, finds-or-creates a matching `User` document (linked by email, marked `authProvider: "google"`), and then — importantly — **issues the exact same kind of app JWT** as local login does. This means every other part of the backend (every protected route, `req.user`, etc.) never has to know or care *how* someone logged in — OAuth and local login converge into the same token system immediately after authentication succeeds.

### 8.4 Protected routes, both sides

- **Backend:** any router that needs a logged-in user calls `router.use(auth)` before its controllers — this is `auth.middleware.js` from Section 6.
- **Frontend:** any page that needs a logged-in user is nested under `<ProtectedRoute>`, which checks whether `useAuthStore` currently has a token; if not, it redirects to `/login`.

---

## 9. The Complete User Journey

This is the whole app, start to finish, from a brand-new visitor's point of view.

```mermaid
flowchart TD
    Start(["Visitor lands on Landing page"]) --> Choice{"Has an account?"}
    Choice -- "No" --> Register["Register
email/password or Google/GitHub"]
    Choice -- "Yes" --> Login["Login"]
    Register --> Dashboard
    Login --> Dashboard["Dashboard
shows complete your profile if needed"]

    Dashboard --> ProfileCheck{"Profile complete?"}
    ProfileCheck -- "No" --> Profile["Fill Profile
background, target roles, domains"]
    Profile --> Dashboard
    ProfileCheck -- "Yes" --> NewInterview["Click New Interview"]

    NewInterview --> Setup["Interview Setup page:
pick Type + Persona"]
    Setup --> CreateSession["Backend creates an
InterviewSession status created"]
    CreateSession --> LiveInterview["Live Interview page
voice call via VAPI"]

    LiveInterview --> Talk["AI asks a question aloud then
Candidate answers by voice then
AI asks a follow-up"]
    Talk -- "loop until done" --> Talk
    Talk --> End["Candidate clicks End Interview"]
    End --> Persist["Frontend saves the full transcript
plus marks session completed"]

    Persist --> Score["Later phase: Transcript is scored
then Report Card generated"]
    Score --> ReportPage["Report Card page:
scores + weak areas"]
    ReportPage --> DashboardAgain["Back to Dashboard:
progress trend updated"]
    DashboardAgain --> NewInterview
```

**Currently built (30% milestone):** Register/Login, Profile, Interview Setup, and a **basic** version of the live interview (voice round-trip + transcript saved as `completed`/`interrupted`). The dotted/later parts — adaptive follow-up questioning tuned live off previous answers, scoring, and the Report Card — are **planned for the next phase (60%)**, not built yet.

---

## 10. Voice AI — What VAPI Is and How It Works

### 10.1 The problem VAPI solves

To have a real spoken conversation with an AI, you need three things chained together, extremely fast (sub-second), every single time someone talks:

1. **Speech-to-Text (STT)** — turn the candidate's spoken audio into text.
2. **LLM** — feed that text to a language model (GPT-4o) and get back a text reply (the next question/follow-up).
3. **Text-to-Speech (TTS)** — turn that text reply back into spoken audio the candidate hears.

Building and hosting all three of these yourself, keeping the round-trip fast enough to feel like a real conversation, and handling microphone streaming in the browser, is a huge amount of infrastructure. **VAPI** is a third-party service that provides all of this as one product — it internally chains STT → LLM (GPT-4o) → TTS into a single pipeline and exposes it to us as a simple SDK.

```mermaid
flowchart LR
    Mic(["Candidate speaks"]) --> STT["Speech-to-Text
Deepgram, inside VAPI"]
    STT --> LLM["LLM: GPT-4o
understands answer,
generates next question"]
    LLM --> TTS["Text-to-Speech
ElevenLabs, inside VAPI"]
    TTS --> Speaker(["Candidate hears the AI's reply"])
```

All of this happens inside VAPI's cloud — our app never has to run any speech models itself. Our job is only to: (1) tell VAPI *what kind of interviewer to be* (the "system prompt", built from the chosen type + persona), and (2) capture the resulting conversation as a transcript.

### 10.2 Where VAPI runs: two keys, two places

This is important and easy to get backwards:

| | Runs in | Uses key | Why |
|---|---|---|---|
| **Browser client** (`@vapi-ai/web`) | The user's browser | **Public** key (`VITE_VAPI_PUBLIC_KEY`) | It needs microphone access, which is only possible client-side; a public key is safe to expose because it can't be used to do anything sensitive on its own |
| **Server client** (later phase) | The backend | **Private** key (`VAPI_PRIVATE_KEY`) | Used to build session config server-side or re-fetch a transcript after the fact — this key must **never** reach the browser, because it can do much more (e.g. access billing/account-level actions) |

### 10.3 The basic (30%-milestone) sequence

```mermaid
sequenceDiagram
    actor C as Candidate
    participant FE as Frontend React
    participant BE as Backend
    participant DB as MongoDB
    participant V as VAPI browser SDK

    C->>FE: Selects type + persona, clicks Start
    FE->>BE: POST /api/interviews
    BE->>DB: create InterviewSession status created
    DB-->>BE: session id
    BE-->>FE: session

    FE->>V: vapi.start assistantConfig
    Note over FE,V: system prompt built from type+persona
    V-->>C: Asks the first question aloud
    C-->>V: Speaks an answer
    V-->>FE: message event type transcript, final
    FE->>FE: pushTranscriptEntry into useInterviewStore
    Note over C,V: repeats: question, answer, transcript event

    C->>FE: Clicks End Interview
    FE->>V: vapi.stop
    FE->>BE: POST /interviews/:id/transcript entries
    FE->>BE: POST /interviews/:id/end
    BE->>DB: save Transcript docs, status = completed
    BE-->>FE: success true
```

### 10.4 Key event names used in code (`useVapiSession.js`)

| VAPI event | What it means | What we do with it |
|---|---|---|
| `call-start` | The voice call has actually connected | Set session status to `in_progress` |
| `speech-start` / `speech-end` | The AI has started/stopped talking | Drives the "voice orb" animation (visual only) |
| `message` (`type: "transcript"`, `transcriptType: "final"`) | A finished chunk of speech-to-text | Appended to the live transcript in `useInterviewStore` |
| `call-end` | The call ended (candidate hung up, or connection dropped) | Marks session as ended; triggers saving the transcript |
| `error` | Something went wrong in the call | Logged; session doesn't get stuck "in_progress" forever |

### 10.5 What happens if the connection drops mid-interview?

The project deliberately treats this as an expected case, not a crash: if the call ends unexpectedly, the session is marked `status: "interrupted"` (instead of `"completed"`) and whatever transcript entries exist so far are still saved — nothing is lost, and the candidate isn't left staring at a broken screen.

### 10.6 What's *not* built yet (Phase 2 / 60%)

- **Adaptive follow-ups** that are deeply tuned by persona/question banks (today it's the basic single-round-trip proof of concept).
- **Web Development track routing**: later, `interview.service.js` will decide *"if domain is Web Development, ask a separate fine-tuned model instead of GPT-4o"* — this branching logic will live in exactly one place, never scattered around the codebase.
- **Live coding workspace** and **NLP-based scoring** into a Report Card.

---

## 11. State Management — Zustand, Explained

### 11.1 Why do we need this at all?

In a React app, data naturally lives inside individual components. But some data — like "is the user logged in, and who are they?" — is needed by many different components at once (the Navbar needs it to show the right menu, `ProtectedRoute` needs it to decide whether to redirect, the Dashboard needs it to say "Hi, Areeba"). Passing that data down manually through every component in between ("prop drilling") gets messy fast. **Zustand** solves this by giving you a small global "store" that any component can read from or write to directly.

### 11.2 The three stores in this project

| Store | Holds | Used by |
|---|---|---|
| `useAuthStore` | `user`, `token`, `setAuth()`, `logout()` | Navbar, ProtectedRoute, every `api/` call (attaches the token), Login/Register |
| `useInterviewStore` | `sessionId`, `status`, `speaking`, `transcript[]` | The live Interview page, `useVapiSession` hook |
| `useUIStore` | Global UI-only things (toasts, theme) | Anywhere that needs to show a toast, etc. |

### 11.3 How a component uses it

```jsx
// Only subscribe to the ONE field you actually need —
// this way the component only re-renders when THAT field changes.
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

Notice a store is just: some state fields, plus plain functions that call `set(...)` to update them. Any component, anywhere, can call `useAuthStore((s) => s.setAuth)` to get that same function.

One subtle but important trick: **outside of a React component** (for example, inside `api/client.js`'s axios interceptor, which is not a component), you cannot use the `useAuthStore(...)` hook form. Instead you call `useAuthStore.getState().token` to read the current value directly. You'll see this pattern in Section 13.

---

## 12. Styling System — Tailwind + Design Tokens

Instead of hand-writing CSS, Tailwind lets you style directly in JSX with utility classes:

```jsx
<div className="bg-card text-card-foreground border border-border rounded-xl p-6 shadow-sm">
  ...
</div>
```

But this project adds one more layer of discipline on top: you must **never** write a raw color like `bg-blue-600` or a hardcoded hex value. Instead, every color is a **semantic token** — a CSS variable declared once in `index.css` (like `--primary`, `--card`, `--muted`) that Tailwind turns into classes like `bg-primary`. 

**Why bother with this extra layer?** Two big reasons:
1. **Dark mode for free** — every token has both a light and dark value defined once; because components only ever reference the *token* (`bg-card`), not a literal color, flipping to dark mode requires zero changes to any component.
2. **Consistency** — if the whole app used `bg-blue-600` in fifty different places and the brand color ever needed to change, you'd have to hunt down every occurrence. With tokens, you change `--primary` in exactly one place (`index.css`) and the entire app updates.

The project also uses **shadcn/ui**: pre-built components like `<Button>` and `<Card>` that already read these tokens correctly — you use them instead of writing a button's CSS from scratch.

---

## 13. Full Request Lifecycle — Tracing One Login From Click to Database

This section ties everything above together by following **one single button click** through every layer of the whole system.

```mermaid
sequenceDiagram
    participant Comp as LoginForm.jsx component
    participant Api as api/auth.api.js
    participant Client as api/client.js axios instance
    participant Route as auth.routes.js
    participant Ctrl as auth.controller.js
    participant Svc as auth.service.js
    participant Model as models/User.js
    participant DB as MongoDB

    Comp->>Api: login email, password
    Api->>Client: api.post /auth/login, body
    Client->>Client: request interceptor
    Note over Client: attaches Authorization header IF a token already exists, not needed for login itself, but always runs
    Client->>Route: HTTP POST /api/auth/login
    Route->>Ctrl: validate schema passes, ctrl.login req, res
    Ctrl->>Svc: authService.login email, password
    Svc->>Model: User.findOne email .select passwordHash
    Model->>DB: query
    DB-->>Model: user document
    Model-->>Svc: user
    Svc->>Svc: bcrypt.compare password, user.passwordHash
    Svc->>Svc: signToken sub user._id, role user.role
    Svc-->>Ctrl: user, token
    Ctrl-->>Route: res.status 200 .json success true, data user, token
    Route-->>Client: HTTP 200 response
    Client->>Client: response interceptor
    Note over Client: unwraps success, data and returns just data
    Client-->>Api: user, token
    Api-->>Comp: user, token
    Comp->>Comp: useAuthStore.setAuth user, token
    Comp->>Comp: navigate /dashboard
```

Walking through *why* each step exists:

1. **The component never calls axios directly** — it calls `login()` from `api/auth.api.js`. This means if the login endpoint's URL or method ever changes, only `auth.api.js` needs editing.
2. **`client.js` centralizes two cross-cutting concerns**: attaching the JWT automatically on every request that needs it, and unwrapping the `{ success, data }` envelope automatically on every response, so no individual `api/*.js` file has to repeat that logic.
3. **Routes hold zero logic** — `auth.routes.js` only wires "this URL, this HTTP verb" to a controller function, after first running the `validate(schema)` middleware (which rejects a malformed request body before a controller even runs).
4. **The controller is a thin translator**: read the request, call exactly one service function, shape the response. It never touches Mongoose directly.
5. **The service holds every real decision**: looking up the user, comparing the password hash, signing the token. If tomorrow you needed to add "lock the account after 5 failed attempts," this is the *only* file you'd touch.
6. **The model only defines shape** — it has no idea *how* it's being used, it just enforces "an email is required and must be unique," etc.
7. On the way back, **the error path is just as disciplined**: if `bcrypt.compare` fails, the service throws an `ApiError(401, "Invalid credentials")`, `asyncHandler` catches it, and `error.middleware.js` is the *only* place that turns it into the final `{ success: false, error: "..." }` JSON — no `try/catch` scattered across every controller.

---

## 14. Where the Project Stands Right Now

The project is built in three funded phases: **30% → 60% → 100%**. You are looking at the codebase right after **Phase 1 (30%)**, which is fully complete:

| Done in Phase 1 (30%) | Not yet built (Phase 2/3) |
|---|---|
| ✅ Registration/Login (JWT + Google/GitHub OAuth) | ⬜ Full-duplex, natural-interruption voice conversation |
| ✅ Profile creation/editing | ⬜ Deeply adaptive follow-up questioning + persona-tuned question banks |
| ✅ Backend skeleton (Express, layered) | ⬜ Web Development fine-tuned model + FastAPI routing |
| ✅ All 5 MongoDB schemas (Mongoose) | ⬜ Inline live coding workspace + AI code evaluation |
| ✅ Interview Setup UI (type + persona picker) | ⬜ NLTK/embedding-based scoring pipeline |
| ✅ Interview session creation, transcript save, session end | ⬜ Report Card page with real scores |
| ✅ Basic VAPI voice round-trip (single question/answer proof-of-concept) | ⬜ Dashboard trend charts, session replay |
| | ⬜ Optional Flutter mobile app |

If you want the file-by-file, feature-by-feature detail of exactly what was built and verified, read `context/progress-tracker.md` — it is kept up to date after every feature and is the most current source of truth for "what actually exists today" (more current than this guide, which explains concepts rather than tracking status).

---

## 15. Glossary

| Term | Plain-English meaning |
|---|---|
| **SPA (Single Page Application)** | A website that loads once, then updates itself in place via JS instead of reloading pages from the server |
| **REST API** | A convention for structuring HTTP endpoints (`GET /api/interviews/:id`, `POST /api/interviews`) that a client can call to read/write data |
| **Envelope** | The `{ success, data, error }` wrapper every API response in this project uses |
| **ODM (Object-Document Mapper)** | A library (Mongoose) that maps JS objects/classes to database documents, similar in purpose to an ORM for SQL |
| **Collection / Document** | MongoDB's version of a SQL table / row |
| **Schema** | The defined shape of a document (field names, types, required-ness) — enforced by Mongoose, not by MongoDB itself |
| **Enum** | A field restricted to one of a fixed list of allowed values |
| **JWT (JSON Web Token)** | A signed string proving a request comes from an already-authenticated user |
| **bcrypt hash** | A one-way scrambled version of a password, safe to store, impossible to reverse back into the original password |
| **OAuth 2.0** | A standard letting a user log in using an existing account (Google/GitHub) instead of a new password |
| **Middleware** | A function that runs before/around a request handler (e.g. checking auth, validating the body, logging) |
| **Controller** | The layer that reads a request and shapes a response, without containing business logic itself |
| **Service** | The layer holding all real business logic and third-party/database calls |
| **STT / TTS** | Speech-to-Text / Text-to-Speech — the two ends of a voice conversation pipeline |
| **LLM** | Large Language Model (e.g. GPT-4o) — generates text responses from a prompt |
| **Zustand store** | A small global state container components can read/write without prop-drilling |
| **Design token** | A named CSS variable (e.g. `--primary`) used instead of a hardcoded color, enabling theming/dark mode |
| **Interceptor (axios)** | Code that automatically runs on *every* request or *every* response passing through an axios instance |
| **Env var (environment variable)** | A configuration value (like a database URL or API key) kept outside the code, in a `.env` file, so secrets are never committed to git |

---

**How to use this guide going forward:** whenever you're about to read or write code in a specific area, jump back to the matching section here first (Section 5/6 for "where do I put this file," Section 7 for "how is this data shaped," Section 8 for "how does auth work," Section 10 for "how does the voice stuff work"). Once the concepts here feel obvious, you're ready to read `architecture.md` and `code-standards.md` directly — this guide was the ramp, those are the full reference.