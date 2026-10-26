# SmartPrep — User Guide (100% Milestone)

SmartPrep is an AI mock-interview coach. A candidate picks an interview type, a persona and a difficulty, holds a live **voice** interview with an AI interviewer, and gets a **Report Card** with relevance, keyword-coverage and fluency scores.

This guide explains how to install and run the whole project, how to use every screen, how the **Database (DBMS)** subject and its fine-tuned model work, what each milestone delivered, and the known limitations. To put the app online, follow `DEPLOYMENT.md`.

---

## 1. What is in this folder

```
project/
├── interview-buddy-frontend/    React + Vite web app (port 5173)
├── interview-buddy-backend/     Node.js + Express REST API + MongoDB (port 5000)
├── smartprep-model-service/     Python FastAPI service (port 8000)
│   ├── app/                     question bank, scoring engine, FLAN-T5 loader
│   ├── data/dbms_question_bank.csv       1,793 DBMS questions + ideal answers + keywords
│   ├── models/flan_t5_smartprep_model/   your LoRA adapter (see Section 7!)
│   ├── training/train_flan_t5_dbms.ipynb Colab notebook to (re)train the model
│   ├── training/smartprep_dbms_dataset.zip the DBMS dataset used for training
│   └── prompts.json             prompt format used with the fine-tuned model
├── context/                     architecture, build plan, progress tracker
└── USER_GUIDE.md                this file
```

How the three parts talk to each other:

```
Browser (React)  ──REST──►  Express API  ──►  MongoDB
      │                          │
      │ voice (VAPI SDK)         └──REST──►  Model service (FastAPI, Python)
      ▼                                        • DBMS question bank (1,793 questions)
  VAPI cloud (STT → GPT-4o → TTS)              • fine-tuned FLAN-T5 Base + LoRA
                                               • scoring engine (NLTK keywords, TF-IDF relevance, fluency)
```

---

## 2. Requirements

| Tool | Version | Used by |
|---|---|---|
| Node.js | 18 or newer (20/22 recommended) | frontend, backend |
| MongoDB | local MongoDB Community Server **or** a MongoDB Atlas cluster | backend |
| Python | **3.10 or newer** | model service |
| VAPI account | public key (frontend) | live voice interview |
| Gemini API key | optional | Gemini code review in the coding workspace |
| Disk / RAM | ~3 GB free disk, 4 GB+ RAM | FLAN-T5 Base download + inference |

---

## 3. First-time setup

Run these once. The commands are shown for **Windows PowerShell**; on macOS/Linux use `source .venv/bin/activate` instead of `.venv\Scripts\activate`.

### 3.1 Backend (Express API)

```powershell
cd interview-buddy-backend
npm install
copy .env.example .env      # only if you don't already have a .env
```

Edit `interview-buddy-backend/.env`:

| Variable | Example | Required |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/smartprep` or your Atlas `mongodb+srv://...` | yes |
| `JWT_SECRET` | any long random string | yes |
| `CLIENT_ORIGIN` | `http://localhost:5173` | yes |
| `MODEL_SERVICE_URL` | `http://localhost:8000` | **new** — model service address |
| `MODEL_SERVICE_TIMEOUT_MS` | `60000` | new, optional |
| `GEMINI_API_KEY` | `AQ...` | optional — enables Gemini code review |
| `GOOGLE_*`, `GITHUB_*` | OAuth credentials | optional (OAuth login) |

> Your existing `.env` already had MongoDB/JWT/OAuth values. I only **added** `MODEL_SERVICE_URL`, `MODEL_SERVICE_TIMEOUT_MS` and `GEMINI_MODEL` at the bottom.

### 3.2 Frontend (React)

```powershell
cd interview-buddy-frontend
npm install
copy .env.example .env      # only if you don't already have a .env
```

`interview-buddy-frontend/.env`:

```
VITE_API_URL=http://localhost:5000/api
VITE_VAPI_PUBLIC_KEY=your_vapi_public_key
```

