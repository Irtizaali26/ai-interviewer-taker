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

_Empty. Components will be added here as they are built, starting with the 30% milestone (layout shell, auth forms, interview setup)._
