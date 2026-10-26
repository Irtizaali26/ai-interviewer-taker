# Deploying SmartPrep

SmartPrep is four pieces. This guide puts each one on a free-tier host that suits it:

| Piece | Folder | Host | Why this host |
|---|---|---|---|
| Web app (React SPA) | `interview-buddy-frontend/` | **Vercel** | Static site + CDN; SPA rewrites in `vercel.json` |
| API (Express) | `interview-buddy-backend/` | **Render** | Runs Node; Blueprint in `render.yaml` |
| Database | — | **MongoDB Atlas** | Managed MongoDB, free M0 cluster |
| Model service (FastAPI + fine-tuned FLAN-T5) | `smartprep-model-service/` | **Hugging Face Docker Space** | The model needs ~2 GB RAM; Spaces give 16 GB CPU for free |

Third-party keys you already use locally: **VAPI** (public + private), **Gemini**, **Google/GitHub OAuth**.

Do the steps in order — each one produces a URL the next one needs. Throughout, replace:
- `API_URL` → your Render URL, e.g. `https://smartprep-api.onrender.com`
- `WEB_URL` → your Vercel URL, e.g. `https://smartprep.vercel.app`
- `MODEL_URL` → your Space URL, e.g. `https://your-name-smartprep-model.hf.space`

> **Before you start:** run every test locally (`npm test` in `interview-buddy-backend` and `interview-buddy-frontend`) and push the project to a GitHub repository. Vercel and Render deploy from GitHub; the CI workflow (`.github/workflows/ci.yml`) then tests every push.

---

## 1. MongoDB Atlas

