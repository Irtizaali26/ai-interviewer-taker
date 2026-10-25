# UI Tokens

Design tokens for SmartPrep. This project uses **Tailwind CSS v4 + shadcn/ui**, so the token system is the **shadcn semantic token convention** — CSS variables declared in `src/index.css` and exposed to Tailwind through `@theme inline`. `index.css` is the single source of truth; this file documents what those tokens are and how to use them.

Never hardcode hex/oklch values or use raw Tailwind color classes (`bg-blue-500`, `text-gray-600`) in components. Always use the semantic token utilities.

---

## How the Token System Works

`src/index.css` declares raw colors under `:root` (light) and `.dark` (dark) as `--background`, `--foreground`, `--primary`, etc., then `@theme inline` maps each to a `--color-*` token. Tailwind v4 auto-generates utilities from those:

- `--color-primary` → `bg-primary`, `text-primary`, `border-primary`
- `--color-card` → `bg-card`, `text-card-foreground`
- `--color-muted` → `bg-muted`, `text-muted-foreground`

```jsx
// Correct — semantic token utilities
<div className="bg-card text-card-foreground border border-border rounded-lg">

// Correct — CSS variable directly when needed
<div style={{ color: "var(--color-primary)" }} />

// Never — hardcoded value
<div className="bg-[#2563eb] text-[#101828]" />

// Never — raw Tailwind color scale
<div className="bg-blue-600 text-gray-600" />
```

Colors are defined in **oklch**. Light and dark values already exist for every token, so using semantic tokens gives you dark mode for free.

---

## Core Semantic Tokens (from `index.css`)

These come straight from the current `index.css` and must not be renamed. The "reads as" column is a plain-language description of the light-mode value — not a value to hardcode.

| Token utility | CSS var | Reads as (light) | Use for |
| ------------- | ------- | ---------------- | ------- |
| `bg-background` / `text-foreground` | `--background` / `--foreground` | near-white page / near-black ink | Page background + primary text |
| `bg-card` / `text-card-foreground` | `--card` | white / near-black | Card surfaces |
| `bg-popover` / `text-popover-foreground` | `--popover` | white / near-black | Popovers, dropdowns, menus |
| `bg-primary` / `text-primary-foreground` | `--primary` | **blue** / near-white | Primary buttons, active nav, key accents, focus |
| `bg-secondary` / `text-secondary-foreground` | `--secondary` | light gray / dark | Secondary buttons, subtle fills |
| `bg-muted` / `text-muted-foreground` | `--muted` | light gray / mid-gray | Muted surfaces, secondary/label text |
| `bg-accent` / `text-accent-foreground` | `--accent` | light gray / dark | Hover fills, subtle highlights |
| `bg-destructive` | `--destructive` | red | Errors, destructive actions |
| `border-border` | `--border` | light gray | All default borders |
| `border-input` / `bg-input` | `--input` | light gray | Form field borders |
| `ring-ring` | `--ring` | soft blue-gray | Focus rings |
| `--chart-1 … --chart-5` | chart tokens | blue-gray scale | Recharts series colors |

> **The primary is blue** (`oklch(0.5 0.134 242.749)`). It is the only brand accent — never introduce a second brand color or reach for Tailwind's built-in `blue-*`/`indigo-*` scales.

**Radius** is driven by one base variable, `--radius: 0.625rem`, with `--radius-sm/md/lg/xl/2xl` derived from it. Use `rounded-sm | rounded-md | rounded-lg | rounded-xl`. Cards use `rounded-xl`; buttons/inputs use `rounded-md`.

**Font** is **Inter Variable**, imported via `@fontsource-variable/inter` and wired to `--font-sans` (and `--font-heading`) in `index.css`. `html` gets `font-sans` in the base layer. Never introduce a second font or fall back to a system font as the primary.

---

## SmartPrep App Tokens (add to `@theme`)

The interview UI needs a few domain colors the shadcn base set doesn't cover: score bands, persona identity, and session status. Add these under `@theme` in `index.css` so they generate utilities like `bg-score-strong`, `text-persona-strict`, etc. **Define them once here — never inline these colors.**

```css
@theme {
  /* Score bands — Report Card gauges, per-answer bars */
  --color-score-strong: oklch(0.72 0.15 150);   /* green  — 80–100 */
  --color-score-good:   oklch(0.62 0.13 242);    /* blue   — 60–79  (matches primary family) */
  --color-score-weak:   oklch(0.72 0.15 65);     /* orange — below 60 */
  --color-score-track:  var(--muted);            /* empty bar track */

  /* Persona identity — badges on setup + live screens */
  --color-persona-strict:    oklch(0.6 0.16 25);   /* red-ish   */
  --color-persona-friendly:  oklch(0.7 0.15 150);  /* green     */
  --color-persona-technical: oklch(0.6 0.13 242);  /* blue      */

  /* Session status — dashboard + session list */
  --color-status-completed:   var(--color-score-strong);
  --color-status-progress:    var(--color-primary);
  --color-status-interrupted: oklch(0.72 0.15 65);  /* orange */

  /* Interview-type series — one colour per type in progress charts (100%) */
  --color-type-hr:              oklch(0.62 0.16 25);
  --color-type-python:          oklch(0.6 0.13 242);
  --color-type-system-design:   oklch(0.6 0.15 300);
  --color-type-web-development: oklch(0.68 0.14 160);
  --color-type-database:        oklch(0.72 0.15 65);

  /* Sub-score series — relevance / keyword / fluency trend lines (100%) */
  --color-metric-relevance: var(--primary);
  --color-metric-keyword:   oklch(0.68 0.14 160);
  --color-metric-fluency:   oklch(0.72 0.15 65);
}
```