### 3.3 Model service (Python)

```powershell
cd smartprep-model-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt           # core service (small, required)
pip install -r requirements-model.txt     # PyTorch + Transformers + PEFT (large, needed for FLAN-T5)
```

If you have an NVIDIA GPU, install the CUDA build of PyTorch first (see pytorch.org), then run the two commands above. CPU works fine for a demo (about 1–2 seconds per scored answer).

Optional settings: copy `.env.example` to `.env` in this folder.

| Variable | Default | Meaning |
|---|---|---|
| `MODEL_ENABLED` | `true` | `false` = don't load FLAN-T5 (dataset scoring only, starts instantly) |
| `BASE_MODEL` | `google/flan-t5-base` | base model downloaded from Hugging Face on first run (~1 GB) |
| `ADAPTER_DIR` | `models/flan_t5_smartprep_model` | your LoRA adapter folder |
| `MODEL_DEVICE` | `auto` | `auto`, `cpu` or `cuda` |
| `QUESTION_SOURCE` | `bank` | `bank` = questions from the DBMS dataset; `model` = FLAN-T5 writes the question text |

---

## 4. Running the project (every time)

Open **three terminals**, start them in this order:

**Terminal 1 — model service**
```powershell
cd smartprep-model-service
.venv\Scripts\activate
uvicorn app.main:app --port 8000
```
Check: open <http://localhost:8000/health>. You should see `"questionBank": 1793` and a `model.state` of `loading` → `loaded` (or `failed` with a reason — the service still works, see Section 7). Interactive API docs: <http://localhost:8000/docs>.

**Terminal 2 — backend**
```powershell
cd interview-buddy-backend
npm run dev
```
Check: <http://localhost:5000/api/health> → `db: "connected"` and `modelService.status: "up"`.

**Terminal 3 — frontend**
```powershell
cd interview-buddy-frontend
npm run dev
```
Open <http://localhost:5173>.

> Make sure MongoDB is running first (Windows: `Get-Service MongoDB` should say *Running*; start it with `net start MongoDB` as administrator), or point `MONGODB_URI` at Atlas.

---

## 5. Using the app

1. **Register / log in** (email + password, or Google/GitHub if OAuth is configured).
2. **Profile** — fill in academic background, target roles and preferred domains.
3. **New Interview** → choose:
   1. **Interview type** — HR/Behavioral, Python, System Design, Web Development or **Database (DBMS)** *(marked "Fine-tuned model")*
   2. **Persona** — Strict, Friendly or Technical
   3. **Difficulty** — Easy, Medium or Hard
4. **Begin Interview** — allow microphone access. The AI speaks, you answer out loud, and the live transcript fills in.
   - For **Database**, the banner shows the 5 questions' topics chosen by the model service; the interviewer asks exactly those questions (plus at most one follow-up each).
   - Open **Coding Workspace** if you are asked to write code or SQL: pick a language, write your code in the highlighted editor, **Submit Code**. The review appears in the panel and the interviewer comments on it out loud.
5. **End Interview** (or let the 10-minute limit end it) → **View Report Card**:
   - overall score gauge, relevance / keyword / fluency bars,
   - areas to improve and strengths,
   - per-question breakdown with your answer, feedback, covered/missing key points and the **reference answer** (Database subject),
   - **Replay** and **Re-score** buttons.
6. **Replay** — plays the interview back. With a recording (captured automatically about a minute after the call), you hear the audio; otherwise the transcript plays on its own timeline. The line being spoken is highlighted; click any line to jump to it; change speed (1×–2×); keyboard: Space = play/pause, ← / → = 5 seconds.
7. **History** (top menu) — every session, filterable by interview type and status, newest or oldest first, 10 per page. Each row opens the Report or Replay; the bin icon deletes a session (asks you to confirm).
8. **Dashboard** — sessions, average / best score, improvement (your last 3 sessions vs your first 3), day streak, minutes practised, this week; a **score trend** chart (filter by type, switch to sub-scores, click a point to open that report); **progress by subject**; **weekly activity**; and **what to practise next** (weak areas that keep recurring).