1. Create a free account at <https://cloud.mongodb.com> → **Build a Database** → **M0 (Free)** → pick a region near your users.
2. **Database Access** → add a database user (username + generated password). Save the password.
3. **Network Access** → **Add IP Address** → `0.0.0.0/0` (Render's free tier has no fixed IP).
4. **Connect** → **Drivers** → copy the connection string and put the database name in it:
   ```
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/smartprep?retryWrites=true&w=majority
   ```
   This is `MONGODB_URI`.

> Moving your local data (optional): `mongodump --uri="mongodb://localhost:27017/smart-interview-buddy" --out=dump` then `mongorestore --uri="<atlas uri>" --nsFrom="smart-interview-buddy.*" --nsTo="smartprep.*" dump`.

---

## 2. Model service → Hugging Face

The ~1 GB weights in `smart_prep_Model/` are not in git, so they go to a Hugging Face **model repo**, and the **Space** (the running service) downloads them at startup.

### 2a. Upload the fine-tuned model

```bash
pip install -U "huggingface_hub[cli]"
huggingface-cli login                       # paste a token with "write" access
huggingface-cli repo create smartprep-flan-t5-dbms --type model --private
huggingface-cli upload your-name/smartprep-flan-t5-dbms ./smart_prep_Model . \
  --include "config.json" "generation_config.json" "model.safetensors" "tokenizer.json" "tokenizer_config.json"
```

### 2b. Create the Space

1. <https://huggingface.co/new-space> → name `smartprep-model` → **SDK: Docker** → **Blank** → hardware **CPU basic (free)**.
2. Push the service code to the Space (it is a git repo):
   ```bash
   git clone https://huggingface.co/spaces/your-name/smartprep-model hf-space
   cp -r smartprep-model-service/{app,data,prompts.json,requirements.txt,Dockerfile,.dockerignore} hf-space/
   ```
   Add this header at the **top** of `hf-space/README.md` (Spaces read it):
   ```yaml
   ---
   title: SmartPrep Model Service
   sdk: docker
   app_port: 7860
   ---
   ```
   Then `cd hf-space && git add . && git commit -m "SmartPrep model service" && git push`.
3. Space **Settings → Variables and secrets**:

| Name | Type | Value |
|---|---|---|
| `MODEL_REPO` | variable | `your-name/smartprep-flan-t5-dbms` |
| `HF_TOKEN` | secret | a **read** token (needed because the model repo is private) |
| `API_KEY` | secret | a long random string, e.g. output of `openssl rand -hex 32` — also used as the backend's `MODEL_SERVICE_API_KEY` |
| `QUESTION_SOURCE` | variable | `bank` |

4. Wait for the build, then open `MODEL_URL/health`. Expect `"questionBank": 1793` and, after a minute, `"model": {"state": "loaded"}`.
5. Check the key works: `curl -H "X-API-Key: <API_KEY>" MODEL_URL/topics` → JSON; without the header → `401`.

> Free Spaces sleep after ~48 h without traffic; the first request then takes a minute while it wakes. The API falls back to GPT-4o questions and the built-in scorer meanwhile, so nothing breaks.

---

## 3. API → Render

1. <https://dashboard.render.com> → **New** → **Blueprint** → connect the GitHub repo. Render reads `render.yaml` and proposes the **smartprep-api** service.
2. Fill in the variables marked *sync: false* (`JWT_SECRET` is generated automatically):

| Variable | Value |
|---|---|
| `MONGODB_URI` | the Atlas string from step 1 |
| `CLIENT_ORIGIN` | `WEB_URL` (you'll know it after step 4 — put a placeholder now and update it). Several origins can be comma-separated; the first is where OAuth returns to. |
| `OAUTH_CALLBACK_URL` | `API_URL/api/auth` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from Google Cloud (step 5) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | from GitHub (step 5) |
| `VAPI_PRIVATE_KEY` | VAPI dashboard → API Keys → private key |
| `GEMINI_API_KEY` | Google AI Studio key |
| `MODEL_SERVICE_URL` | `MODEL_URL` |
| `MODEL_SERVICE_API_KEY` | the same value as the Space's `API_KEY` |

3. **Apply**. When it's live, open `API_URL/api/health`:
   ```json
   { "success": true, "data": { "status": "ok", "db": "connected", "modelService": { "status": "up", "model": "loaded", "questionBank": 1793 } } }
   ```

> Render's free instance sleeps after 15 minutes idle; the first request after that takes ~50 s. For a demo, open `/api/health` a minute beforehand (or use the $7 Starter plan).

---

## 4. Web app → Vercel

1. <https://vercel.com/new> → import the GitHub repo.
2. **Root Directory**: `interview-buddy-frontend` (Vercel detects Vite; `vercel.json` sets the rest).
3. **Environment Variables**:

| Variable | Value |
|---|---|
| `VITE_API_URL` | `API_URL/api` |
| `VITE_VAPI_PUBLIC_KEY` | VAPI dashboard → API Keys → **public** key |

4. **Deploy**. Note the production URL — that's `WEB_URL`.
5. Back in Render, set `CLIENT_ORIGIN` = `WEB_URL` (no trailing slash) and let it redeploy. Without this, the browser blocks every API call (CORS).

> `VITE_*` values are baked in at build time — after changing one, **redeploy** the web app.

---

## 5. OAuth redirect URLs

Login with Google/GitHub only works when each provider knows the production callback:

- **Google Cloud Console** → APIs & Services → Credentials → your OAuth client:
  - Authorized JavaScript origins: `WEB_URL`
  - Authorized redirect URIs: `API_URL/api/auth/google/callback` (keep the localhost one for development)
- **GitHub** → Settings → Developer settings → OAuth Apps (create a second app for production, since GitHub allows one callback per app):
  - Homepage URL: `WEB_URL`
  - Authorization callback URL: `API_URL/api/auth/github/callback`
  - Put this app's ID/secret into Render.

---

## 6. VAPI

Nothing to deploy — VAPI is a hosted service. Check in the VAPI dashboard:
- The **public** key is in Vercel, the **private** key in Render (never the other way round).
- If your VAPI account restricts allowed origins for the public key, add `WEB_URL`.
- Recordings are enabled by the app per call (`artifactPlan.recordingEnabled`). Your plan keeps call history for 14 days; the API copies each call's recording link and timestamps within a minute of the call ending, so replay keeps working after that window (set `VAPI_HISTORY_DAYS` in Render if your plan differs).

---

## 7. Smoke test the live site

1. Open `WEB_URL` → **Get Started** → register with email; log out; log in again; try **Continue with Google/GitHub**.
2. **Profile** → fill it in → the dashboard prompt disappears.
3. **New Interview** → *Database (DBMS)*, any persona, *Easy* → the setup shows 5 planned topics → **Begin Interview** → allow the microphone → answer two questions → **End Interview**.
4. **View Report Card** → scores appear (badge: *Fine-tuned model used*).
5. **Replay** → plays with the transcript highlighted (audio appears once VAPI has processed the recording — give it a minute).
6. **History** → filter by *Database*; **Dashboard** → the score trend shows the new point.
7. Repeat a short *HR* interview → report shows *AI-graded (Gemini)*.

If something fails, `API_URL/api/health` and Render's **Logs** tab are the first places to look.

---

## 8. Android app

After the API is live, build the app against it — no other changes are needed:

```powershell
.\run-mobile.ps1 -Release -ApiUrl https://smartprep-api.onrender.com/api
```

Install `smartprep-mobile/build/app/outputs/flutter-apk/app-release.apk` on the phone. Google/GitHub sign-in works on the phone once the API is on HTTPS: the backend sends the app back to `smartprep://oauth` (set `MOBILE_OAUTH_REDIRECT` only if you change the app's scheme).

## 9. Audio for session replay (optional)

Replay always works with the transcript timeline. For **audio**, VAPI's recording links must be publicly readable. If your VAPI account stores recordings in your own Cloudflare R2 bucket (URLs like `https://<account>.r2.cloudflarestorage.com/...`), either enable public access / a custom domain on that bucket, or remove the custom storage provider so VAPI uses its default storage. No code change is needed.

---

## Alternative: one machine with Docker

On any VPS with Docker (or locally), the whole stack runs from the project root:

```bash
cp interview-buddy-backend/.env.example interview-buddy-backend/.env   # fill in the keys
VITE_VAPI_PUBLIC_KEY=<public key> docker compose up --build -d
```

- Web: <http://localhost:8080> · API: <http://localhost:5000/api/health> · Model: <http://localhost:8000/health>
- MongoDB runs in a container with a persistent volume; the model weights are mounted from `./smart_prep_Model`.
- For a public server, put a reverse proxy with HTTPS (Caddy/nginx) in front, update `CLIENT_ORIGIN`, `OAUTH_CALLBACK_URL` and the web image's `VITE_API_URL` build arg, and add the URLs to the OAuth apps.

> The Docker files were written for this release but not built on the development machine (Docker isn't installed there); the Vercel/Render/Hugging Face path above is the primary, recommended deployment.

---

## Environment variable reference

**API (`interview-buddy-backend`)** — see `.env.example` for comments.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | Database connection |
| `JWT_SECRET` | yes | Signs login tokens |
| `JWT_EXPIRES_IN` | no (`7d`) | Token lifetime |
| `PORT` | no (`5000`; Render sets it) | Listen port |
| `NODE_ENV` | no | `production` enables proxy trust + combined logs |
| `CLIENT_ORIGIN` | yes in prod | Web app URL(s) for CORS + OAuth redirect |
| `OAUTH_CALLBACK_URL` | for OAuth | `API_URL/api/auth` |
| `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET` | for OAuth | Provider credentials |
| `VAPI_PRIVATE_KEY` | for audio replay | Copies recordings + timestamps |
| `VAPI_HISTORY_DAYS` | no (`14`) | VAPI plan's call-history window |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | recommended | Segmentation, grading, code review |
| `MODEL_SERVICE_URL`, `MODEL_SERVICE_API_KEY`, `MODEL_SERVICE_TIMEOUT_MS` | for the DBMS model | Model service location + shared secret |

**Web (`interview-buddy-frontend`)**: `VITE_API_URL`, `VITE_VAPI_PUBLIC_KEY`.

**Model service**: `MODEL_DIR` or `MODEL_REPO` (+ `HF_TOKEN` if private), `API_KEY`, `MODEL_DEVICE` (`auto`), `QUESTION_SOURCE` (`bank`), `MODEL_ENABLED` (`true`), `PORT` (`7860` in Docker).
