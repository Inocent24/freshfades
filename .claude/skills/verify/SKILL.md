---
name: verify
description: Build, launch, and drive FreshFades (API + web) to verify changes end to end.
---

# Verifying FreshFades changes

## Launch

```bash
cd apps/api && npm run migrate          # idempotent; run twice to prove migration changes
cd apps/api && npm run dev              # API on :4000 (needs DATABASE_URL + JWT_SECRET in .env)
cd apps/web && npm run dev              # Vite on :5173 (5174 if 5173 taken)
curl -s localhost:4000/api/health       # readiness check
```

## Drive the API

Seeded logins: `owner/owner123`, `mgr-mulanje|mgr-kamuzu|mgr-town / mgr123`.

```bash
TOK=$(curl -s -X POST localhost:4000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"owner","password":"owner123"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")
curl -s localhost:4000/api/users -H "Authorization: Bearer $TOK"
```

## Drive the UI

Playwright works headless against :5173 (hash routes: `#/login`, `#/owner`, `#/manager`,
`#/change-password`, `#/reset-password/:token`). Install in a scratch dir: `npm i playwright && npx playwright install chromium`.

## Gotchas

- **Auth rate limiter**: `/api/auth/*` allows only 10 requests per 15 min per IP (in-memory).
  A full login+reset verification burns through it fast — restart the API to reset the counter.
- **Emails in dev**: without MAILTRAP_* creds the mailer falls back to nodemailer jsonTransport and
  prints the full email JSON to the API's stdout — grep the log for `reset-password/` to extract
  real reset-token links, and `"subject":"` to confirm which templates fired.
- **Test users**: there is no DELETE /api/users endpoint; clean up via
  `psql "$DATABASE_URL" -c "DELETE FROM users WHERE username LIKE 'mgr-test%';"` (reset tokens cascade).
