# UI Rules

Concise rules for building SmartPrep's UI (React + Vite + Tailwind v4 + shadcn/ui). `ui-tokens.md` is the source of truth for colors, radius, and type; this file covers layout patterns and constraints. Match existing components in `ui-registry.md` before inventing new ones.

---

## Foundations

- **Framework:** React function components, JSX, named exports.
- **Styling:** Tailwind v4 utilities using semantic tokens only (see `ui-tokens.md`). No inline styles except for a dynamic value that can't be a class (e.g. a computed bar width `%`).
- **Primitives:** Use shadcn/ui components from `src/components/ui/` for buttons, inputs, cards, dialogs, dropdowns, badges, tabs, etc. Don't hand-roll a primitive shadcn already provides.
- **Class merging:** Always compose conditional classes with `cn()` from `src/lib/utils.js` (clsx + tailwind-merge).
- **Font:** Inter Variable is already wired globally in `index.css`. Never re-import or override it.

---

## Layout

- App shell: top **navbar only**, no sidebar, no drawer.
- Page container: max-width `max-w-6xl`, centered (`mx-auto`), horizontal padding `px-6` (`px-4` on mobile), vertical padding `py-8`.
- Vertical rhythm between page sections: `gap-6` (24px).
- Navbar height ~64px, full width, `bg-background`, bottom `border-border`, inner padding `px-6`.
- Content lives in cards; the page background is `bg-background`, cards are `bg-card`.

---

## Navbar

Four items: **Dashboard · New Interview · History · Profile** (History added at the 100% milestone for session history + replay).

- Active item: `text-primary`, `font-medium`, 14px.
- Inactive item: `text-muted-foreground`, `font-medium`, 14px, `hover:text-foreground`.
- Active state is a color change only — no underline.
- Right side: user avatar/menu (shadcn `DropdownMenu`) with Logout.
- Logged-out state (landing/login) shows a minimal navbar with a single primary CTA.

---

## Cards

Every content section lives in a shadcn `<Card>`.

```
bg-card  text-card-foreground
border border-border
rounded-xl
p-6
shadow-sm
```

- Never colored card backgrounds and never gradients — color goes inside via badges, bars, and text.
- Never stack more than two levels of rounded corners inside each other.

---

## Buttons

Use shadcn `<Button>` with variants — don't restyle from scratch.

- Primary action: `variant="default"` (`bg-primary text-primary-foreground`). One primary action per view.
- Secondary: `variant="outline"` or `"secondary"`.
- Low-emphasis: `variant="ghost"`.
- Destructive (end session, delete): `variant="destructive"`.
- Loading buttons: disable and show a spinner + label ("Starting…"), never leave a dead button.

---

## Forms

Use shadcn `<Input>`, `<Label>`, `<Select>`, `<Textarea>`, `<Checkbox>`.

- Every input has an associated `<Label>`.
- Validation errors render below the field in `text-destructive text-xs`; never show a raw server error string — map it to human-readable text.
- Disable the submit button while a request is in flight.
- Never use a native HTML `<form>` submit that reloads the page — handle with `onSubmit` + `preventDefault`, then call the `api/` layer.

---

## Badges

shadcn `<Badge>`, pill shape (`rounded-full`, `px-2 py-0.5`, `text-xs`, `font-medium`).

- **Interview type** badge on cards and headers.
- **Persona** badge uses persona tokens (`text-persona-strict|friendly|technical`).
- **Status** badge uses status tokens (`text-status-completed|progress|interrupted`).

---

## Interview-Specific Patterns

### Interview Setup (30% deliverable)
- Two clear steps on one screen: pick **type**, then **persona**.
- Type options come from `config/constants.js` `INTERVIEW_TYPES` (HR/Behavioral, Python, System Design, Web Development) — render as selectable cards, not a raw dropdown.
- Persona options (Strict, Friendly, Technical) render as selectable cards with a one-line description each.
- Selection state is visually obvious: selected card gets `border-primary ring-2 ring-ring`, unselected gets `border-border`.
- A single primary "Start Interview" button, disabled until both are chosen.

