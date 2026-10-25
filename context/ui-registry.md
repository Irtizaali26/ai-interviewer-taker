# UI Registry

Living document. Updated after every component is built (usually via `/imprint`). Read this before building any new component — match an existing pattern exactly before inventing a new one.

---

## How to Use

Before building any component:

1. Check whether a similar component already exists here.
2. If yes — reuse it, or match its exact tokens and structure.
3. If no — build it following `ui-rules.md` and `ui-tokens.md`, then add it here.

After building any component — record its name, file path, the shadcn primitives it uses, and the exact token classes it relies on. Keep entries short and factual.

`/imprint` writes to this file automatically. If `AGENTS.md` already tells the agent to update `ui-registry.md` after every feature, check that it ran before running `/imprint` manually.

---

## Entry Template

```
### ComponentName
- Path: src/components/<area>/ComponentName.jsx
- Built on: shadcn <Card>, <Button>, <Badge>   (or "custom")
- Tokens: bg-card, border-border, text-foreground, bg-primary ...
- Notes: variants, states (loading/empty/error), where it's used
```

---

## Components

### Button
- Path: src/components/ui/button.jsx (variants in src/components/ui/button-variants.js)
- Built on: `@base-ui/react/button` primitive (shadcn `base-nova` style) — not Radix
- Tokens: bg-primary/text-primary-foreground (default), bg-secondary, bg-destructive/10+text-destructive, border-input+bg-background (outline), text-primary (link)
- Notes: variants `default|outline|secondary|ghost|destructive|link`; sizes `default|xs|sm|lg|icon|icon-xs|icon-sm|icon-lg`. Polymorphic via `render={<Element />}` prop (Base UI pattern), **not** `asChild`. e.g. `<Button render={<NavLink to="/login" />}>Get Started</Button>`.

### Card
- Path: src/components/ui/card.jsx
- Built on: custom (div-based, shadcn `base-nova` primitive)
- Tokens: bg-card, text-card-foreground, ring-foreground/10, rounded-xl
- Notes: subcomponents `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter`. Uses a `--card-spacing` CSS var (`data-size="sm"` shrinks it) instead of a fixed `p-6` — still resolves to the standard card padding rhythm from `ui-tokens.md`.

### Input
- Path: src/components/ui/input.jsx
- Built on: `@base-ui/react/input`
- Tokens: border-input, bg-transparent (dark: bg-input/30), placeholder:text-muted-foreground, focus-visible:ring-ring/50, aria-invalid:border-destructive
- Notes: h-8, rounded-lg. Pair with `<Label>`.

### Label
- Path: src/components/ui/label.jsx
- Built on: custom (`<label>`)
- Tokens: text-sm font-medium; no color override (inherits `text-foreground`)
- Notes: dims via `peer-disabled:opacity-50` / `group-data-[disabled=true]:opacity-50`.

### Badge
- Path: src/components/ui/badge.jsx (variants in src/components/ui/badge-variants.js)
- Built on: `@base-ui/react/use-render` polymorphic primitive
- Tokens: bg-primary/text-primary-foreground (default), bg-secondary, bg-destructive/10+text-destructive, border-border (outline)
- Notes: variants `default|secondary|destructive|outline|ghost|link`. Rounded pill (`rounded-4xl`). SmartPrep persona/status/score badges should use `text-persona-*` / `text-status-*` / `text-score-*` from `ui-tokens.md` via the `outline`/`ghost` variant or a custom className, not a new variant.

### DropdownMenu
- Path: src/components/ui/dropdown-menu.jsx
- Built on: `@base-ui/react/menu`
- Tokens: bg-popover/text-popover-foreground, ring-foreground/10, focus:bg-accent, destructive item: text-destructive+focus:bg-destructive/10
- Notes: used for the navbar user menu (`DropdownMenuItem variant="destructive"` for Logout).

### Skeleton
- Path: src/components/ui/skeleton.jsx
- Built on: custom (div + `animate-pulse`)
- Tokens: bg-muted, rounded-md
- Notes: use for loading states per `ui-rules.md` (content areas only, not buttons — those get an inline spinner).

