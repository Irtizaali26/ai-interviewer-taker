# Memory — Frontend UI/UX Redesign Pass + OAuth Routing Fix

Last updated: 2026-07-05

## What was built

Full visual redesign of every existing frontend page/component, driven by the `ui-ux-pro-max` skill, staying strictly within the existing shadcn/token system (no new colors, Inter font only, single blue `--primary` accent):

- **`src/index.css`** — added shared `@layer utilities`: `.bg-radial-glow` (primary-tinted radial gradient), `.bg-grid-fade` (unused so far, available for future hero backgrounds), `.animate-fade-in-up`, `.animate-ring-pulse`, `.animate-eq` (5-bar voice equalizer). All respect `prefers-reduced-motion`.
- **`src/components/ui/card.jsx`** — added `shadow-sm` (matches the spec already documented in `ui-tokens.md` but previously missing) + `transition-shadow`.
- **`src/components/ui/button-variants.js`** — default variant now has `shadow-sm hover:shadow-md`.
- **`src/components/layout/Navbar.jsx`** — sticky + `backdrop-blur-md`, brand mark (Sparkles icon chip), active nav item is now a filled pill (not underline, not just color — still complies with "no underline" rule), logged-out CTA changed from `/login` to `/register`, user dropdown now shows name/email.
- **`src/components/layout/AppShell.jsx`** — `min-h-dvh`, `flex-1` main, `overflow-x-hidden`.
- **`src/pages/Landing.jsx`** — full rebuild: hero with glow background + staggered fade-in, 4-feature grid, 3-step "how it works", final CTA card.
- **`src/components/auth/AuthLayout.jsx`** (new) — shared two-column layout (marketing column + form column) used by Login and Register.
- **`src/components/auth/LoginForm.jsx` / `RegisterForm.jsx`** — icon-prefixed inputs (Mail/Lock/User), password show/hide toggle.
- **`src/components/auth/OAuthButtons.jsx`** — added provider icons. **Important gotcha**: `lucide-react` (installed `1.23.0`) dropped brand/logo icons — importing `Github` from it throws `MISSING_EXPORT` at Vite build time (caused a blank white screen in dev too). Fixed by hand-rolling inline SVGs (`GoogleIcon`, `GithubIcon`) instead of importing brand icons from lucide. **Any future brand/logo icon must use an inline SVG, never a lucide import.**
- **`src/pages/Login.jsx` / `Register.jsx` / `OAuthCallback.jsx`** — wrapped in `AuthLayout`; OAuthCallback got a proper spinner/error icon treatment.
- **`src/pages/Dashboard.jsx`** — welcome hero card (`bg-radial-glow`, personalized greeting, primary CTA), stat tiles row (honest `—` placeholders, not fabricated `0`s — real session analytics don't exist until the 60% milestone), Recent Sessions empty state.
- **`src/pages/Profile.jsx`** — two-column layout: sticky identity card (avatar initials, name/email, profile-complete badge) + form card.
- **`src/components/profile/ProfileForm.jsx`** — swapped raw `×` for `<X>` icon, added `<Check>` icon to selected domain chips.
- **`src/config/interviewMeta.js`** (new) — shared `TYPE_ICONS`/`TYPE_DESCRIPTIONS`/`PERSONA_ICONS`/`PERSONA_TOKEN` maps so InterviewSetup and Interview never drift on which icon/color represents a given type/persona.
- **`src/pages/InterviewSetup.jsx`** — icon chips per type/persona card, one-line descriptions on type cards (parity with persona cards), a numbered step indicator (1 Type → 2 Persona), sticky bottom action bar now shows live selection as icon badges instead of plain text.
- **`src/pages/Interview.jsx`** — header now shows type/persona icon chips (matching InterviewSetup's icon language); voice orb gained a 5-bar CSS equalizer during `speaking` (replacing the static Mic icon in that state) plus two staggered `animate-ring-pulse` halo rings; live transcript re-rendered as chat bubbles (assistant left/muted, candidate right/primary-tinted) with a CSS `mask-image` top-scroll-fade and auto-scroll-to-bottom on new entries.
- **`src/pages/Report.jsx`** — minor polish (icon + card) to match the new visual language; still a stub (scoring engine is 60% milestone).
- **`context/ui-registry.md`** — every changed/new component and page entry rewritten to match current implementation (Navbar, AppShell, Landing, LoginForm/RegisterForm, OAuthButtons, Login/Register, OAuthCallback, ProfileForm, Profile, Dashboard, Interview, InterviewSetup) plus new entries for `interviewMeta.js`, the global visual-polish utilities, Card/Button base-primitive elevation, and `AuthLayout`.

**Separately, a backend bugfix** (unrelated to the UI pass, requested mid-session): `interview-buddy-backend/src/routes/auth.routes.js` was missing the OAuth **start** route — only `GET /:provider/callback` was registered, never `GET /:provider`, even though `authController.oauthStart` was already fully implemented. This caused `GET /api/auth/google` and `GET /api/auth/github` to 404. Fixed by adding `router.get("/:provider", authController.oauthStart)`. The user has since populated real Google/GitHub OAuth credentials in `interview-buddy-backend/.env` (not reproduced here — treat as configured, not blank).

## Decisions made

- **Design language**: "Soft UI Evolution" / dimensional-layering influence (soft shadows, elevation, glow) adapted to the project's existing blue-primary + Inter token system — no new brand colors were introduced, per `ui-tokens.md`'s hard rule. Confirmed via the `ui-ux-pro-max` skill's `--design-system` search, then deliberately did not adopt its suggested purple palette/Plus Jakarta Sans (would have violated project invariants).
- **No new npm dependencies** — all motion/effects built with Tailwind v4 utilities + hand-written CSS keyframes in `index.css` (no framer-motion, since it isn't in the approved dependency list in `code-standards.md`).
- **Dashboard stat tiles show `—` not `0`** — deliberately avoids implying real zero-session data exists; swap for real values once a sessions-list API ships (60% milestone), don't fabricate numbers before then.
- **Icon library is `lucide-react`, but never for brand/logo marks** — see the Github-icon gotcha above; use inline SVGs for OAuth provider marks.

## Problems solved

- **Blank white screen after adding `Github` from `lucide-react`** — the installed lucide-react version (`1.23.0`) no longer exports brand icons. Fixed by replacing with a hand-rolled inline SVG, same pattern already used for the Google mark.
- **OAuth buttons 404ing (`Route not found: GET /api/auth/google`/`/github`)** — the backend router never wired up the start route to the already-implemented `oauthStart` controller. One-line fix in `auth.routes.js`.

## Current state

- Frontend: `npm run lint` and `npm run build` both pass clean after all changes (verified twice — once after the initial redesign pass, once after the Interview/InterviewSetup follow-up pass).
- All 7 pages + shared layout/auth/profile components have been visually redesigned and are code-complete.
- `ui-registry.md` is fully up to date with the new patterns.
- Backend OAuth start-route fix is applied in code; **not yet confirmed working end-to-end** by the user — they had just added real Google/GitHub credentials to `.env` and were told to restart the backend (route registration happens at boot) and verify the registered redirect URIs match exactly in each provider's dashboard (`http://localhost:5000/api/auth/google/callback` and `.../github/callback`).
- No dev server was started/verified in-browser by the assistant this session (user is running their own); the user should still do a manual click-through pass of the redesigned pages before considering this fully signed off, per the project's "test in browser" standard for UI changes.
- Nothing has been committed to git yet this session (carried over from prior sessions — still true as of this memory).

## Next session starts with

1. Confirm with the user whether the OAuth round-trip (Google + GitHub) now works end-to-end after their credential setup + the routing fix + a backend restart.
2. Do a manual browser click-through of the redesigned pages (Landing → Register/Login → Dashboard → Profile → InterviewSetup → Interview) to catch any visual regressions the lint/build pass can't (per the project's UI-testing standard).
3. If the user wants further UI iteration, prior redesign notes for each page live in `context/ui-registry.md` under the matching page/component headings.
4. Otherwise, resume wherever `context/progress-tracker.md` says Feature 09 (VAPI Core) verification left off in prior sessions (live voice call end-to-end confirmation) — this memory does not track that thread further; check `progress-tracker.md` directly for its latest state.

## Open questions

- Whether the Google/GitHub OAuth redirect URIs are actually registered correctly in each provider's dashboard — this is provider-side config the assistant cannot verify directly.
- Whether the user wants the Report Card page (`Report.jsx`) built out further now, or left as the intentional 60%-milestone stub.
- Long-standing, still unresolved: nothing in the whole project has been committed to git yet; local MongoDB vs Atlas DNS issue (see prior progress-tracker notes).
