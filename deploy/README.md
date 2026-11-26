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
