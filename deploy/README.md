# Deploying the lecturer demo (free tier)

Web on Cloudflare Pages, API + forecast on one Azure VM (Caddy for HTTPS), database on Neon.

## Web (Cloudflare Pages)
- Root directory: `apps/web`
- Build command: `npm run build:prod`
- Output directory: `dist`
- Env vars: `VITE_API_BASE=https://<API_DOMAIN>/api`, `NODE_VERSION=22`

## API + forecast (Azure Ubuntu VM, West Europe)
1. Open ports 80 and 443 in the VM's network rules; set a DNS name label (becomes `API_DOMAIN`).
2. Install Docker (Engine + compose plugin).
3. If the VM has 2 GB RAM or less, add swap before building:
   `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile`
   (add `/swapfile none swap sw 0 0` to `/etc/fstab` to keep it).
4. `git clone` the repo, then `cp .env.server.example .env.server` and fill it in (Neon direct URL, JWT secret, Gmail app password).
5. `docker compose -f docker-compose.server.yml --env-file .env.server up -d --build`
6. Migrate: `docker compose -f docker-compose.server.yml --env-file .env.server exec api node dist/migrate.js`
7. Create the owner: same command with `exec -e OWNER_USERNAME=... -e OWNER_PASSWORD=... -e OWNER_EMAIL=... api node dist/create-owner.js`
8. Check `https://<API_DOMAIN>/api/health`.

Both the web `_headers` file and `deploy/Caddyfile` send `X-Robots-Tag: noindex`; remove them at public launch.

## Render + Neon + Cloudflare Pages (all free tier)

Web on Cloudflare Pages, API and forecast as two Render free web services (Docker, Frankfurt), database on Neon. Render's free disk is ephemeral, so uploaded photos live in the database (`uploaded_files` table) and migrations run when the API starts.

### 1. Neon
Create a project and copy two connection strings: the pooled one (host contains `-pooler`) and the direct one. Both need `?sslmode=require`.

### 2. Render Blueprint
1. Generate the shared secrets once: `openssl rand -hex 32` for `JWT_SECRET`, and another for `FORECAST_TOKEN`.
2. Render dashboard: New > Blueprint, pick this repo. It reads `render.yaml` and creates `freshfades-api` and `freshfades-forecast`.
3. Fill the `sync: false` values when prompted (or later under Environment):

| Service | Variable | Value |
| --- | --- | --- |
| api | `DATABASE_URL` | Neon pooled string (direct also works) |
| api | `JWT_SECRET` | the random value from step 1 |
| api | `WEB_URL` | the Pages origin, e.g. `https://freshfades.pages.dev` (no trailing slash) |
| api | `FORECAST_URL` | `https://freshfades-forecast.onrender.com` |
| api | `FORECAST_TOKEN` | the same value as on forecast |
| api | `BREVO_API_KEY` | Brevo API key (Render free blocks outbound SMTP, so Gmail SMTP times out; Brevo goes over HTTPS and takes priority). The address in `MAIL_FROM` must be a verified Brevo sender |
| api | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | your mail account (SMTP only works on hosts that allow it; not Render free) (Gmail: `smtp.gmail.com`, `465`, app password) |
| forecast | `DATABASE_URL` | Neon **direct** string (the pooler rejects the `statement_timeout` startup option the forecast service sends) |
| forecast | `FORECAST_TOKEN` | the same value as on api |

`NODE_ENV`, `RUN_MIGRATIONS_ON_START=true`, `TRUST_PROXY_HOPS=1` and `FORECAST_HOST` are already in the Blueprint. The API refuses to start in production if `FORECAST_URL` is https and `FORECAST_TOKEN` is missing. Production never creates demo accounts.

On first start the API creates the tables itself (check the logs for "Migrations applied"). Render supplies `PORT`; both services pick it up.

### 3. First owner account
Run from your laptop, in `apps/api`, against Neon (use the direct string; any `NODE_ENV` other than production is fine, and nothing else is seeded):

```
cd apps/api
DATABASE_URL='<neon string>' JWT_SECRET='<any 32+ character string>' \
OWNER_USERNAME=owner OWNER_PASSWORD='<8+ char password>' OWNER_EMAIL=you@example.com \
npm run create-owner
```

The password must be changed at first login. Run it after the API's first successful start so the tables exist (or run `npm run migrate` with the same `DATABASE_URL` and `JWT_SECRET` first).

### 4. Demo photos (optional)
To copy local photos from `apps/api/uploads/**` into Neon: `DATABASE_URL='<neon string>' JWT_SECRET='<any 32+ chars>' npm run uploads:import` from `apps/api`. It skips files already stored, so it is safe to repeat.

### 5. Cloudflare Pages
Same settings as the Web section above, with `VITE_API_BASE=https://freshfades-api.onrender.com/api`.

### 6. Keep the API awake
Render free services sleep after 15 minutes idle and take about a minute to wake. Create a cron-job.org job that requests `https://freshfades-api.onrender.com/api/health` every 10 minutes. The forecast service sleeps too; the first forecast after a quiet spell can be slow (the API waits up to 60 seconds).