### Navbar
- Path: src/components/layout/Navbar.jsx
- Built on: shadcn `<Button>`, `<DropdownMenu>` (+ `DropdownMenuLabel`/`DropdownMenuSeparator`) + `react-router-dom` `NavLink`, `lucide-react` (`Sparkles`/`LogOut`/`LayoutDashboard`/`Mic`/`User`/`ChevronDown`/`Menu`)
- Tokens: `sticky top-0 z-40 h-16 bg-nav-glass text-primary-foreground shadow-sm transition-shadow duration-200`, gaining `shadow-md` once `window.scrollY > 4` (local `scrolled` state + passive scroll listener). **The bar is a persistent deep-blue "chrome bar"** — `.bg-nav-glass` (see Global visual-polish utilities) is a `linear-gradient` built from `color-mix(in oklch, var(--primary) …%, black …%)`, i.e. the brand blue darkened toward black, not the neutral `.dark` background — so it reads as "our blue, deeper" rather than generic dark-mode gray. Because the bar is dark regardless of the app's light/dark toggle, **every text/icon/button class on it is `text-primary-foreground` (or an opacity step of it: `/70`, `/80`, `/85`) instead of the usual `text-foreground`/`text-muted-foreground`** — those neutral tokens would fail contrast against this bar. Brand mark is `size-7 rounded-lg bg-primary-foreground/15 text-primary-foreground ring-1 ring-primary-foreground/20` (a translucent white chip, since a `bg-primary` chip would nearly disappear into the now-blue bar). Active nav item is `bg-primary-foreground/15 text-primary-foreground shadow-sm`; inactive is `text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground` — background-color + a subtle lift, never an underline, per `ui-rules.md`.
- Notes: four items (Dashboard · New Interview · History · Profile, with `LayoutDashboard`/`Mic`/`History`/`User` icons) render as an icon+label pill nav at `md:` and up when authenticated. Below `md`, the inline nav is replaced by a `Menu`-icon `<DropdownMenu>` trigger (`size-9` circular) listing the same three items with icons. The user-menu trigger is a `size-8` **initials avatar** (`bg-primary-foreground/15 text-primary-foreground`, derived from `user.name`, falls back to a `User` icon) + a `ChevronDown`; trigger gets `data-popup-open:bg-primary-foreground/10 data-popup-open:ring-primary-foreground/20` for the open state. **Both `<DropdownMenuContent>` popups are deliberately left in the app's normal (light) popover tokens** (`bg-popover`/`text-popover-foreground`, unchanged) — a jet-black or forced-dark popup opening off a blue bar looked inconsistent; the blue chrome is scoped to the bar itself, not anything it opens. Logged-out state: a subordinate `variant="ghost"` "Log in" (`text-primary-foreground/85`) next to the primary `Get Started` CTA, which is inverted (`bg-primary-foreground! text-primary! hover:bg-primary-foreground/90!`, trailing-`!` Tailwind v4 important syntax) — a normal `bg-primary` button would blend into the equally-blue bar, so the CTA swaps to a light chip with blue text instead.
- Related: `.bg-nav-glass` utility (see Global visual-polish utilities). **Pattern for reuse**: any future "always-dark" or "always-blue" surface should follow this same approach — derive the surface color from an existing token via `color-mix`, then swap every descendant's neutral tokens (`text-foreground`, `text-muted-foreground`, `bg-accent`, etc.) for the appropriate `text-primary-foreground`/opacity-step equivalents; don't reach for the `.dark` class as a shortcut, since that pulls in the neutral gray/black dark-mode palette instead of a brand-colored one.

### AppShell
- Path: src/components/layout/AppShell.jsx
- Built on: custom (wraps `<Navbar>` + `<main>`)
- Tokens: `min-h-dvh` (not `min-h-screen`, avoids mobile viewport jump) flex column, `overflow-x-hidden`; bg-background, text-foreground, max-w-6xl mx-auto, px-4 sm:px-6, py-8, gap-6; `<main>` is `flex-1` so short pages still push a would-be footer to the bottom.
- Notes: used for both public pages (Landing/Login/Register, rendered directly) and protected pages (via `ProtectedRoute`). Do not duplicate the navbar/container per-page.

