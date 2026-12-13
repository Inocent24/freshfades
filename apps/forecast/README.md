# FreshFades Forecast Service

A small Flask microservice that forecasts branch revenue (haircuts and
cosmetics separately). It reads recorded payments directly from the same
PostgreSQL database as `apps/api`.

Demo rows (`cashier = 'seed'`) are never used. The model is chosen by the
number of usable real trading days for the branch:

| usable days | model         |
| ----------- | ------------- |
| < 14        | `naive` (mean of all days) |
| 14-179      | `weekday_avg` (same weekday, last 8 weeks) |
| >= 180      | `xgboost` (two regressors, recursive prediction) |

Thresholds live in `app/config.py` (`MIN_DAYS_WEEKDAY_AVG`, `MIN_DAYS_XGBOOST`).

Open vs closed days come from the `branch_days` table (managers mark the
shift open / closed and "Shop closed today" in the dashboard): open with no
sales counts as MK0, closed days are excluded, and days with no record and
no sales are treated as "no data" and excluded. Features: weekday, payday
window, Malawi public holidays, day of month, lag 7 / lag 28. See
`app/features.py` and `app/forecast.py`.

## Setup

```bash
cd apps/forecast
python3.12 -m venv venv && venv/bin/pip install -r requirements.txt
cp .env.example .env   # then fill in DATABASE_URL
brew install libomp    # XGBoost needs it on macOS
```

## Run

```bash
venv/bin/python -m app.main   # http://127.0.0.1:5001
```

> **macOS note:** AirPlay Receiver (ControlCenter) listens on `*:5000` on
> both IPv4 and IPv6 and answers 403 to everything, so binding 5000 at all
> is a trap — requests reach AirPlay, not Flask. The service therefore
> defaults to `127.0.0.1:5001`.

## Endpoints

- `GET /health` → `{"status": "ok", "service": "forecast"}`
- `GET /forecast/<branchId>?horizon=7` — `branchId` one of `mulanje`,
  `salima-kamuzu`, `salima-town`; `horizon` an integer 1–90 (default 7)
  → `{"branchId": string, "model": "naive" | "weekday_avg" | "xgboost", "forecast": [{"date": "YYYY-MM-DD", "revenue": int, "haircut_revenue_forecast": int, "cosmetics_revenue_forecast": int}]}`
  - Unknown branch → 404. Invalid horizon → 400.
  - Results are cached in-process per `(branchId, horizon)` for 15 minutes,
    since an XGBoost fit takes a few seconds. The two parts sum exactly to `revenue`.

## Environment variables

- `DATABASE_URL` — same Postgres connection string as `apps/api` (e.g. `postgres://user:pass@localhost:5432/freshfades`)
- `FORECAST_PORT` — port to listen on (default `5001`)
- `PAYDAY_ANCHORS` — days of the month treated as payday, comma separated; `last` = last day of month (default `1,15,25,last`)
- `PAYDAY_WINDOW_DAYS` — a day within ±N days of an anchor is in the payday window (default `2`)

## Tests and backtest

```bash
venv/bin/python -m unittest discover -s tests
venv/bin/python backtest.py mulanje                  # real data only
venv/bin/python backtest.py mulanje --include-seed   # DEMO DATA, exercises the pipeline
```

`backtest.py` holds out the last `--test-days` (default 28) usable days and
reports MAE / RMSE / MAPE for `weekday_avg` and `xgboost` (plus NeuralProphet
when installed), writing `backtest_results.csv`.
