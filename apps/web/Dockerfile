# syntax=docker/dockerfile:1
# FreshFades web SPA. Targets: dev (vite, source bind-mounted by compose.dev.yaml)
# and runtime (default: static build served by nginx). Build context: apps/web.
ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
ENV NPM_CONFIG_FETCH_RETRIES=6 NPM_CONFIG_FETCH_RETRY_MINTIMEOUT=5000 NPM_CONFIG_FETCH_TIMEOUT=120000
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

FROM deps AS dev
COPY . .
EXPOSE 5173
CMD ["npx", "vite", "--host", "0.0.0.0", "--config", "vite.config.docker.ts"]

FROM deps AS build
# VITE_* values are baked into the bundle at build time.
ARG VITE_API_BASE=http://localhost:4000/api
# build:prod refuses a localhost API URL (right for a real deploy). Local prod
# smoke tests pass WEB_BUILD_SCRIPT=build instead.
ARG WEB_BUILD_SCRIPT=build:prod
ENV VITE_API_BASE=$VITE_API_BASE
COPY . .
RUN npm run "$WEB_BUILD_SCRIPT"

FROM nginxinc/nginx-unprivileged:alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --retries=5 \
    CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