### ProtectedRoute
- Path: src/components/layout/ProtectedRoute.jsx
- Built on: custom (`react-router-dom` `<Outlet>` + `<Navigate>`), wraps children in `<AppShell>`
- Tokens: none (layout/logic only)
- Notes: redirects to `/login` when `useAuthStore.token` is absent. Renders `<AppShell><Outlet /></AppShell>` when authenticated — nested protected routes render inside the shared shell.

### Landing (page pattern)
- Path: src/pages/Landing.jsx
- Built on: shadcn `<Button>`, `<Card>/<CardHeader>/<CardTitle>/<CardDescription>`, `<Badge variant="outline">`, `lucide-react` (`ArrowRight`/`Mic`/`Brain`/`LineChart`/`MessageSquareText`/`CheckCircle2`)
- Tokens: full marketing page, four stacked `<section>`s. **Hero** — bleeds full-bleed via `-mx-4 -mt-8 sm:-mx-6` + `bg-radial-glow`, an outline pill badge, `text-4xl sm:text-5xl` heading with the `<span className="text-primary">` accent word, staggered `animate-fade-in-up` (via inline `animationDelay`) on heading/subtext/CTAs/trust-line. **Features** — `grid sm:grid-cols-2` of `<Card>`s, each with a `size-10 rounded-lg bg-primary/10 text-primary` icon chip. **How it works** — numbered (`text-primary` index) 3-column steps, no cards. **Final CTA** — a `bg-radial-glow` `<Card>` repeating the primary CTA.
- Notes: single primary CTA pattern (`Get Started` → `/register`) still holds — the hero also offers a `variant="ghost"` "Log In" as a clearly subordinate secondary action, not a second primary. `bg-radial-glow` is the shared glow utility (see Global visual-polish utilities) — reuse it for any other hero/marketing surface, never a hardcoded gradient.

### LoginForm / RegisterForm
- Path: src/components/auth/LoginForm.jsx, src/components/auth/RegisterForm.jsx
- Built on: shadcn `<Input>`, `<Label>`, `<Button>`, `lucide-react` (`Mail`/`Lock`/`User`/`Eye`/`EyeOff`)
- Tokens: form `flex flex-col gap-4`; each field group `flex flex-col gap-2`; inputs are wrapped in a `relative` div with a leading `pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground` icon and `pl-8` on the `<Input>`; password fields add a trailing show/hide toggle button (`absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground`, `pr-8` on the input) that swaps `type="password"`/`"text"`; inline error uses `role="alert"` + `text-xs text-destructive`.
- Notes: controlled inputs via local `useState` (no form lib). Submit button is full-width `<Button type="submit">`, disabled while in flight with its label swapped ("Logging in…" / "Creating account…") — never a dead/static disabled button. One error line below the fields (not per-field), sourced either from client-side validation (Register only, mirrors the backend zod rules: name ≥ 2, valid email, password ≥ 8) or the caught API error message. `onSuccess` callback (not internal navigation) lets the page decide where to redirect. The icon-prefixed input + password-toggle pattern here is the new baseline for any future field of the same kind — reuse rather than a bare `<Input>`.

### OAuthButtons
- Path: src/components/auth/OAuthButtons.jsx
- Built on: shadcn `<Button variant="outline">`; provider marks are inline SVGs (`GoogleIcon` — official 4-color mark; `GithubIcon` — single-path `currentColor` mark), **not** `lucide-react` — the installed `lucide-react` version dropped brand/logo icons (`Github` import throws `MISSING_EXPORT` at build time), so any future brand mark needs its own inline SVG rather than a lucide import.
- Tokens: `flex flex-col gap-2`; each button is `<Icon className="size-4" />` + label.
- Notes: one full-width outline button per provider (Google, GitHub), stacked vertically — never side-by-side. Triggers a full-page `window.location.assign(...)` redirect, **never** an axios call (this is the one deliberate exception to "no direct browser API calls outside api/"). Stashes the intended post-login path in `sessionStorage` (`OAUTH_REDIRECT_KEY`, exported from this file) before navigating away, since router state can't survive the redirect through the provider.

