# FreshFades Forecast Service

A small Flask microservice that forecasts branch revenue using
[NeuralProphet](https://neuralprophet.com/). It reads recorded payments
directly from the same PostgreSQL database as `apps/api`.

When there are at least 14 days of daily revenue history for a branch, it
fits a NeuralProphet model with weekly seasonality; below that threshold (or
if NeuralProphet isn't installed) it falls back to a naive (mean-of-history)
forecast. See `app/forecast.py`.

## Setup

```bash
cd apps/forecast
python3 -m venv venv && venv/bin/pip install -r requirements.txt
cp .env.example .env   # then fill in DATABASE_URL
```

## Run

```bash
venv/bin/python -m app.main   # http://127.0.0.1:5000
```

> **macOS note:** AirPlay Receiver also listens on `*:5000`. The service
> binds `127.0.0.1:5000` specifically (not `0.0.0.0`), which avoids the
> conflict. Always call it via `http://127.0.0.1:5000` — `localhost` can
> resolve to `::1` and hit AirPlay instead.

## Endpoints

- `GET /health` → `{"status": "ok", "service": "forecast"}`
- `GET /forecast/<branchId>?horizon=7` — `branchId` one of `mulanje`,
  `salima-kamuzu`, `salima-town`; `horizon` an integer 1–90 (default 7)
  → `{"branchId": string, "model": "naive" | "neuralprophet", "forecast": [{"date": "YYYY-MM-DD", "revenue": int}]}`
  - Unknown branch → 404. Invalid horizon → 400.
  - Results are cached in-process per `(branchId, horizon)` for 15 minutes,
    since a NeuralProphet fit takes several seconds.

## Environment variables

- `DATABASE_URL` — same Postgres connection string as `apps/api` (e.g. `postgres://user:pass@localhost:5432/freshfades`)
- `PORT` — port to listen on (default `5000`)