### Live Interview
- Center: a **voice orb** that expands when the AI speaks, contracts when listening (visual only).
- Right (desktop) / below (mobile): **live transcript** panel, newest at bottom, auto-scroll.
- Top-right: session timer.
- Bottom: Mute + End Interview (`variant="destructive"`) controls.
- When a coding question triggers, an inline **coding panel** slides in beside the transcript (later phase).
- Never block the whole screen on a spinner mid-session — show connection state inline.

### Dashboard (progress)
- Stat tiles row (`grid-cols-2 sm:grid-cols-4 lg:grid-cols-7`), then the score-trend chart card, then a two-column row (progress by subject + weekly activity), "What to practise next", and recent sessions with a "View all" link to History.
- Charts are Recharts, styled only through `components/dashboard/chartTheme.js` + CSS variables (`var(--primary)`, `--color-type-*`, `--color-metric-*`). Each chart sits in a fixed-height wrapper with `role="img"` + `aria-label`, and has an empty state when there's no data.
- Filters/toggles on charts use the small pill pattern (`rounded-full border px-2.5 py-1 text-xs`, selected `border-primary bg-primary/10`).

### History
- Filter groups are pill toggles (same selected/unselected tokens as setup/profile pickers); changing any filter resets to page 1.
- Destructive actions (delete) use a two-step inline confirm (`ghost` trash icon → `destructive` "Confirm delete" + "Cancel"); no modal.

### Replay
- One player card (now-speaking panel, segment timeline, controls) above the transcript; transcript bubbles reuse the live-Interview chat style, with the active line `ring-2 ring-primary` and the rest dimmed.
- Always say whether it's an audio replay or a transcript-only replay and where the timeline came from — never imply exact timings when they're estimated.
- Keyboard: Space play/pause, ←/→ skip, ignored while focus is in an input or on a button.

### Report Card
- A prominent overall score (0–100) with a circular gauge, colored by score band (`ui-tokens.md`).
- Three sub-scores (Relevance, Keyword Coverage, Fluency) as labeled score bars.
- Per-question breakdown as a list; expanding a row reveals the answer + notes. Weak areas tinted with `text-score-weak`.

---

## Loading, Empty, and Error States

Every async surface must handle all three.

- **Loading:** shadcn `Skeleton` for content areas; spinner only inside buttons/small controls. Show progressively — don't block the whole page when part of it can render.
- **Empty:** short muted line (`text-muted-foreground`), optional icon, and a CTA when there's a logical next action (e.g. "No interviews yet — start your first one").
- **Error:** human-readable message + a retry affordance. Never surface a raw error or stack trace.

---

## Responsiveness

- Mobile-first. Test at ~380px, tablet, and desktop.
- Multi-column layouts (transcript beside orb, stat cards row) collapse to a single column on small screens.
- Tap targets ≥ 40px. The interview controls must be comfortably tappable on mobile.

---

## Accessibility

- Real semantic elements (`button`, `nav`, `main`, `label`) — shadcn handles most of this; don't undo it.
- All interactive elements are keyboard reachable with a visible focus ring (`ring-ring`).
- Icon-only buttons get an `aria-label`.
- The voice orb and waveform are decorative — mark them `aria-hidden` and never make them the only indicator of state; pair with text ("Listening…" / "Speaking…").

---

## Do Nots

- Never use raw Tailwind color classes (`bg-blue-600`, `text-gray-500`) — semantic tokens only.
- Never hardcode hex/oklch in a component.
- Never add a second brand color — `--primary` (blue) is it.
- Never put data-fetching (`axios`/`fetch`) inside a component — go through `src/api/` (usually via a hook or store action).
- Never gradient or color a card background.
- Never use `position: fixed` except for intentional overlays (dialogs/toasts handled by shadcn).
- Never introduce a second font or a system-font fallback.
- Never ship a surface without loading/empty/error handling.

---

## After Building UI

Run `/imprint` after any new component or page so `ui-registry.md` captures its pattern and the design system stays coherent across sessions. If `AGENTS.md` already auto-updates `ui-registry.md`, check that it ran — if the registry updated, you're done.