### Login / Register (page pattern)
- Path: src/pages/Login.jsx, src/pages/Register.jsx
- Built on: `<AuthLayout>` + shadcn `<Card>/<CardHeader>/<CardTitle>/<CardDescription>/<CardContent>` + the matching auth form + `<OAuthButtons>`
- Tokens: `CardContent` `flex flex-col gap-4`; OR-divider row `flex items-center gap-3 text-xs text-muted-foreground` with `h-px flex-1 bg-border` either side of the word "OR"; switch-mode line below the card `text-center text-sm text-muted-foreground` with a `text-primary font-medium hover:underline` link
- Notes: the card itself is still the narrow **`max-w-sm`** single-form shape — now nested inside `<AuthLayout>`'s right column instead of a bare `mx-auto max-w-sm` div, so a marketing column appears alongside it on `lg:` and up. Reuse this exact shape (AuthLayout + card + divider + OAuthButtons + switch-link) for any future single-form auth page (e.g. forgot-password, reset-password).

### OAuthCallback (page pattern)
- Path: src/pages/OAuthCallback.jsx
- Built on: custom — no shadcn primitives, purely a transient status/error screen; `lucide-react` (`Loader2`/`AlertCircle`)
- Tokens: `mx-auto max-w-sm flex-1 flex flex-col items-center justify-center gap-4 text-center` (centers vertically in the shell, not just horizontally); pending state is a `Loader2` spinner (`animate-spin text-primary`) + `text-sm text-muted-foreground`; error state is a `size-12 rounded-full bg-destructive/10 text-destructive` icon chip around `AlertCircle` + `text-sm text-destructive` + `text-sm font-medium text-primary hover:underline` recovery link
- Notes: intentionally has no `<Card>` wrapper — the content is too transient (a redirect handler, not a real page) to warrant one. Keeps the same `max-w-sm` width as Login/Register for visual continuity while the user is mid-flow.

### ProfileForm
- Path: src/components/profile/ProfileForm.jsx
- Built on: shadcn `<Input>`, `<Label>`, `<Button>`, `<Badge>`, `lucide-react` (`Check`/`X`)
- Tokens: form `flex flex-col gap-4`; field group `flex flex-col gap-2`; read-only email field uses `<Input disabled readOnly>` (no separate "read-only" visual treatment — relies on the shared `disabled:` input tokens)
- Notes: tag input pattern — text `<Input>` + outline `<Button>` ("Add") side by side (`flex gap-2`), Enter or `,` also adds; added tags render as `<Badge variant="secondary" className="gap-1">` with an inline `<X className="size-3" />` remove button (`text-muted-foreground hover:text-foreground`). Fixed multi-select pattern (preferred domains) is **not** built from `<Badge>`/`<Button>` — it's a custom toggle: `flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm`, selected = `border-primary ring-2 ring-ring bg-primary/10 text-foreground` + a leading `Check` icon, unselected = plain label (same selected/unselected token pair `InterviewSetup`'s type/persona cards and Interview's header chips reuse). One error line + full-width submit button, same as `LoginForm`/`RegisterForm` ("Saving…" while in flight).

### Profile (page pattern)
- Path: src/pages/Profile.jsx
- Built on: shadcn `<Card>/<CardHeader>/<CardTitle>/<CardDescription>/<CardContent>`, `<Badge variant="outline">`, `<Skeleton>` + `<ProfileForm>`, `lucide-react` (`CheckCircle2`)
- Tokens: two-column `grid grid-cols-1 lg:grid-cols-[minmax(0,260px)_1fr]` inside a `mx-auto max-w-3xl` wrapper — a left identity `<Card>` (`lg:sticky lg:top-24`, centered content: `size-16 rounded-full bg-primary/10 text-primary` initials avatar, name/email, an outline `<Badge>` reading "Profile complete" in `text-score-strong` or "Profile incomplete" in `text-muted-foreground`) beside the existing form `<Card>` on the right; loading state is still three `<Skeleton className="h-8 w-full" />` rows inside `CardContent`.
- Notes: this is a **new page-layout tier** — a sidebar-summary + main-content grid — distinct from the single-column `max-w-sm` (auth) and `max-w-6xl` (dashboard) tiers; reuse this `[minmax(0,260px)_1fr]` shape for any future page that pairs a compact identity/summary panel with a larger detail panel. Fetches on mount and passes the fetched user into `ProfileForm`; on save, calls `useAuthStore.setAuth(updatedUser, token)` so the store (and anything reading `isProfileComplete`, e.g. the Dashboard prompt) updates immediately without a reload. `key={user.updatedAt}` on `<ProfileForm>` forces a remount after save so local form state re-syncs from the server response.

