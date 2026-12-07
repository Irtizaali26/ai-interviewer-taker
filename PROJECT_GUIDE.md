# SmartPrep — The Complete Project Guide (Zero to Hero)

> **Who this is for:** anyone who has never seen this project and may never have built a web app.
> No prior knowledge of Node.js, React, FastAPI, databases or AI is assumed. Every term is explained
> the first time it appears. Read it **top to bottom** — each part builds on the one before.

---

## Table of contents

**Part A — Understand the project**
1. [SmartPrep in one minute](#1-smartprep-in-one-minute)
2. [Background and problem statement](#2-background-and-problem-statement)
3. [What SmartPrep does (features)](#3-what-smartprep-does-features)

**Part B — Learn the building blocks**

4. [Web basics you need first](#4-web-basics-you-need-first)
5. [AI basics you need first](#5-ai-basics-you-need-first)
6. [The tech stack — every tool, what it is, and why it is used here](#6-the-tech-stack--every-tool-what-it-is-and-why-it-is-used-here)

**Part C — See how it fits together**

7. [System architecture (the big picture)](#7-system-architecture-the-big-picture)
8. [Project folder map](#8-project-folder-map)

**Part D — Each service in depth**

9. [Frontend (`interview-buddy-frontend`)](#9-frontend-interview-buddy-frontend)
10. [Backend (`interview-buddy-backend`)](#10-backend-interview-buddy-backend)
11. [Model service (`smartprep-model-service`)](#11-model-service-smartprep-model-service)
12. [The fine-tuned model and the dataset](#12-the-fine-tuned-model-and-the-dataset)

**Part E — How things happen (flows and diagrams)**

13. [Flow 1 — Sign up and log in](#13-flow-1--sign-up-and-log-in)
14. [Flow 2 — Setting up an interview (where questions come from)](#14-flow-2--setting-up-an-interview-where-questions-come-from)
15. [Flow 3 — The live voice interview](#15-flow-3--the-live-voice-interview)
16. [Flow 4 — After the interview: cleaning and scoring](#16-flow-4--after-the-interview-cleaning-and-scoring)
17. [Flow 5 — The coding workspace](#17-flow-5--the-coding-workspace)
18. [How every score is calculated](#18-how-every-score-is-calculated)

**Part F — Operate and change it**

19. [Reliability: what happens when something fails](#19-reliability-what-happens-when-something-fails)
20. [Configuration (environment variables)](#20-configuration-environment-variables)
21. [Running and testing the project](#21-running-and-testing-the-project)
22. ["Where do I change…?" cookbook](#22-where-do-i-change-cookbook)
23. [Project status and known limitations](#23-project-status-and-known-limitations)
24. [Glossary](#24-glossary)

---

# Part A — Understand the project

## 1. SmartPrep in one minute

**SmartPrep** is a website where you practise **job interviews out loud** with an **AI interviewer**.

1. You sign up and pick an interview type (for example *Database*, *Python* or *HR / Behavioral*), an interviewer
   personality (*Strict*, *Friendly* or *Technical*) and a difficulty (*Easy*, *Medium*, *Hard*).
2. You **talk** to the AI interviewer through your microphone. It talks back with a natural voice, asks questions
   and follow-ups — like a real interview.
3. When you finish, SmartPrep **scores every answer** and shows a **Report Card**: an overall score, scores for
   relevance, key concepts and fluency, feedback per question, and the areas you should improve.

For the **Database (DBMS)** interview, SmartPrep uses its **own custom AI model**, trained (fine-tuned) by the
team on a database interview dataset. This custom model is the project's research contribution.

This is a Final Year Project (BS Computer Science, COMSATS University Islamabad, Abbottabad Campus).

---

## 2. Background and problem statement

**The problem.**

- Interviews are spoken conversations, but most preparation tools (LeetCode, GeeksForGeeks, question lists) are
  **text-only** and cover only technical Q&A — not speaking, explaining, or behavioral questions.
- **Human mock interviews** (career centres, coaches) work well but are **expensive, limited and hard to
  schedule**; a university cannot give every student personal practice.
- Students therefore walk into real interviews without ever having practised **answering out loud under realistic
  conditions**, and without **objective feedback** on how they did.

**The solution — SmartPrep.**

- A **voice-based AI interviewer** that is available 24/7 and costs nothing per session to the student.
- **Realistic conversation**: the AI listens, reacts, asks follow-ups, and stays on the chosen subject.
- **Objective, data-driven feedback** after each session: relevance, key-concept coverage, fluency, per-question
  feedback, weak areas — and history on a dashboard.
- **Subject expertise**: for Databases, a fine-tuned model grades answers against expert reference answers instead
  of relying only on a general chatbot.

---

## 3. What SmartPrep does (features)

| Feature | What the user sees |
|---|---|
| Accounts | Register / log in with email + password, or **Continue with Google / GitHub** |
| Profile | Academic background, target roles, preferred domains |
| Interview setup | Choose **type**, **persona** and **difficulty** |
| Live voice interview | Talk to the AI; live transcript on screen; mute / end buttons; 10-minute cap |
| Coding workspace | A code editor panel on the interview page; submitted code gets an AI review and score |
| Report Card | Overall score gauge, three metric bars, weak areas, strengths, question-by-question breakdown, **Re-score** button |
| Dashboard | Sessions completed, average score, this week, per-subject averages, recent sessions |

**Interview types**

| Type | Who asks the questions | Who grades the answers |
|---|---|---|
| **Database (DBMS)** | Questions picked from SmartPrep's **1,793-question database bank** | The **fine-tuned SmartPrep model** + text metrics |
| HR / Behavioral, Python, System Design, Web Development | The voice AI (GPT-4o via VAPI) chooses questions live, restricted to the chosen domain | **Gemini** (Google's AI) + text metrics |

---

# Part B — Learn the building blocks

## 4. Web basics you need first

**Website = frontend + backend + database.** Think of a restaurant:

| Restaurant | Web app | In SmartPrep |
|---|---|---|
| Dining room and menu (what customers see) | **Frontend** — runs in your browser | `interview-buddy-frontend` |
| Waiter (takes orders, brings food) | **API** — the way the frontend asks the backend for things | `http://localhost:5000/api/...` |
| Kitchen (does the real work) | **Backend** — a program running on a server | `interview-buddy-backend` |
| Pantry (stores ingredients) | **Database** — stores data permanently | MongoDB |
| Specialist chef in another room | **Microservice** — a separate program for one special job | `smartprep-model-service` (the AI model) |

Other terms you will meet:

- **Server** — a program that waits for requests and answers them. Locally, "the server" is just a program running
  on your own computer.
- **Port** — a numbered "door" on a computer so several servers can run side by side. SmartPrep uses
  **5173** (frontend), **5000** (backend), **8000** (model service), **27017** (MongoDB).
- **HTTP request** — a message like *"GET me the report for session 42"* or *"POST this transcript"*.
  `GET` = read, `POST` = create/send, `PUT` = update.
- **JSON** — the text format used to send data, e.g. `{ "type": "database", "difficulty": "easy" }`.
- **REST API** — a set of URLs (endpoints) the backend offers, e.g. `POST /api/interviews` creates an interview.
- **Environment variables (`.env` files)** — settings and secrets (passwords, API keys) kept *outside* the code.
- **Authentication** — proving who you are (logging in). SmartPrep gives you a **token** (a signed pass) after login
  that your browser sends with every request.

---

## 5. AI basics you need first

- **AI model** — a program that learned patterns from lots of examples. You give it input, it gives an output.
- **LLM (Large Language Model)** — a huge AI model that reads and writes text (e.g. GPT-4o, Gemini).
- **Fine-tuning** — taking an existing model and training it further on *your own* examples so it becomes an expert
  at *your* task. SmartPrep fine-tuned **FLAN-T5** on database interview answers so it can grade them.
- **Speech-to-Text (STT)** — turns your voice into text. **Text-to-Speech (TTS)** — turns text into a voice.
- **Voice AI pipeline** — STT → LLM → TTS chained together so you can *talk* with an AI.
- **Prompt** — the instructions given to an LLM. SmartPrep's interviewer prompts live in one file
  (`assistantConfig.js`).
- **Structured output / JSON schema** — forcing an LLM to answer in a fixed JSON shape so code can read it safely.
- **NLP (Natural Language Processing)** — techniques for working with text, e.g. counting key words or measuring
  how similar two texts are (TF-IDF).

---

## 6. The tech stack — every tool, what it is, and why it is used here

### 6.1 Frontend (what runs in the browser)

| Tool | What it is (simple) | Why SmartPrep uses it |
|---|---|---|
| **JavaScript** | The programming language of web browsers | All frontend code (and the backend) is JavaScript |
| **React 19** | A library for building user interfaces from reusable "components" (buttons, cards, pages) | Lets the UI react instantly to state (e.g. voice orb animates while the AI speaks) |
| **Vite** | A fast development server + build tool for frontend code | `npm run dev` starts the site in a second and reloads on every save |
| **React Router** | Maps URLs (`/dashboard`, `/report/:id`) to pages | Multi-page feel inside one single-page app |
| **Tailwind CSS v4** | Styling with small utility classes (`p-4`, `text-sm`) | Fast, consistent design |
| **shadcn/ui** | Ready-made, accessible UI components (Button, Card, Badge…) | Professional UI without building everything from scratch |
| **Zustand** | A tiny "global memory" (state store) for the app | Holds the logged-in user and the live interview state |
| **axios** | A library for sending HTTP requests | Every call to the backend goes through one place: `src/api/` |
| **@vapi-ai/web** | VAPI's browser SDK | Connects your microphone to the VAPI voice pipeline |
| **lucide-react** | Icon set | Icons across the UI |

### 6.2 Backend (the server)

| Tool | What it is (simple) | Why SmartPrep uses it |
|---|---|---|
| **Node.js** | Lets JavaScript run *outside* the browser, on a server | Same language as the frontend → one language for the whole web app |
| **Express 5** | A minimal framework for building web servers/APIs on Node.js | Defines all `/api/...` endpoints |
| **MongoDB** | A database that stores data as JSON-like "documents" | Interview transcripts and reports have flexible shapes — documents fit naturally |
| **Mongoose** | A library to define data shapes (schemas) and talk to MongoDB from Node.js | Defines User, InterviewSession, Transcript, ReportCard, CodeSubmission |
| **JWT (jsonwebtoken)** | Signed tokens that prove who you are | After login, every request carries `Authorization: Bearer <token>` |
| **bcryptjs** | Password hashing | Passwords are never stored in plain text |
| **OAuth 2.0** | Standard for "Log in with Google/GitHub" | Users can sign in without a new password |
| **zod** | Validates incoming request data | Rejects bad input before it reaches business logic |
| **helmet, cors, morgan, dotenv** | Security headers, cross-origin rules, request logging, `.env` loading | Standard production-quality server setup |

### 6.3 Model service (the AI microservice)

| Tool | What it is (simple) | Why SmartPrep uses it |
|---|---|---|
| **Python** | The main language of AI/ML | The fine-tuned model and NLP libraries are Python-only |
| **FastAPI** | A modern, fast framework for building APIs in Python | Wraps the AI model as a small web service the Node.js backend can call over HTTP |
| **Uvicorn** | The server program that runs a FastAPI app | `python -m uvicorn app.main:app --port 8000` |
| **PyTorch + Hugging Face Transformers** | The engine that loads and runs AI models | Loads the fine-tuned FLAN-T5 and generates grades |
| **FLAN-T5 Base (fine-tuned)** | A 248-million-parameter Google model, fine-tuned by the team | Grades database answers against reference answers |
| **scikit-learn (TF-IDF)** | Classic ML/text toolkit | Measures how similar an answer is to the reference answer; matches spoken questions to the bank |
| **NLTK (Porter stemmer)** | NLP toolkit | Matches word forms ("indexes" = "indexing") for keyword coverage |

**Why a separate Python service at all?** The AI model can only run in Python, while the web backend is Node.js.
Instead of mixing languages, the model lives in its **own small service** with a clear API (`/questions`,
`/score`). Benefits: each part can be developed, restarted and deployed independently, and if the model service
is down **the website keeps working** with fallbacks (see §19).

### 6.4 External AI services

| Service | What it does in SmartPrep |
|---|---|
| **VAPI** | Runs the whole live voice conversation: **Deepgram** (speech-to-text) → **GPT-4o** (the interviewer's brain) → **ElevenLabs** (natural voice). Configured from the frontend. |
| **Google Gemini (Flash)** | Backend helper AI with three jobs: (1) **cleans the transcript** into real question/answer pairs, (2) **grades answers** for non-Database interviews, (3) **reviews code** in the coding workspace. |
| **Google / GitHub OAuth** | "Continue with Google / GitHub" sign-in |

---

# Part C — See how it fits together

## 7. System architecture (the big picture)

SmartPrep is **three programs + a database + external AI services**.

```mermaid
flowchart LR
    User(["Candidate<br/>browser + microphone"])

    subgraph FE["Frontend · React + Vite · port 5173"]
        UI["Pages and components"]
        VAPISDK["VAPI web SDK"]
    end

    subgraph BE["Backend · Node.js + Express · port 5000"]
        API["REST API /api/*"]
        SVC["Services: auth, interview,<br/>segmentation, scoring, grading, code"]
    end

    subgraph MS["Model service · Python FastAPI · port 8000"]
        BANK["DBMS question bank<br/>1,793 questions"]
        T5["Fine-tuned FLAN-T5"]
        NLP["Scoring engine<br/>TF-IDF + NLTK"]
    end

    DB[("MongoDB<br/>port 27017")]
    VAPI["VAPI cloud<br/>Deepgram → GPT-4o → ElevenLabs"]
    GEM["Google Gemini Flash"]
    OAUTH["Google / GitHub OAuth"]

    User <--> UI
    UI -- "HTTP JSON via axios" --> API
    VAPISDK <-->|"live audio stream"| VAPI
    API --> SVC
    SVC <--> DB
    SVC -- "HTTP: /questions, /score" --> MS
    SVC -- "clean transcript, grade answers, review code" --> GEM
    SVC <--> OAUTH
    BANK --- T5
    T5 --- NLP
```

**Read the diagram like this:**

- The **browser** shows the frontend. The frontend talks to the **backend** for everything (login, sessions,
  reports) — except the **live voice**, which streams directly between the browser and **VAPI** for low delay.
- The **backend** is the only part that touches the **database**, the **model service**, **Gemini** and **OAuth**.
  Secrets (API keys) therefore never reach the browser.
- The **model service** is only called by the backend, never by the browser.

---

## 8. Project folder map

```
project/
├── PROJECT_GUIDE.md            ← this guide
├── HOW_TO_RUN.txt              ← short commands to start everything
├── USER_GUIDE.md               ← older setup/user notes
├── AGENTS.md                   ← rules for AI coding assistants working on this repo
├── context/                    ← design docs: architecture, code standards, progress tracker, UI tokens…
├── project-details/            ← SRS, SDD, presentation (university documents; git-ignored)
│
├── interview-buddy-frontend/   ← SERVICE 1: the website (React)
├── interview-buddy-backend/    ← SERVICE 2: the API server (Node.js/Express)
├── smartprep-model-service/    ← SERVICE 3: the AI model service (Python/FastAPI)
│
└── smart_prep_Model/           ← the fine-tuned model files + original dataset (git-ignored, ~1 GB)
```

---

# Part D — Each service in depth

## 9. Frontend (`interview-buddy-frontend`)

**Purpose:** everything the user sees and clicks; captures the voice conversation through VAPI; shows reports.

### 9.1 Folder structure

```
interview-buddy-frontend/
├── .env                      ← VITE_API_URL, VITE_VAPI_PUBLIC_KEY
├── package.json              ← dependencies + scripts (npm run dev / build / lint)
├── vite.config.js            ← Vite setup, "@/..." import alias
└── src/
    ├── main.jsx              ← app entry point (mounts React)
    ├── App.jsx               ← all routes (URL → page)
    ├── index.css             ← design tokens (colors, fonts) + global styles
    ├── pages/                ← one file per screen
    ├── components/           ← reusable UI pieces (auth, layout, interview, report, ui)
    ├── api/                  ← THE ONLY place that talks to the backend
    ├── store/                ← global state (Zustand)
    ├── hooks/                ← useVapiSession: wires VAPI events to the app
    ├── lib/                  ← helpers (VAPI client, transcript mapper, score colors)
    └── config/               ← constants, labels, and the AI INTERVIEWER PROMPTS
```

### 9.2 The most important frontend files

| File | What it contains |
|---|---|
| `src/config/assistantConfig.js` | **The voice interviewer's brain.** Builds the VAPI assistant: system prompts (domain restriction, persona tone, difficulty, "don't teach the answer" rules), opening line, voice (ElevenLabs), transcriber (Deepgram), LLM (GPT-4o), 10-minute cap. Database interviews get a *planned* prompt with the 5 bank questions; other types get an *adaptive* domain-locked prompt. |
| `src/config/constants.js` | Shared enums and labels: interview types, personas, difficulties, routes, score thresholds, scoring-engine labels |
| `src/config/interviewMeta.js` | Icons/descriptions per interview type and persona |
| `src/hooks/useVapiSession.js` | Starts/stops the VAPI call, collects the live transcript, and on call end saves the transcript + ends the session (marks `completed` or `interrupted`) |
| `src/lib/vapi.js` | Creates the VAPI client with the **public** key |
| `src/lib/transcriptMapper.js` | Turns VAPI's stream of spoken turns into `{question, answerText, durationSec}` entries for saving |
| `src/api/client.js` | One axios instance: base URL, attaches the login token, unwraps responses, logs out on 401 |
| `src/api/*.api.js` | Small functions per backend resource: `auth`, `profile`, `interview`, `report` |
| `src/store/useAuthStore.js` | Logged-in user + token (kept in `sessionStorage`) |
| `src/store/useInterviewStore.js` | Live interview state: status, speaking, muted, transcript |

### 9.3 Pages (screens)

| Page file | URL | Purpose |
|---|---|---|
| `Landing.jsx` | `/` | Marketing home page |
| `Register.jsx`, `Login.jsx` | `/register`, `/login` | Email/password + Google/GitHub buttons |
| `OAuthCallback.jsx` | `/oauth/callback` | Finishes Google/GitHub login |
| `Dashboard.jsx` | `/dashboard` | Stats, per-subject averages, recent sessions |
| `Profile.jsx` | `/profile` | Edit academic background, target roles, domains |
| `InterviewSetup.jsx` | `/interview/setup` | Pick type → persona → difficulty → Start |
| `Interview.jsx` | `/interview/:id` | Voice orb, live transcript, mute/end, coding workspace |
| `Report.jsx` | `/report/:id` | Report Card (scores, weak areas, per-question breakdown, Re-score) |

Protected pages (dashboard, profile, interview, report) are wrapped by `components/layout/ProtectedRoute.jsx`,
which sends logged-out users to `/login`.

### 9.4 Frontend rule worth knowing

**Components never call the backend directly.** They call functions from `src/api/`, which use the shared axios
client. This keeps all networking in one place.

---

## 10. Backend (`interview-buddy-backend`)

**Purpose:** the central brain and gatekeeper. It handles accounts, stores everything in MongoDB, decides where
questions come from, cleans and scores transcripts, and calls the model service and Gemini. It is the only place
that holds secrets.

### 10.1 The layered design (how a request travels)

```mermaid
flowchart LR
    R["Request<br/>POST /api/interviews"] --> RT["routes/<br/>which URL → which controller"]
    RT --> MW["middleware/<br/>login check, input validation"]
    MW --> C["controllers/<br/>read request, send response"]
    C --> S["services/<br/>all business logic + external calls"]
    S --> M["models/<br/>MongoDB data shapes"]
    M --> D[("MongoDB")]
```

Rule: **routes → controllers → services → models**, one direction only. Every response has the same envelope:
`{ "success": true, "data": ... }` or `{ "success": false, "error": "message" }`.

### 10.2 Folder structure and main files

```
interview-buddy-backend/
├── .env                          ← secrets + settings (never committed)
├── package.json                  ← npm start / npm run dev / npm test
├── test/                         ← unit tests (node --test)
└── src/
    ├── server.js                 ← entry: connect to MongoDB, then start listening on port 5000
    ├── app.js                    ← Express setup: security, CORS, JSON, routes, error handler
    ├── config/env.js             ← reads + validates all environment variables (single source)
    ├── config/db.js              ← MongoDB connection
    ├── constants/index.js        ← enums: interview types, personas, statuses, engines…
    ├── routes/                   ← URL definitions per resource
    ├── controllers/              ← thin request/response handlers
    ├── middleware/               ← auth (JWT), validation (zod), 404, errors
    ├── validators/               ← zod schemas for request bodies
    ├── models/                   ← Mongoose schemas
    ├── services/                 ← business logic (see table below)
    └── utils/                    ← pure helpers (scoring math, prompts, segmentation, tokens)
```

| Service / util file | Responsibility |
|---|---|
| `services/auth.service.js` | Register, login (bcrypt), JWT issuing, Google/GitHub OAuth code exchange + account linking |
| `services/profile.service.js` | Read/update the user profile |
| `services/interview.service.js` | Create sessions (asks the model service for the **Database question plan**), list/get sessions, save transcript, end session (then triggers scoring in the background), submit code |
| `services/subjectModel.service.js` | HTTP client for the model service (`/health`, `/questions`, `/score`); never crashes — returns `null` on failure so fallbacks kick in |
| `services/gemini.service.js` | **The one shared Gemini client**: JSON-schema output, temperature 0, model fallback chain, clean errors |
| `services/segmentation.service.js` | **Transcript cleaning**: turns the saved conversation into real question/answer pairs (Gemini labels turns by number; code validates; code fallback) |
| `services/answerGrading.service.js` | **Gemini grading** for HR/Python/System Design/Web Dev answers |
| `services/scoring.service.js` | Orchestrates: clean → score (model service or Gemini) → save the **ReportCard** |
| `services/code.service.js` | Coding workspace review (Gemini; offline structural check as fallback) |
| `utils/transcriptSegmentation.js` | Pure logic for cleaning: rebuild turns, strict label validation, build pairs from original words, fallbacks |
| `utils/segmentationPrompt.js` | The cleaning prompt + JSON schema |
| `utils/answerGrading.js` | The grading prompt + JSON schema + validation + score formulas |
| `utils/interviewDomains.js` | What each interview type covers (shared by prompts) |
| `utils/textScoring.js` | Built-in last-resort scorer + text helpers |

### 10.3 API endpoints

| Method + URL | Login? | What it does |
|---|---|---|
| `GET /api/health` | No | Server, database and model-service status |
| `POST /api/auth/register` · `POST /api/auth/login` | No | Create account / log in → returns `{ user, token }` |
| `GET /api/auth/me` | Yes | Current user |
| `GET /api/auth/google` · `GET /api/auth/github` | No | Start OAuth login (redirects to provider) |
| `GET /api/auth/:provider/callback` | No | Provider returns here; backend issues token, redirects to the frontend |
| `GET /api/profile` · `PUT /api/profile` | Yes | Read / update profile |
| `POST /api/interviews` | Yes | Create a session (type, persona, difficulty) |
| `GET /api/interviews` | Yes | List my sessions with report scores (dashboard) |
| `GET /api/interviews/:id` | Yes | One session + transcript + code submissions |
| `POST /api/interviews/:id/transcript` | Yes | Save the conversation |
| `POST /api/interviews/:id/end` | Yes | End the session → background scoring starts |
| `POST /api/interviews/:id/code` | Yes | Submit code for review |
| `GET /api/reports/:sessionId` | Yes | Get the Report Card (generates it if missing) |
| `POST /api/reports/:sessionId/regenerate` | Yes | Re-score |

Every user query is filtered by the logged-in user's id — you can never see someone else's data.

### 10.4 Data model (what is stored in MongoDB)

```mermaid
erDiagram
    USER ||--o{ INTERVIEW_SESSION : starts
    INTERVIEW_SESSION ||--o{ TRANSCRIPT : "has entries"
    INTERVIEW_SESSION ||--o| REPORT_CARD : produces
    INTERVIEW_SESSION ||--o{ CODE_SUBMISSION : "may include"

    USER {
        string name
        string email
        string passwordHash "bcrypt, hidden"
        string authProvider "local | google | github"
        object profile "background, roles, domains"
    }
    INTERVIEW_SESSION {
        string type "database | hr | python | ..."
        string persona "strict | friendly | technical"
        string difficulty "easy | medium | hard"
        array questionPlan "Database only: 5 bank questions"
        string questionSource "subject-model | gpt-4o"
        string status "created | in_progress | completed | interrupted"
    }
    TRANSCRIPT {
        number order
        string question "what the interviewer said"
        string answerText "what the candidate said"
        number durationSec
    }
    REPORT_CARD {
        number overallScore
        number relevanceScore
        number keywordScore
        number fluencyScore
        array perQuestion
        array weakAreas
        array strengths
        string engine "model-service | gemini | fallback"
        object segmentation "how the transcript was cleaned"
        object aiGrading "Gemini grades, reused on re-score"
    }
    CODE_SUBMISSION {
        string code
        string language
        number score
        string feedback
        string reviewer "gemini | static"
    }
```

---

## 11. Model service (`smartprep-model-service`)

**Purpose:** host the **fine-tuned FLAN-T5 model** and the **Database question bank**, and provide the **scoring
engine** (text metrics + model grade) as a small HTTP API for the backend.

**Why FastAPI here?** The model needs Python (PyTorch/Transformers). FastAPI turns a few Python functions into a
fast, documented web API in very little code, with automatic input validation and an interactive test page at
`http://localhost:8000/docs`.

### 11.1 Files

```
smartprep-model-service/
├── requirements.txt          ← Python packages
├── prompts.json              ← the exact prompt formats the fine-tuned model was trained on
├── .env.example              ← optional settings (model folder, device, question source)
├── data/
│   ├── smartprep_dbms_dataset.csv   ← the question bank source (read at startup)
│   └── validation.csv
└── app/
    ├── main.py               ← FastAPI app: the endpoints
    ├── config.py             ← settings (paths, device, flags)
    ├── bank.py               ← loads the 1,793-question bank; picks topic-balanced questions
    ├── llm.py                ← loads FLAN-T5 in a background thread; runs it; parses its reply
    └── scoring.py            ← relevance, keyword coverage, fluency, model-grade blend, weak areas
```

### 11.2 Endpoints

| Endpoint | What it does |
|---|---|
| `GET /health` | Status, question-bank size, model state (`loading` / `loaded` / `failed`) |
| `GET /topics` | Question count per topic |
| `POST /questions` | Pick N topic-balanced Database questions for a difficulty |
| `POST /score` | Score a list of `{question, answer, duration_sec}` items → full report metrics |
| `POST /generate` | Send any raw prompt to the model (testing) |

### 11.3 How the model service starts

1. Reads the dataset CSV → builds the question bank (one entry per question id).
2. Builds TF-IDF indexes (to match questions and measure similarity).
3. Starts loading FLAN-T5 **in the background**, so the API answers immediately; `/health` shows `loading` →
   `loaded`. If loading fails, the service **still works** using text metrics only.

---

## 12. The fine-tuned model and the dataset

**The model.** `smart_prep_Model/` contains a **fine-tuned Google FLAN-T5 Base** (≈248M parameters, ≈990 MB
`model.safetensors`) plus its tokenizer. It is a text-to-text model:

- **Input** (from `prompts.json`):
  ```
  Evaluate the candidate's answer to this database interview question.
  Question: {question}
  Ideal answer: {ideal_answer}
  Candidate answer: {answer}
  Give the answer quality, a score out of 10 and short feedback.
  ```
- **Output:** `Quality: Good | Score: 8/10` (sometimes with feedback). The service parses the score.

**The dataset** (`smartprep_dbms_dataset.csv`): **8,965 rows** = **1,793 database questions × 5 candidate answers**
of different quality (Excellent, Good, Average, Poor, Incorrect), each with a score out of 10. Every question has a
**topic** (21 topics, e.g. Indexing, Transactions & ACID, SQL Joins, NoSQL), a **difficulty**, an **ideal answer**,
**keywords** and a **follow-up question**.

**Two roles of the dataset at runtime:**
1. **Question bank** — interview questions are picked from it.
2. **Answer key** — every answer is graded against that question's ideal answer and keywords.

> Questions for Database interviews come from the curated bank (not generated by the model) because each bank
> question has a verified reference answer to grade against.

---

# Part E — How things happen (flows and diagrams)

## 13. Flow 1 — Sign up and log in

**Email + password**

```mermaid
sequenceDiagram
    actor U as Candidate
    participant FE as Frontend
    participant BE as Backend
    participant DB as MongoDB
    U->>FE: Fill register form
    FE->>BE: POST /api/auth/register
    BE->>BE: Validate input, hash password (bcrypt)
    BE->>DB: Save User
    BE-->>FE: { user, token (JWT) }
    FE->>FE: Store token in sessionStorage
    Note over FE,BE: Every later request sends "Authorization: Bearer token"
```

**Continue with Google / GitHub (OAuth)**

```mermaid
sequenceDiagram
    actor U as Candidate
    participant FE as Frontend
    participant BE as Backend
    participant G as Google or GitHub
    U->>FE: Click "Continue with Google"
    FE->>BE: Browser goes to /api/auth/google
    BE-->>U: Redirect to Google + security "state" cookie
    U->>G: Sign in and approve
    G-->>BE: Redirect to /api/auth/google/callback?code=...
    BE->>G: Exchange code for profile (email, name)
    BE->>BE: Find or create user, link by verified email
    BE-->>FE: Redirect to /oauth/callback?token=...
    FE->>BE: GET /api/auth/me
    FE-->>U: Logged in → Dashboard
```

---

## 14. Flow 2 — Setting up an interview (where questions come from)

```mermaid
flowchart TD
    A["Candidate picks type, persona, difficulty"] --> B["Frontend: POST /api/interviews"]
    B --> C{"Is the type Database?"}
    C -- Yes --> D["Backend asks model service:<br/>POST /questions (difficulty, count 5)"]
    D --> E{"Model service answered?"}
    E -- Yes --> F["Save session with questionPlan = 5 bank questions<br/>questionSource = subject-model"]
    E -- "No (service down)" --> G["Save session without a plan<br/>questionSource = gpt-4o"]
    C -- "No (HR, Python, System Design, Web Dev)" --> G
    F --> H["Interview page shows the 5 planned topics"]
    G --> I["Interview page: interviewer will choose questions live"]
```

- **Database:** the voice interviewer receives the 5 planned questions and is told to ask them **in order**, with
  at most one short follow-up each.
- **Other types:** the voice interviewer (GPT-4o) chooses questions live but is **locked to the selected domain**
  (it politely refuses to switch subjects), reacts briefly, and **does not teach or reveal answers**.

Both prompts are built in `interview-buddy-frontend/src/config/assistantConfig.js`.

---

## 15. Flow 3 — The live voice interview

```mermaid
sequenceDiagram
    actor U as Candidate
    participant FE as Frontend (Interview page)
    participant V as VAPI cloud
    participant BE as Backend
    U->>FE: Click "Begin Interview"
    FE->>FE: Build assistant config (prompt, voice, transcriber)
    FE->>V: Start call (public key + config)
    loop Conversation (up to 10 minutes)
        V-->>U: Interviewer speaks (GPT-4o text → ElevenLabs voice)
        U->>V: Candidate speaks into microphone
        V->>V: Deepgram turns speech into text, GPT-4o decides the reply
        V-->>FE: Live transcript messages (role + text)
        FE->>FE: Show transcript bubbles, animate voice orb
    end
    U->>FE: Click "End Interview" (or time cap / drop)
    FE->>FE: transcriptMapper: turns → {question, answerText, durationSec}
    FE->>BE: POST /interviews/:id/transcript
    FE->>BE: POST /interviews/:id/end (completed or interrupted)
    BE->>BE: Start scoring in the background (Flow 4)
```

If the connection drops, the session is marked **interrupted** and whatever was said is still saved and scored.

---

## 16. Flow 4 — After the interview: cleaning and scoring

The raw conversation contains greetings, "can you repeat that?", "take your time", follow-ups and goodbyes. Only
**real questions with their answers** should be scored. So scoring has **two stages**: **clean**, then **score**.

```mermaid
flowchart TD
    A["Session ended · transcript saved"] --> B["scoring.service starts"]

    subgraph CLEAN["Stage 1 · Cleaning (segmentation.service)"]
        B --> C["Rebuild numbered turns:<br/>[1] INTERVIEWER ... [2] CANDIDATE ..."]
        C --> D["Gemini labels every turn BY NUMBER<br/>question / follow-up / answer / ignored<br/>Database: also given the 5 planned questions"]
        D --> E{"Code validates labels strictly"}
        E -- Valid --> F["Build pairs from the ORIGINAL words<br/>follow-ups merged, filler and chatter dropped"]
        E -- "Invalid or Gemini down" --> G["Code fallback<br/>Database: match planned questions<br/>Others: simple rules"]
        G --> F
    end

    F --> H{"Interview type?"}

    subgraph SCORE["Stage 2 · Scoring"]
        H -- Database --> I["Model service POST /score<br/>fine-tuned FLAN-T5 grade + text metrics<br/>graded against the dataset's ideal answers"]
        H -- "HR, Python, System Design, Web Dev" --> J["Gemini grades all answers<br/>key points covered, relevance, grade 0-10, feedback"]
        J -- "Gemini fails" --> K["Model service rule-based metrics"]
        I -- "Model service down" --> L["Built-in JS scorer"]
        K -- "Model service down" --> L
    end

    I --> M["Save ReportCard in MongoDB"]
    J --> M
    K --> M
    L --> M
    M --> N["Report page shows it · Dashboard updates"]
```

**Why Gemini returns numbers, not text:** Gemini only says *which turn number* is a question or an answer. The
backend then copies the **original words** itself. Gemini therefore **cannot change** what the candidate said.

**Re-score:** the cleaning labels and Gemini grades are saved with the report. Clicking **Re-score** on the same
transcript reuses them, so the score never drifts.

---

## 17. Flow 5 — The coding workspace

```mermaid
sequenceDiagram
    actor U as Candidate
    participant FE as Coding panel
    participant BE as Backend (code.service)
    participant G as Gemini
    U->>FE: Open "Coding Workspace", write code, pick language
    FE->>BE: POST /api/interviews/:id/code
    BE->>G: Review code (strict JSON: score 0-100 + feedback)
    alt Gemini answers
        G-->>BE: { score, feedback }
    else Gemini unavailable
        BE->>BE: Offline structural check (brackets, length, TODOs)
    end
    BE-->>FE: Saved CodeSubmission → badge "Gemini review" or "Offline check"
```

---

## 18. How every score is calculated

Every answered question gets three **metrics** (0–100) plus a **grade** (0–10):

| Metric | Database interview | Other interview types |
|---|---|---|
| **Relevance** | TF-IDF similarity between the answer and the dataset's **ideal answer** | Gemini's judgment of how directly and correctly the answer addresses the question |
| **Keyword (key concepts)** | % of the dataset's **keywords** mentioned (stemmed matching) | % of Gemini's 3–6 expected **key points** covered |
| **Fluency** | Speaking pace (110–170 words/min ideal), filler words ("um", "like"), answer length | Same formula |
| **Grade 0–10** | **Fine-tuned FLAN-T5** grade ("Fine-tuned model grade") | **Gemini** grade ("AI grade") |

**Per-question formula (the same for both):**

```
content  = 0.55 × relevance + 0.45 × keyword
content  = 0.5 × content + 0.5 × (grade × 10)        ← the AI grade decides half of the content
overall  = 0.8 × content + 0.2 × fluency
```

**Session scores:** relevance, keyword and fluency are averaged over **answered** questions; the **overall** score
is averaged over **all** scored questions (an unanswered question counts as 0).

**Which number tells you if an answer was correct?** The **grade (x/10)** — it carries the most weight (40% of each
question's score). Relevance is the next best signal; fluency measures delivery only.

**Weak areas and strengths** are simple threshold rules:

| Chip | Rule |
|---|---|
| Topic name (Database only) | Average score of that topic's questions < 60 (strength if ≥ 75) |
| Technical vocabulary / key concepts · Key points coverage | Keyword average < 50 (strength if ≥ 75) |
| Answer relevance and depth | Relevance average < 50 (strength if ≥ 75) |
| Fluency (pace and filler words) | Fluency average < 60 (strength if ≥ 80) |
| Unanswered questions | At least one scored question had no answer |

Score colors: **80+ strong**, **60–79 good**, **below 60 needs work**.

---

# Part F — Operate and change it

## 19. Reliability: what happens when something fails

SmartPrep is designed so **no single outside service can break an interview or a report**.

| If this fails… | …this happens instead |
|---|---|
| Model service is down when an interview is created | Database interview runs as an adaptive GPT-4o interview (no plan) |
| Model service is down when scoring | Built-in JavaScript scorer; report says "Basic scorer (model service offline)" → start the service and click **Re-score** |
| FLAN-T5 fails to load | Model service scores with text metrics only |
| Gemini fails during cleaning | Code fallback cleans the transcript (planned-question matching / rules) |
| Gemini fails during grading (non-Database) | Model service's rule-based metrics |
| Gemini fails during code review | Offline structural check |
| A Gemini model is overloaded (503) or out of quota (429) | The shared client automatically tries the next Gemini model |
| Voice call drops | Session marked **interrupted**; partial transcript saved and scored |

---

## 20. Configuration (environment variables)

Never commit `.env` files — they contain secrets.

**Backend — `interview-buddy-backend/.env`**

| Variable | Purpose |
|---|---|
| `PORT` | Backend port (5000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Signing key and lifetime for login tokens |
| `CLIENT_ORIGIN` | The frontend's address (for CORS and OAuth redirects) |
| `OAUTH_CALLBACK_URL` | Base for OAuth callbacks (`http://localhost:5000/api/auth`) |
| `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET` | OAuth credentials |
| `MODEL_SERVICE_URL`, `MODEL_SERVICE_TIMEOUT_MS` | Where the model service runs |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini access and default model |
| `VAPI_PRIVATE_KEY` | VAPI server key (backend only) |

**Frontend — `interview-buddy-frontend/.env`** (only `VITE_` variables reach the browser — never put secrets here)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend address (`http://localhost:5000/api`) |
| `VITE_VAPI_PUBLIC_KEY` | VAPI **public** key for starting calls |

**Model service — optional (`smartprep-model-service/.env.example`)**: `MODEL_DIR` (default `../smart_prep_Model`),
`MODEL_DEVICE` (`auto`/`cpu`/`cuda`), `QUESTION_SOURCE` (`bank` or `model`), `DATASET_PATH`, `MODEL_ENABLED`.

---

## 21. Running and testing the project

You need: **Node.js**, **Python 3.10+**, **MongoDB** running locally, and the model files in `smart_prep_Model/`.

**One-time setup**
```bash
cd smartprep-model-service    && pip install -r requirements.txt
cd interview-buddy-backend    && npm install
cd interview-buddy-frontend   && npm install
```

**Start (three terminals, in this order)**
```bash
# 1. Model service
cd smartprep-model-service
python -m uvicorn app.main:app --port 8000

# 2. Backend
cd interview-buddy-backend
npm run dev

# 3. Frontend
cd interview-buddy-frontend
npm run dev
```
Open **http://localhost:5173**. Check **http://localhost:5000/api/health** shows
`db: connected` and `modelService: up, model: loaded, questionBank: 1793`.

**Tests and checks**
```bash
cd interview-buddy-backend && npm test        # unit tests: transcript cleaning + Gemini grading
cd interview-buddy-frontend && npm run lint   # code-quality check
```
Model service interactive API page: **http://localhost:8000/docs**.

More commands and troubleshooting: `HOW_TO_RUN.txt`.

---

## 22. "Where do I change…?" cookbook

| I want to change… | Edit this |
|---|---|
| What the voice interviewer says / how it behaves | `interview-buddy-frontend/src/config/assistantConfig.js` (prompts, persona tone, difficulty guide, opening lines, voice, 10-minute cap) |
| Which topics an interview type covers | `assistantConfig.js` (`DOMAIN_SCOPE`) **and** backend `src/utils/interviewDomains.js` — keep them in sync |
| Number of Database questions per interview | backend `src/constants/index.js` → `QUESTION_PLAN_SIZE` |
| Which types use the fine-tuned model | backend `src/constants/index.js` → `SUBJECT_MODEL_TYPES` (+ the same in the frontend constants) |
| Add a new interview type | backend + frontend `constants` (type + label), `interviewMeta.js` (icon), `assistantConfig.js` and `interviewDomains.js` (scope) |
| Database scoring weights / thresholds | `smartprep-model-service/app/scoring.py` |
| Gemini grading rules or weights | backend `src/utils/answerGrading.js` |
| Transcript-cleaning rules | backend `src/utils/segmentationPrompt.js` (prompt) and `src/utils/transcriptSegmentation.js` (validation + fallbacks) |
| Gemini model or fallback order | backend `.env` (`GEMINI_MODEL`) and `src/services/gemini.service.js` |
| The fine-tuned model's prompt format | `smartprep-model-service/prompts.json` (must match training) |
| Report page layout | `interview-buddy-frontend/src/pages/Report.jsx` |
| Colors and fonts | `interview-buddy-frontend/src/index.css` (design tokens; see `context/ui-tokens.md`) |

---

## 23. Project status and known limitations

**Done (60% milestone):** accounts + OAuth, profile, interview setup with difficulty, live voice interviews (VAPI),
domain-locked interviewer, fine-tuned Database model integrated, transcript cleaning, scoring for every type,
Report Card, Dashboard, coding workspace with AI review.

**Planned for the 100% milestone:** session replay, progress trend charts, the Flutter mobile app, deployment.

**Known limitations**
- The coding workspace opens only when the user clicks it; it is not yet triggered automatically by a coding
  question, and code reviews are not part of the Report Card.
- Database relevance uses TF-IDF word similarity (not meaning-based embeddings); the fine-tuned grade compensates.
- AI judgments (Gemini, GPT-4o) are highly consistent but never 100% guaranteed; every AI step has a code fallback.
- Gemini's free tier is sometimes overloaded; the model fallback chain handles most cases.

---

## 24. Glossary

| Term | Meaning |
|---|---|
| API | A set of URLs a program offers so other programs can use it |
| axios | JavaScript library for sending HTTP requests |
| bcrypt | Password hashing algorithm |
| Component (React) | A reusable piece of UI |
| CORS | Browser rule controlling which websites may call an API |
| Deepgram | Speech-to-text engine used by VAPI |
| ElevenLabs | Text-to-speech (voice) engine used by VAPI |
| Endpoint | One URL of an API, e.g. `POST /api/interviews` |
| Express | Minimal web-server framework for Node.js |
| FastAPI | Python framework for building web APIs |
| Fine-tuning | Further training a pretrained model on your own data |
| FLAN-T5 | Google's instruction-tuned text-to-text model family |
| Gemini | Google's LLM, used here for cleaning, grading and code review |
| GPT-4o | OpenAI's LLM, used (through VAPI) as the voice interviewer's brain |
| JSON | Text format for data: `{ "key": "value" }` |
| JWT | Signed token proving who you are |
| LLM | Large Language Model |
| MongoDB | Document database |
| Mongoose | Library to define schemas and query MongoDB from Node.js |
| Node.js | Runs JavaScript on a server |
| OAuth 2.0 | Standard for "log in with Google/GitHub" |
| Persona | The interviewer's style: Strict, Friendly, Technical |
| Port | Numbered "door" a server listens on |
| Prompt | Instructions given to an LLM |
| React | Library for building user interfaces |
| Report Card | The scoring summary of one interview |
| Segmentation | SmartPrep's transcript cleaning step |
| STT / TTS | Speech-to-text / text-to-speech |
| TF-IDF | Classic technique to measure how similar two texts are |
| Token (login) | The signed pass the browser sends with each request |
| Uvicorn | Server program that runs FastAPI apps |
| VAPI | Voice AI platform running the live conversation |
| Vite | Fast frontend dev server and build tool |
| Zustand | Small global state library for React |