---

## 6. How the Database subject works (the integration)

```
InterviewSetup (type = database, difficulty = hard)
   → POST /api/interviews
      → interview.service.createSession
         → subjectModel.service.planQuestions ─► POST http://localhost:8000/questions
                                                  (5 topic-balanced questions from the 1,793-question DBMS bank)
         → session saved with questionPlan + questionSource = "subject-model"
Interview page
   → VAPI assistant prompt is built from the question plan (asks those questions in order)
   → transcript (with answer timings) saved when the call ends
   → POST /api/interviews/:id/end → scoring starts in the background
Scoring
   → scoring.service.generateReport ─► POST http://localhost:8000/score
        for each answer:
          • match the spoken question back to the bank question (TF-IDF, planned questions preferred)
          • keywordScore   = NLTK-stemmed coverage of the reference keywords
          • relevanceScore = TF-IDF cosine similarity to the ideal answer
          • fluencyScore   = pace (words/min), filler words, answer length
          • modelScore     = grade from the fine-tuned FLAN-T5 (when loaded)
        overall = 80 % content (relevance + keywords, averaged 50/50 with the model grade when available) + 20 % fluency
   → ReportCard saved → GET /api/reports/:sessionId
```

**Routing rule (architecture invariant):** only types listed in `SUBJECT_MODEL_TYPES` (backend `src/constants/index.js`, frontend `src/config/constants.js`) use the model service for questions. All other types stay adaptive GPT-4o interviews via VAPI. All types use the model service's scoring engine for the report.

**Nothing breaks if the model service is down:** Database interviews fall back to an adaptive GPT-4o interview, and reports are scored by the built-in JavaScript scorer (the report shows "Basic scorer (model service offline)"). If FLAN-T5 fails to load, the service still plans questions and scores with the dataset engine.

---

## 7. The fine-tuned model

The model service loads the merged fine-tuned FLAN-T5 from `smart_prep_Model/` (`config.json`, `model.safetensors`, tokenizer files). The earlier problem with an untrained LoRA adapter was resolved on 2026-10-01 — no retraining is needed.

- Check it: <http://localhost:8000/health> → `"model": {"state": "loaded"}` (it shows `loading` for the first minute after start).
- Reports for Database interviews show **"Fine-tuned model used"** and a **"Fine-tuned model grade: x/10"** line per question.
- For deployment the weights are uploaded to a Hugging Face model repo and the service loads them with `MODEL_REPO` (see `DEPLOYMENT.md` §2).
- Prompt formats are in `smartprep-model-service/prompts.json` and must match the training format. Test prompts at <http://localhost:8000/docs> → `POST /generate`.

---

## 8. API reference (new and changed endpoints)

Backend (all under `/api`, JWT required except health):

| Method & path | Purpose |
|---|---|
| `GET /health` | now also reports `modelService` status |
| `GET /interviews` | **new** — list my sessions (newest first) with report scores |
| `POST /interviews` | body now accepts `difficulty` (`easy`/`medium`/`hard`); Database sessions get a `questionPlan` |
| `GET /interviews/:id` | now also returns `codeSubmissions` |
| `POST /interviews/:id/transcript` | entries accept optional `durationSec` |
| `POST /interviews/:id/end` | now triggers report generation in the background |
| `POST /interviews/:id/code` | **new** — submit code `{ code, language, question? }` → review |
| `GET /reports/:sessionId` | **new** — report card (generated on demand if missing) |
| `POST /reports/:sessionId/regenerate` | **new** — re-score a session |
| `GET /interviews?type=&status=&sort=&page=&limit=` | **100%** — filters + pagination; returns `{ sessions, total, page, pages }` |
| `DELETE /interviews/:id` | **100%** — delete a session with its transcript, report and code |
| `GET /interviews/:id/replay` | **100%** — replay timeline `{ source, recordingUrl, durationSec, turns[] }` |
| `POST /interviews/:id/transcript` | **100%** — also accepts `turns[]` (speaker timings) and `durationSec` (call length) |
| `GET /progress` | **100%** — dashboard analytics (totals, timeline, per type, activity, weak areas) |

