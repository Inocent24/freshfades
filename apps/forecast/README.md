# FreshFades Forecast Service

A small FastAPI microservice that forecasts branch revenue using
[NeuralProphet](https://neuralprophet.com/). It reads recorded payments
directly from the same PostgreSQL database as `apps/api`.

This is currently a **scaffold**: no model has been trained, and the
NeuralProphet integration falls back to a naive (mean-of-history) forecast
whenever NeuralProphet isn't installed or there isn't enough history yet.
See `app/forecast.py` for the real fit/predict sketch.

## Setup

```bash
cd apps/forecast
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then fill in DATABASE_URL
```

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

## Endpoints

- `GET /health` → `{"status": "ok"}`
- `POST /forecast/revenue` — body `{"branchId": string | null, "horizonDays": int = 7}`
  → `{"model": "naive" | "neuralprophet", "forecast": [{"date": "YYYY-MM-DD", "revenue": int}]}`

## Environment variables

- `DATABASE_URL` — same Postgres connection string as `apps/api` (e.g. `postgres://user:pass@localhost:5432/freshfades`)
- `PORT` — port to listen on (default `8000`)
