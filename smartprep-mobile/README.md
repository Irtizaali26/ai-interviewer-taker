# SmartPrep — Android app

The SmartPrep mobile app (Flutter, Android). It has the same features as the website and talks to the **same Express API and MongoDB database**, so an interview done on the phone shows up on the website and vice versa.

| Screen | What it does |
|---|---|
| Login / Register | Email + password (same validation as the website), Google / GitHub sign-in, **Server settings** to point the app at your PC |
| Dashboard | Stats, interactive score-trend chart (filter by type, sub-scores, tap a point → report), progress by subject, weekly activity, what to practise next, recent sessions |
| New Interview | Type → persona → difficulty, then Start |
| Interview | **Live voice interview** (VAPI), animated voice orb, timer, mute / speaker / end, live transcript, syntax-highlighted coding workspace with spoken code-review feedback |
| Report Card | Score gauge, sub-score bars, scoring engine, weak areas & strengths, question-by-question breakdown with key points and reference answers, re-score |
| History | Filters (type, status), newest/oldest, infinite scroll, pull to refresh, delete with confirmation |
| Replay | Call recording (or text timeline) with the transcript highlighted in sync, seekable timeline, ±10 s, 1–2× speed, tap a line to jump |
| Profile | Academic background, target roles, preferred domains; theme (light / dark / system) and log out from the avatar menu |

## Run it

The backend must be running first (`start-dev.bat` in the project folder).

**On your phone (recommended)**
1. Enable *Developer options → USB debugging* on the phone and connect it with USB (or pair over Wi-Fi with `adb pair`).
2. Phone and PC on the **same Wi-Fi**.
3. From the project folder: `.\run-mobile.ps1` — it detects the PC's Wi-Fi IP and reads the VAPI key from `interview-buddy-frontend/.env`.
   (VS Code: *Terminal → Run Task → SmartPrep: mobile app (phone)*.)
4. If Windows asks, allow **Node.js** through the firewall (private networks).

**On the emulator**: `.\run-mobile.ps1 -Emulator` (uses `10.0.2.2`, the emulator's address for your PC).

**Installable APK**: `.\run-mobile.ps1 -Release` → `build/app/outputs/flutter-apk/app-release.apk`. Copy it to the phone and install (allow "install unknown apps").

If the PC's IP changes, you don't need to rebuild: on the login screen tap the **server icon** (top right), enter e.g. `192.168.1.9:5000`, **Test connection**, **Save**.

## Notes

- **Google / GitHub sign-in on a phone** needs the deployed (HTTPS) backend: Google only allows `localhost` as an http callback, and the phone's "localhost" is the phone. With the local backend, use email + password. After deployment, set the server to the Render URL — the backend returns to the app via `smartprep://oauth`.
- **Voice** needs the VAPI public key at build time (`--dart-define=VAPI_PUBLIC_KEY=...`, done for you by `run-mobile.ps1`) and microphone permission (asked on the first interview). The app uses the speakerphone by default; switch to the earpiece during a call if you prefer.
- **Replay audio** appears about a minute after a call ends (the backend copies the recording from VAPI).

## Structure

```
lib/
├── main.dart                     app entry (Riverpod + theme + router)
├── core/
│   ├── api/                      dio client (JWT, envelope unwrapping, errors), JSON helpers
│   ├── config/                   env (--dart-define), constants (mirror the website), icons
│   ├── router/                   go_router routes, auth redirects, bottom navigation
│   ├── storage/                  secure token storage, settings (server URL, theme)
│   ├── theme/                    colours converted from the website's tokens, Material 3 theme
│   ├── utils/                    formatting
│   ├── widgets/                  cards, score bar/gauge, pills, empty/error/loading states, top bar
│   └── providers.dart            app-wide providers
└── features/
    ├── auth/                     login, register, splash, OAuth, server settings
    ├── dashboard/                progress models, charts, dashboard screen
    ├── interview/                session models + API, voice client, prompt builder, live controller, setup + interview screens, coding panel
    ├── report/                   report models + screen
    ├── history/                  paged history controller + screen, session tile
    ├── replay/                   replay math + player screen
    └── profile/                  profile API + screen
```

Each feature follows **data → providers → screens / widgets**; screens never call HTTP directly (same rule as the website's `src/api/` layer).

## Tests

```bash
flutter analyze
flutter test        # unit tests (logic, API client, models) + full-app widget flows against a fake backend
```