Model service (`http://localhost:8000`): `GET /health`, `GET /topics`, `POST /questions`, `POST /score`, `POST /generate` (see `/docs`). When `API_KEY` is set, all but `/health` need the `X-API-Key` header.

Database changes (Mongoose, backward compatible — old documents still load):
- `InterviewSession`: `+difficulty`, `+questionPlan[]`, `+questionSource`
- `Transcript`: `+durationSec`
- `ReportCard`: `+strengths`, `+engine`, `+modelUsed`, timestamps; `perQuestion` gained `answer`, `topic`, `overall`, `modelScore`, `idealAnswer`, `coveredKeywords`, `missingKeywords`
- `CodeSubmission`: `+question`, `+score`, `+reviewer`
- Interview type enum: `+database`
- **100%:** `InterviewSession` `+replay { source, recordingUrl, durationSec, turns[], capturedAt }`

---

## 9. 60% milestone — what was built

| # | Feature (build plan) | Status |
|---|---|---|
| 10 | Dynamic questioning: difficulty levels, persona tone, question plan injected into the VAPI prompt, adaptive follow-ups, interruption handling instructions | ✅ done |
| 11 | Subject model + FastAPI routing — **Database (DBMS)** subject on fine-tuned FLAN-T5, graceful fallback | ✅ done |
| 12 | Live coding workspace — editor panel, 4 languages, GPT-4o review (or offline check), saved as `CodeSubmission` | ✅ done |
| 13 | Analytics & scoring engine — NLTK keyword coverage, TF-IDF relevance vs ideal answer, fluency (pace + fillers), composite → `ReportCard` | ✅ done |
| 14 | Report Card UI (gauge, bars, per-question breakdown, weak areas) + Dashboard v1 (stats, per-subject progress, session list) | ✅ done |

**What I tested:** model service endpoints and scoring (calibrated on the DBMS test split: 100 % question matching, 0.95 correlation with the dataset scores); FLAN-T5 adapter loading on a FLAN-T5-Base-shaped model with your real adapter; the full Colab notebook (smoke run); backend services with the model service up and down; request validation and auth; frontend `lint` + production `build`; every new page rendered in a headless browser at desktop and mobile width with no console errors.

**What I could not test here** (no MongoDB server, microphone, VAPI key or Hugging Face access in my environment) — please run this checklist on your machine:

- [ ] `/api/health` shows `db: connected` and `modelService: up`
- [ ] Register → create a **Database / Medium** interview → banner shows 5 topics
- [ ] Begin Interview → AI reads question 1 aloud → answer → transcript fills in
- [ ] End → View Report Card → scores and per-question feedback appear
- [ ] Dashboard shows the session with its score
- [ ] Coding Workspace → submit code → review appears
- [ ] Stop the model service → new Database interview still starts (GPT-4o) and the report says "Basic scorer"
- [ ] `/health` model state `loaded` → report shows "Fine-tuned model used"

---

## 9b. 100% milestone — what was built

| # | Feature | Status |
|---|---|---|
| 15 | Progress tracking (score trend chart, per-subject trends, weekly activity, streak, improvement, recurring weak areas), **History** page (filters, pagination, delete) and **Replay** (recording + synchronised transcript) | ✅ done |
| 16 | Flutter mobile app (optional) | ⏸ deferred — the website is finished first |
| 17 | 57 automated tests + GitHub Actions CI, production hardening (rate limiting, CORS, security headers, model-service API key), deployment setup (`DEPLOYMENT.md`, Vercel / Render / Atlas / Hugging Face, Docker), final report chapters 5–7 | ✅ done |
| — | Leftovers from 60%: syntax-highlighted code editor, spoken code-review feedback | ✅ done |