Chart code reads these as CSS variables (`TYPE_SERIES_COLOR` in `config/interviewMeta.js`, `METRICS` in `ScoreTrendChart.jsx`); small legend dots use the generated utilities (`bg-type-hr`, ...). The code editor's Prism token colours (`.code-editor .token.*` in `index.css`) map onto existing tokens only (`--primary`, `--color-score-*`, `--muted-foreground`, ...).

### Score band usage
| Overall / per-answer score | Token |
| -------------------------- | ----- |
| 80–100 | `bg-score-strong` / `text-score-strong` |
| 60–79 | `bg-score-good` / `text-score-good` |
| Below 60 | `bg-score-weak` / `text-score-weak` |
| Bar track (empty portion) | `bg-score-track` |

### Persona badge usage
| Persona | Token |
| ------- | ----- |
| Strict | `text-persona-strict` |
| Friendly | `text-persona-friendly` |
| Technical | `text-persona-technical` |

### Status usage
| Status | Token |
| ------ | ----- |
| Completed | `text-status-completed` |
| In progress | `text-status-progress` |
| Interrupted | `text-status-interrupted` |

---

## Typography Scale

Inter throughout. Three consistent levels plus dashboard stat numbers.

| Element | Size / weight / leading | Color token |
| ------- | ----------------------- | ----------- |
| Page / section heading | 20px · 600 · 28px | `text-foreground` |
| Card title | 16px · 600 · 24px | `text-foreground` |
| Body / primary text | 14px · 500 · 20px | `text-foreground` |
| Secondary / label / timestamp | 12px · 400 · 16px | `text-muted-foreground` |
| Dashboard stat number | 30px · 600 · 36px | `text-foreground` |
| Nav item (active) | 14px · 500 | `text-primary` |
| Nav item (inactive) | 14px · 500 | `text-muted-foreground` |

Never use more than one font weight inside a single UI element.

---

## Spacing

Tailwind's default spacing scale. Standard rhythm:

| Usage | Value |
| ----- | ----- |
| Tight inline gaps | `gap-1` (4px) |
| Badge / tag gaps | `gap-2` (8px) |
| Form field gaps | `gap-3` (12px) |
| Section internal gaps | `gap-4` (16px) |
| Between sections | `gap-6` (24px) |
| Page section gaps | `gap-8` (32px) |
| Card padding | `p-6` (24px) |
| Button padding | `px-4 py-2` |
| Badge padding | `px-2 py-0.5` |

---

## Component Token Defaults

These describe the intended look; the actual primitives come from shadcn/ui in `components/ui/`. When a shadcn primitive exists, use it and let it read the tokens — don't rebuild it.

### Card
```
bg-card  text-card-foreground
border border-border
rounded-xl
p-6
shadow-sm
```
Card surfaces stay neutral (`bg-card`). Color goes *inside* via badges, bars, and text — never as a colored card background, never a gradient background.

### Buttons (shadcn `<Button>`)
- **Primary** (`variant="default"`): `bg-primary text-primary-foreground rounded-md px-4 py-2 font-medium`
- **Secondary** (`variant="secondary"` / `outline`): `bg-secondary` or `border border-input bg-background`, `text-foreground`
- **Ghost** (`variant="ghost"`): transparent, `hover:bg-accent`
- **Destructive** (`variant="destructive"`): `bg-destructive text-white`

### Input (shadcn `<Input>`)
```
bg-background  border border-input  rounded-md  px-3 py-2
text-foreground  placeholder:text-muted-foreground
focus-visible:ring-2 ring-ring
```

### Badge (shadcn `<Badge>`)
```
rounded-full  px-2 py-0.5  text-xs  font-medium
```
Persona / status / score badges use the app tokens above for their text/background.

### Score Bar (Report Card)
```
track:  h-1.5  rounded-full  bg-score-track
fill:   h-1.5  rounded-full  bg-score-strong | bg-score-good | bg-score-weak   (by band)
```

### Voice Orb (live interview)
Purely visual feedback that expands when the AI speaks and contracts when listening. Uses `bg-primary` at reduced opacity for the pulse; no new colors.

---

## Dark Mode

`index.css` already ships a full `.dark` palette for every token. Because components use semantic tokens, dark mode requires **no per-component work** — toggle the `dark` class on `<html>` (via `useUIStore`) and everything adapts. Never write `dark:bg-[...]` overrides with hardcoded values.

---

## Invariants

- Never hardcode hex/oklch in components — always semantic token utilities or `var(--color-*)`.
- Never use raw Tailwind color classes (`bg-blue-600`, `text-gray-500`, `bg-purple-*`) — tokens only.
- The single brand accent is `--primary` (blue). Never add a second brand color.
- Font is **Inter Variable** via `@fontsource-variable/inter` — never a system-font fallback as primary.
- New app colors (scores, personas, statuses) are declared once in `@theme` in `index.css` and documented here — never inline.
- All borders default to `border-border`; inputs use `border-input`. Never `border-gray-*`.
- Score bars always pick their fill token from the score band — never a fixed color.
- Cards are always `bg-card`, never colored, never gradient.
- Radius derives from `--radius`; use `rounded-md`/`rounded-lg`/`rounded-xl` — never arbitrary `rounded-[13px]`.