### Dashboard (page pattern) — welcome hero + stat tiles + empty state
> **Superseded at 100%** — see "Dashboard v2 (progress)" below; the hero and profile nudge are unchanged, the placeholder tiles are now real data.
- Path: src/pages/Dashboard.jsx
- Built on: shadcn `<Card>/<CardHeader>/<CardTitle>/<CardDescription>/<CardAction>/<CardContent>`, `<Button>`, `lucide-react` (`ArrowRight`/`CalendarClock`/`Gauge`/`Mic`/`Sparkles`)
- Tokens: **welcome hero** — a `bg-radial-glow` `<Card>` with a `Sparkles` eyebrow line (`text-xs font-medium text-primary`), a personalized `CardTitle` (`Ready to practice, {firstName}?`), and the primary "Start New Interview" CTA as `<CardAction>`. **Complete-profile nudge** — unchanged conditional Card + CardAction pattern, gated on `useAuthStore` user's `isProfileComplete === false`, now with `variant="outline"` on its button (secondary next to the hero's primary CTA). **Stat tiles** — `grid sm:grid-cols-3` of small `<Card>`s, each `flex items-center gap-3` with a `size-9 rounded-lg bg-muted text-muted-foreground` icon chip and an em-dash placeholder value (`—`) + label underneath, since session analytics don't exist until the 60% milestone — deliberately honest placeholders, not fabricated numbers. **Recent Sessions empty state** — a `<Card>` containing a dashed-border (`border border-dashed border-border rounded-lg`) empty-state block: icon chip, muted message, outline CTA — the standard empty-state shape per `ui-rules.md` ("short muted line + CTA when there's a logical next action").
- Notes: this is the first page to use `.bg-radial-glow` outside Landing/Interview — reuse for any other "hero" card that should feel like the page's primary focal point. The stat tiles are intentionally placeholder-only (`—`) rather than `0` so they don't read as "zero sessions logged" (a real number) vs. "not tracked yet" (a dash) — keep that distinction if real data is wired in later; swap the dash for a real value per-tile as its data source ships, don't add fake numbers in the meantime.

