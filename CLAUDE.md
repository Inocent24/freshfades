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
npm test           # vitest against a separate freshfades_test database
```

Forecast service (`apps/forecast/`, Flask + XGBoost; naive / weekday average / XGBoost chosen by real-day count):

```bash
cd apps/forecast
python3.12 -m venv venv && venv/bin/pip install -r requirements.txt   # once (macOS: brew install libomp)
venv/bin/python -m app.main   # Flask on http://127.0.0.1:5001 (5000 is taken by macOS AirPlay)
venv/bin/python -m unittest discover -s tests   # feature tests
venv/bin/python backtest.py <branch> [--include-seed]   # holdout backtest
```

Docker (optional, repo root — Postgres 16 on 127.0.0.1:5433 + forecast container; web and API stay native):

```bash
docker compose up -d --build                       # start (FORECAST_HOST_PORT=5002 if a native forecast holds 5001)
docker compose down                                # stop, keep data (pgdata volume); add -v to wipe
pg_dump --no-owner --no-privileges -d freshfades_dev | docker compose exec -T db psql -q -U freshfades -d freshfades_dev   # copy native dev data in (empty DB only)
# point the API at it: DATABASE_URL=postgresql://freshfades:freshfades@127.0.0.1:5433/freshfades_dev
```

## Workflow — Plan, Delegate, Review

For every non-trivial task (anything beyond a single file edit):
1. PLAN — Sonnet 5 reads the codebase and writes a detailed implementation plan. Do not build anything yet.
2. DELEGATE — Hand the plan to the executor subagent (Sonnet 4.6) to implement all code changes.
3. REVIEW — Sonnet 5 reviews every new and changed file against the plan and fixes any gaps the executor missed.
4. VERIFY — Run the build, test all endpoints, check the UI works end to end.
5. COMMIT — Only commit when everything passes. Never commit broken code.

Model assignments:
- Planner/Reviewer: Sonnet 5
- Executor: Sonnet 4.6 (defined in .claude/agents/executor.md)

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
## Skill Management

Skills shared across projects are installed via symlink into each project's
`.claude/skills/`, not globally. This ensures:
- Reliable invocation via `Skill(...)` by name
- No namespace collisions (`centalis-web:verify` vs `freshfades:verify` stay separate)
- Manual `SKILL.md` reference always works

## Security Reference

Cybersecurity skills library: ~/Documents/cybersecurity-skills/skills/

When working on security-sensitive code in this project, load the relevant
skill file before implementing or reviewing. Key skills for this stack:

- JWT auth → `testing-jwt-token-security/SKILL.md`
- API endpoints → `testing-api-security-with-owasp-top-10/SKILL.md`
- CORS config → `testing-cors-misconfiguration/SKILL.md`
- Rate limiting → `implementing-api-rate-limiting-and-throttling/SKILL.md`
- SQL queries → `exploiting-sql-injection-vulnerabilities/SKILL.md`
- Payment endpoints → `exploiting-mass-assignment-in-rest-apis/SKILL.md`