**Run the tests:** `cd interview-buddy-backend && npm test` (needs MongoDB running; uses a separate `smartprep_test` database) and `cd interview-buddy-frontend && npm run lint && npm test && npm run build`.

**Please check on your machine:**
- [ ] Hold a short new interview → open **Replay** about a minute later → it says *Audio replay* and the highlighted line follows the voice
- [ ] Submit code during a live interview → the interviewer mentions the review out loud
- [ ] Dashboard charts and History match your sessions
- [ ] Deploy with `DEPLOYMENT.md` and run its smoke test (§7)

---

## 9c. Android app

The Android app (`smartprep-mobile/`) has every website feature, including the live voice interview, and uses the same account and data.

1. Start the backend (`start-dev.bat`).
2. Phone on the same Wi-Fi as the PC, USB debugging on, connected by USB.
3. `.\run-mobile.ps1` from the project folder (or VS Code task *SmartPrep: mobile app (phone)*); `.\run-mobile.ps1 -Release` builds an installable APK.
4. Log in with email + password. If the PC's IP changes, use the **server icon** on the login screen.

Details: `smartprep-mobile/README.md`.

---

## 10. Known limitations

1. **Android only** — no iOS build (needs a Mac). Google/GitHub sign-in on the phone needs the deployed HTTPS backend.
2. **Not deployed yet** — everything needed is in `DEPLOYMENT.md`, but it needs your own Vercel / Render / MongoDB Atlas / Hugging Face accounts.
3. **Audio replay depends on VAPI's recording storage.** The backend copies each call's recording link and exact timestamps within a minute. On the current VAPI account the recordings are written to a **private Cloudflare R2 bucket**, so the links return HTTP 400 and replay falls back to the timestamped text timeline. To get audio, make the bucket publicly readable (or give it a public custom domain) or remove the custom storage provider in the VAPI dashboard. Sessions from before replay existed replay with estimated timings.
4. **Non-Database subjects have no reference answers** — they are graded by Gemini (key points + relevance + grade); without Gemini they fall back to heuristic scoring.
5. **Fluency pace is an estimate** from transcript timing (it includes thinking pauses).
6. **Scores are calibrated on a synthetic dataset**; validating with real candidates' answers would strengthen them.
7. **Code is reviewed, not executed** (sandboxed execution was out of scope).
8. Free hosting tiers sleep when idle (first request after a pause is slow) — open the site a minute before a demo.

---

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| `/health` model `state: failed`, `No module named 'torch'` | `pip install -r requirements-model.txt` inside the venv |
| `failed` with a download / connection error | first run needs internet to download `google/flan-t5-base` (~1 GB) |
| `failed` with a PEFT/LoRA config error | `pip install -U peft transformers` |
| Model loads but reports never show "Fine-tuned model used" | the model's output doesn't match the expected format — make `prompts.json` match your training prompt, test with `POST /generate` |
| Backend health `modelService: down` | start the model service; check `MODEL_SERVICE_URL` in backend `.env` |
| Report says "Basic scorer (model service offline)" | model service was down when the interview ended → start it and click **Re-score** |
| Backend crashes: `Missing required environment variable(s)` | fill `MONGODB_URI` and `JWT_SECRET` in backend `.env` |
| `MongooseServerSelectionError` | MongoDB not running / Atlas IP not whitelisted |
| Blank interview / "Vapi is not a constructor" | run `npm install` again in the frontend; keep `src/lib/vapi.js` as is |
| Interview ends after 2 minutes | `INTERVIEW_MAX_DURATION_SECONDS` in `src/config/assistantConfig.js` (now 600 s = 10 min; lower it while testing to save VAPI credits) |
| `npm run build` fails with a native binding error after copying `node_modules` between machines | delete `node_modules` and run `npm install` again |

> **Security:** your `.env` files (OAuth secrets, VAPI key) are included in this zip because they were in the one you sent. Don't share this zip publicly, and never commit `.env` to git.
