# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**FreshFades** — a barbershop/grooming booking app ("Grooming, engineered."). Currently a scaffold; the web app lives at `apps/web/`.

## Commands

Web app (`apps/web/`):

```bash
cd apps/web
npm run dev        # dev server (Vite HMR)
npm run build      # tsc -b && vite build
npm run lint       # eslint
npm run preview    # preview production build
```

To add shadcn components: `npx shadcn@latest add <component>` from `apps/web/`.

API (`apps/api/`, Express 5 + TypeScript + PostgreSQL):

```bash
cd apps/api
npm run dev        # dev server (ts-node-dev, auto-restart)
npm run migrate    # run all module migrations (idempotent)
npm run seed:demo  # seed 60 days of demo payment history (idempotent)
```

Forecast service (`apps/forecast/`, Flask + NeuralProphet):

```bash
cd apps/forecast
python3 -m venv venv && venv/bin/pip install -r requirements.txt   # once
venv/bin/python -m app.main   # Flask on http://127.0.0.1:5000
```

## Workflow — Plan, Delegate, Review

For every non-trivial task (anything beyond a single file edit):
1. Write a detailed implementation plan first. Do not build anything yet.
2. Hand the plan to the executor subagent to implement.
3. Review the result against the plan and fix any gaps.
4. Run the build and verify before committing.
5. Commit with a descriptive message when everything passes.

Set /effort high for planning and review. Use the executor subagent (Sonnet) for all implementation.

## Architecture

**Stack:** Vite 8 + React 19 + TypeScript 6 + Tailwind v4 (via `@tailwindcss/vite` plugin) + shadcn (`base-nova` style).

**Headless primitives:** shadcn components wrap `@base-ui/react` (not Radix). The `Button` in `src/components/ui/button.tsx` is the canonical example — it uses `ButtonPrimitive` from `@base-ui/react/button`.

**Path alias:** `@` resolves to `apps/web/src/` (configured in `vite.config.ts` and all `tsconfig` files).

**Styling:** Tailwind v4 CSS-first config — no `tailwind.config.js`. All theme tokens are defined as CSS custom properties in `src/index.css`. Import order matters: `@import "tailwindcss"` then `@import "tw-animate-css"`, then `@theme inline { ... }`.

**Two-theme design intent:**
- Light theme (`:root`) — clean SaaS dashboard for staff/owner side
- Dark theme (`.dark`) — editorial public/booking side
- Primary brand color: `#c9a84c` (gold) — same in both themes
- Headings use `font-serif` (Georgia); body uses `font-sans` (Inter via `@fontsource-variable/geist`)

**`cn()` utility:** `src/lib/utils.ts` exports `cn()` (clsx + tailwind-merge) — use it for all className composition.

**shadcn config:** `components.json` sets style `base-nova`, icon library `lucide`, CSS variables enabled, no prefix. New components go to `src/components/ui/`.