### Interview (page pattern) — voice orb + live transcript
- Path: src/pages/Interview.jsx
- Built on: shadcn `<Card>/<CardContent>`, `<Badge variant="outline">`, `<Button>`, `<Skeleton>`, `lucide-react` (`Mic`/`MicOff`/`PhoneOff`/`Clock`/`ArrowLeft`), shared icon maps from `src/config/interviewMeta.js`
- Tokens: **header** — a `size-11 rounded-xl bg-primary/10 text-primary` icon chip (the session's `TYPE_ICONS` icon) next to the title; the persona line is prefixed with the matching `PERSONA_ICONS` icon tinted via `PERSONA_TOKEN[persona]` (`text-persona-strict|friendly|technical`) — same token map InterviewSetup uses, so a session always reads with the same type/persona identity it was created with. **Voice orb** — `flex h-24 w-24 items-center justify-center rounded-full border-4 shadow-sm transition-all duration-300`; speaking state `scale-105 border-primary bg-primary/10`, idle/listening state `border-border bg-muted`; two `animate-ring-pulse` rings (`absolute inset-0 rounded-full border-2 border-primary/40`, second one delayed `0.6s`) render only while the call is active, and only animate while `speaking` is true. While speaking, the `Mic` icon is swapped for a 5-bar CSS equalizer (`animate-eq`, staggered `animationDelay`) as a decorative "live audio" cue — always paired with the text status line below it, never the sole indicator of state, per `ui-rules.md`. Card background uses the shared `bg-radial-glow` utility (see Global notes). **Status badge** — same status-token pattern as before: `text-muted-foreground` (created), `text-status-progress` (in_progress), `text-status-completed` (completed), `text-status-interrupted` (interrupted), plus a small `size-1.5 rounded-full bg-current` dot before the label. **Live transcript panel** — now rendered as chat bubbles, not plain `<p>` lines: `flex max-h-96 flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-card p-4` with an inline `maskImage`/`WebkitMaskImage` linear-gradient so content fades in at the top edge on scroll; assistant bubbles are `justify-start` / `rounded-tl-sm bg-muted`, candidate bubbles are `justify-end` / `rounded-tr-sm bg-primary/10`, each bubble `animate-fade-in-up` on entry; a trailing empty `<div ref={transcriptEndRef}>` is scrolled into view (`scrollIntoView({ behavior: "smooth" })`) whenever a new entry arrives.
- Notes: page width stays the **`mx-auto max-w-2xl`** tier introduced here (content richer than a single form, not a full dashboard grid) — reuse for any future single-focus, moderately-rich page. The orb/controls live inside `<CardContent className="flex flex-col items-center gap-4 py-10">` — the centered-column card-content variant; reuse for any future single-focal-point card. The equalizer bars and mask-based scroll fade are the two new "premium" details introduced in this pass — reuse both for any other live/streaming surface (e.g. a future coding-workspace AI-feedback panel).

### InterviewSetup (page pattern) — selectable `<Card>` toggle + step indicator
- Path: src/pages/InterviewSetup.jsx
- Built on: shadcn `<Card>/<CardHeader>/<CardTitle>/<CardDescription>`, `<Badge variant="secondary">`, `<Button>`, shared icon maps from `src/config/interviewMeta.js`
- Tokens: selectable card = base `<Card>` + `cursor-pointer transition-all duration-200 ring-1 hover:-translate-y-0.5`; selected = `border-primary ring-2 ring-ring bg-primary/5 shadow-md` (same pair `ProfileForm`'s domain toggle and Interview's header chips draw from), unselected = `border-border ring-transparent hover:bg-muted/50 hover:shadow-md`; each card gets an icon chip (`size-9 rounded-lg`, `bg-primary text-primary-foreground` when selected else `bg-muted text-muted-foreground`; persona chips instead tint via `PERSONA_TOKEN` on a `bg-muted` chip) and a `CheckCircle2` that fades in (`animate-fade-in-up`) top-right when selected; grids `grid-cols-1 sm:grid-cols-2 md:grid-cols-4` (type, 4 options, now each with a one-line `TYPE_DESCRIPTIONS` description for parity with persona cards) and `sm:grid-cols-3` (persona, 3 options). **Step indicator** — a small inline row above the sections: two `size-6 rounded-full` circles (number → `Check` icon once done) connected by a `h-px w-8 bg-border` divider; states are `bg-muted text-muted-foreground` (pending), `bg-primary/10 text-primary ring-1 ring-primary` (active), `bg-primary text-primary-foreground` (done). **Sticky action bar** — `fixed` bottom bar on mobile (`bg-background/90 backdrop-blur-md`, becomes `sticky`/transparent at `sm:`) now shows the live selection as `<Badge variant="secondary">` pills with icons (one per chosen type/persona) instead of plain text, next to the Start button.
- Notes: this is the **card-based** variant of the fixed-choice toggle (vs. `ProfileForm`'s compact pill variant) — use this Card form whenever the choice needs a title + description line, and the pill form when options are short single-word labels with no description. Cards are `role="button" tabIndex={0}` with an `onKeyDown` Enter handler for keyboard selection since they're plain `<div>`-based, not a real button element. Start button disabled until both selections made, label swaps to "Starting…" while the create-session request is in flight — same in-flight-label convention as `LoginForm`/`ProfileForm`. The step-indicator pattern (numbered circle → check, connector line) is new this pass — reuse for any other short multi-step flow.

### interviewMeta (shared config, not a component)
- Path: src/config/interviewMeta.js
- Exports: `TYPE_ICONS`, `TYPE_DESCRIPTIONS`, `PERSONA_ICONS`, `PERSONA_TOKEN` — the interview-type icon (`Users`/`Code2`/`Network`/`Globe`) and persona icon + color-token (`Target`+`text-persona-strict`, `Smile`+`text-persona-friendly`, `Cpu`+`text-persona-technical`) maps, keyed off `INTERVIEW_TYPES`/`PERSONAS` from `config/constants.js`.
- Notes: extracted so `InterviewSetup` (selection cards) and `Interview` (live session header) never drift apart on which icon/color represents a given type or persona. Any future page that needs to represent an interview type or persona visually (Dashboard session list, Report Card, session history) should import from here rather than redefining the maps.

### Global visual-polish utilities (index.css)
- `.bg-radial-glow` — `radial-gradient(640px circle at 50% 0%, color-mix(in oklch, var(--primary) 12%, transparent), transparent 70%)`; a soft primary-tinted glow built entirely from the `--primary` token (no new color). Used on Landing's hero + final-CTA card, and on Interview's live-session card.
- `.bg-nav-glass` — translucent header surface: `background-color: color-mix(in oklch, var(--background) 72%, transparent)` plus a top-down `linear-gradient` primary tint (`color-mix(in oklch, var(--primary) 10%, transparent)` fading to transparent by 65%). Pairs with `backdrop-blur-md`. Built entirely from `--background`/`--primary` tokens — use this instead of a flat `bg-background/NN` on any other translucent sticky surface, so it never reads as plain white/light in light mode.
- `.bg-grid-fade` — faint bordered grid fading into `--background`, available for any future hero/empty-state background that wants subtle texture (not yet used on a shipped page).
- `.animate-fade-in-up` — `150ms`-class entrance (translateY 10px → 0, opacity 0 → 1) for hero copy, transcript bubbles, and any staggered reveal; respects `prefers-reduced-motion`.
- `.animate-ring-pulse` — expanding-ring loop for the voice orb's "speaking" halo; respects `prefers-reduced-motion`.
- `.animate-eq` — 5-bar equalizer bounce for the voice orb's speaking state; respects `prefers-reduced-motion`.
- All four are defined once in `src/index.css` under `@layer utilities` — never redefine a one-off keyframe/gradient in a page file, extend this set instead.

### Card / Button base-primitive elevation
- `Card` (`src/components/ui/card.jsx`) now ships `shadow-sm` (matching the spec already documented in `ui-tokens.md`) plus `transition-shadow`, so any page can add `hover:shadow-md` for a lift-on-hover affordance without redefining the base shadow.
- `Button` `variant="default"` (`src/components/ui/button-variants.js`) now carries `shadow-sm hover:shadow-md` alongside its existing color classes — applies everywhere the primary button variant is used, no per-page opt-in needed.

### AuthLayout (shared layout, auth pages)
- Path: src/components/auth/AuthLayout.jsx
- Built on: custom (no shadcn primitives) — a two-column `grid grid-cols-1 lg:grid-cols-2` wrapper
- Tokens: left marketing column (`hidden lg:flex`) lists three `size-8 rounded-lg bg-primary/10 text-primary` icon bullets over a heading + one-liner; right column is `mx-auto flex w-full max-w-sm flex-col gap-6 animate-fade-in-up` and renders whatever the page passes as `children` (the existing Card + OAuthButtons + switch-link shape from Login/Register is unchanged, just now living inside this wrapper instead of a bare `mx-auto max-w-sm` div).
- Notes: Login and Register both wrap their content in `<AuthLayout>`; the narrow single-column `max-w-sm` card shape documented for those pages is preserved exactly — this only adds the marketing column on `lg:` and up. Reuse for any future single-form auth page (forgot-password, reset-password) instead of duplicating the two-column grid.

---

## Added at the 100% milestone

### Dashboard v2 (progress)
- Path: src/pages/Dashboard.jsx (+ components/dashboard/*)
- Built on: shadcn `<Card>`, `<Button>`, `<Skeleton>`, Recharts, `useApiResource`
- Tokens: stat tiles `grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7`, each tile `flex flex-col gap-2` with a `size-8 rounded-lg bg-muted` icon chip, `text-xl font-semibold tabular-nums` value (improvement tinted `text-score-strong`/`text-score-weak`), `text-xs text-muted-foreground` label. Chart cards follow the normal Card header pattern with a `text-primary` lucide icon in the title.
- Notes: one request pair (`getProgress` + `listSessions({limit:5})`); skeletons per section; chart empty state is the dashed-border block; error card with Retry.

### ScoreTrendChart
- Path: src/components/dashboard/ScoreTrendChart.jsx
- Built on: Recharts `LineChart`, shared `chartTheme.js`
- Tokens: line `var(--primary)` (overall) or `--color-metric-*` (sub-scores); dots coloured per type via `TYPE_SERIES_COLOR`, `stroke="var(--card)"` ring; strong-band `ReferenceLine` in `--color-score-strong` dashed; pill toggles `rounded-full border px-2.5 py-1 text-xs` (`border-primary bg-primary/10` when active); legend dots `size-2 rounded-full bg-type-*`.
- Notes: `h-64` wrapper with `role="img"`; click a point → `reportRoute(sessionId)` (Recharts 3 `activeIndex`).

### ActivityChart / TypeProgress / FocusAreas
- Paths: src/components/dashboard/{ActivityChart,TypeProgress,FocusAreas}.jsx
- Notes: ActivityChart is a `h-44` Recharts `BarChart` (`fill="var(--primary)"`, radius `[6,6,0,0]`, `cursor fill var(--muted)`). TypeProgress = `ScoreBar` with a `marker` dot + "n sessions · best x" line + trend chip (`TrendingUp`/`TrendingDown`, score tokens). FocusAreas = two columns of `<Badge variant="secondary">` with a `×count` suffix.

### ScoreBar (updated)
- Path: src/components/report/ScoreBar.jsx
- Notes: new optional `marker` prop (node rendered before the label, e.g. a type dot) — keep `label` a plain string because it is also the progressbar `aria-label`.

### History (page pattern) + HistoryRow
- Paths: src/pages/History.jsx, src/components/history/HistoryRow.jsx
- Built on: `<Card>`, `<Button>`, `<Badge>`, `<Skeleton>`, `useApiResource`
- Tokens: filter pills `rounded-full border px-3 py-1 text-xs font-medium` (selected `border-primary bg-primary/10 ring-2 ring-ring`); rows `flex flex-col gap-3 py-4 sm:flex-row` in a `divide-y divide-border` list; score `text-lg font-semibold tabular-nums` in `SCORE_TEXT[band]`; status badge = the shared status-token badge; delete = `ghost icon-sm` trash → `destructive sm` "Confirm delete" + `ghost` Cancel.
- Notes: pagination footer `border-t pt-4` with outline Previous/Next and "Page x of y"; durations under 10 s are hidden (legacy sessions).

### Replay (page pattern) + ReplayTimeline + ReplayTranscript
- Paths: src/pages/Replay.jsx, src/components/replay/*, src/hooks/useReplayPlayback.js
- Built on: `<Card className="bg-radial-glow">`, `<Button>` (`size="lg"` play, `icon-lg` skip), `<Badge variant="outline">`
- Tokens: now-speaking panel `min-h-20 rounded-xl border border-border bg-card px-4 py-3` (`aria-live="polite"`); timeline track `h-2 rounded-full bg-score-track` with segments `bg-muted-foreground/35` (interviewer) / `bg-primary/60` (candidate), progress overlay `bg-primary/15`, playhead `size-4 rounded-full border-2 border-background bg-primary`, an invisible full-size `<input type="range">` on top for keyboard/AT; speed pills like the chart pills; transcript bubbles reuse the live-Interview bubble classes, active one `ring-2 ring-primary shadow-sm`, others `text-foreground/60`, mini 3-bar `animate-eq` while the line is being spoken.
- Notes: `max-w-3xl` page tier (same as Report). Transcript panel scrolls itself (`scrollTo` on the container), never the page.

### CodeEditor
- Path: src/components/interview/CodeEditor.jsx
- Built on: react-simple-code-editor + Prism
- Tokens: wrapper `code-editor max-h-[28rem] min-h-56 overflow-auto rounded-lg border border-input bg-muted/40 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50`; syntax colours from `.code-editor .token.*` in `index.css`.

### ErrorBoundary / NotFound / AppShell (updated)
- Paths: src/components/layout/ErrorBoundary.jsx, src/pages/NotFound.jsx, src/components/layout/AppShell.jsx
- Notes: AppShell wraps every page in `ErrorBoundary` + `Suspense` (skeleton fallback) because signed-in pages are lazy-loaded. ErrorBoundary and NotFound share the centred `max-w-md py-16` message pattern: `size-12 rounded-full bg-muted` icon chip, `text-lg font-semibold` title, muted line, one primary action.

### Button (updated)
- Path: src/components/ui/button.jsx
- Notes: sets Base UI `nativeButton={false}` automatically when `render` is not a `<button>` (link-buttons), so `<Button render={<NavLink …/>}>` no longer logs an accessibility error.
