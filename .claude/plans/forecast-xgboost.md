# Plan: replace NeuralProphet with XGBoost (+ weekday-average fallback) — 2026-11-01

Status: awaiting user confirmation. Decisions from the user are marked (U).

## Facts found (Step 1)
- Model: `apps/forecast/app/forecast.py` (NeuralProphet, weekly seasonality, on-demand fit; naive mean if <14 days).
- Data: `app/db.py` `fetch_daily_revenue()` = SUM(total_amount) per day from `payments` (service+product combined, no seed filter).
- Service: Flask `GET /forecast/<branchId>?horizon=1..90` on 127.0.0.1:5001, 15-min in-process cache.
- API proxy: `apps/api/src/modules/forecast/forecast.controller.ts` (auth, manager branch check, 60 s timeout). Passes the body through unchanged.
- Dashboard: `apps/web/src/lib/forecast.ts` (type `model: "naive" | "neuralprophet"`), `components/owner/OwnerForecast.tsx` (7 bars + total; label when model === "neuralprophet").
- No scheduled jobs. No Dockerfile, Makefile, Procfile or requirements-dev.txt anywhere in the repo; `apps/forecast/requirements.txt` is the only dependency file.
- History: ~66-68 days/branch, but 1,040 of 1,266 payments are `cashier = 'seed'`. Real (non-seed) data: mulanje 8 days, salima-kamuzu 8, salima-town 6. Nothing after 2026-10-08.
- Env: both `apps/forecast/venv` and `.venv` are Python 3.9.6 (README uses `venv`, evaluate.py says `.venv`). Python 3.12 exists at /usr/local/bin/python3.12. `libomp` (needed by XGBoost on macOS) is NOT installed.
- Shift open/close in the manager sidebar is React state only (`ManagerDashboardPage.tsx:73`, defaults open, never saved).

## Decisions
1. (U) Exclude `cashier = 'seed'` from training and backtest. Model selection by count of usable real days:
   - < 14 → `naive` (existing mean), 14–179 → `weekday_avg`, >= 180 → `xgboost`.
   - Thresholds in config (`MIN_DAYS_WEEKDAY_AVG=14`, `MIN_DAYS_XGBOOST=180`). Re-check after 2-3 months of real data.
2. (U) Open vs closed days, explicit from now on:
   - New table `branch_days (branch_id text, day date, status text check in ('open','closed'), opened_at timestamptz, closed_at timestamptz, updated_by text, updated_at timestamptz, primary key (branch_id, day))`
     via a new `apps/api/src/modules/branch-days/` module (migration + service + controller + routes), registered in `migrate.ts` and `index.ts`.
   - Endpoints: `GET /api/branch-days/:branchId/today`, `POST /api/branch-days/:branchId/today` `{status:"open"|"closed"}`. Managers can only touch their own branch, owners any branch. Audit-logged like other writes.
   - Manager sidebar: the shift control loads today's status from the API and saves it. "Open shift" → status open (opened_at). "Close shift" → closed_at set, status stays open (end of a trading day, not a closed shop). New small action "Shop closed today" → status closed.
   - Forecast day rules: status open + no payments → MK0; status closed → excluded; no record + real payments → open; no record + no payments → excluded ("no data").
3. (U) Payday: `PAYDAY_ANCHORS="1,15,25,last"`, `PAYDAY_WINDOW_DAYS=2` in `apps/forecast/.env` (+ `.env.example`); parsed in `config.py`. `is_payday_window` = within ±window of any anchor (month-boundary aware; "last" = last day of month).
4. (U) Output keeps the contract and adds two fields per point:
   `{"date","revenue","haircut_revenue_forecast","cosmetics_revenue_forecast"}`; parts are integers >= 0 and sum exactly to `revenue`.
   Top-level `model` becomes `"naive" | "weekday_avg" | "xgboost"`.
5. (U) Local dev only. Rebuild `apps/forecast/venv` with Python 3.12; `brew install libomp`. No systemd/pm2/Docker.
6. (U) `evaluate.py` and `evaluation_results.csv` untouched. New `backtest.py`.

## Implementation (apps/forecast)
- `app/config.py`: payday + threshold settings.
- `app/db.py`: `fetch_daily_split(branch_id)` → rows (day, haircut_total, cosmetics_total) from payments where cashier <> 'seed', grouped by local day and `type`; `fetch_branch_days(branch_id)` → {day: status}. Keep `fetch_daily_revenue` until removal step (evaluate.py imports nothing from app, so it's safe either way).
- `app/features.py` (new): `build_daily_table(split_rows, day_status, today)` → continuous calendar DataFrame with
  date, haircut_revenue, cosmetics_revenue, revenue, is_open/excluded per the day rules, day_of_week (0-6 + one-hot),
  is_payday_window, is_holiday (`holidays.country_holidays("MW")`), day_of_month, lag_7, lag_28 (per target, computed on the calendar so excluded days are NaN, which XGBoost handles natively).
- `app/forecast.py`:
  - `weekday_avg_forecast`: per target, mean of the same weekday over the last 8 usable weeks (fall back to overall mean if a weekday has no data).
  - `xgboost_forecast`: two `XGBRegressor`s (haircut, cosmetics), `max_depth=3, n_estimators=300, learning_rate=0.05, subsample=0.8, min_child_weight=2, reg_lambda=1, random_state=42`; recursive day-by-day prediction so lag_7 uses predictions beyond known data; predicts across any gap to today and returns tomorrow onward.
  - `revenue_forecast(...)` picks the model by usable-day count, returns the same shape + split fields; `revenue = haircut + cosmetics` after rounding/clipping at 0.
- `app/main.py`: unchanged contract; cache stays.
- `requirements.txt`: add `xgboost`, `numpy`, `holidays`; `neuralprophet` kept until the removal step.
- `backtest.py` (new): `python backtest.py <branch> [--test-days 28] [--include-seed]`. Same holdout idea as evaluate.py: train before the last N usable days, predict them, report MAE / RMSE / MAPE (on non-zero days) for weekday_avg, xgboost and neuralprophet (NP column only if the package is installed), write `backtest_results.csv`. Default excludes seed rows — with current data that will print "not enough real history (X usable days, need >= 2×test days)". `--include-seed` exists only to exercise the pipeline on demo data and labels its output DEMO DATA.

## Other files
- `apps/web/src/lib/forecast.ts`: model union + optional split fields on `ForecastPoint`.
- `apps/web/src/components/owner/OwnerForecast.tsx`: label per model ("XGBoost" / "Weekday average" / "Simple average"), split in each bar's title and a "Haircuts · Cosmetics" line under the total. Neumorphic style kept.
- `forecast.controller.ts`: comment text only (no NeuralProphet mention); timeout can stay.
- README (forecast), root CLAUDE.md forecast section: update.

## Removal of NeuralProphet (last, after verification)
- Remove the NeuralProphet path from `app/forecast.py` and `neuralprophet` from `requirements.txt`; delete `lightning_logs/` (gitignored, local only).
- backtest.py keeps its optional NP column (skipped when not installed), so the comparison remains possible in a separate venv.
- evaluate.py still imports neuralprophet — it is left untouched as agreed and will need NP installed to run; flagged to the user.

## Verification
- `venv/bin/python -m pytest`-free checks: a small `tests/test_features.py` (payday anchors incl. "last" and month wrap, day rules: open+no sales = 0, closed excluded, unknown+no sales excluded, lags) run with `python -m unittest`.
- Start Flask, `curl /forecast/mulanje?horizon=7` → 7 points from tomorrow, model `naive` or `weekday_avg` on real data, parts sum to revenue.
- `backtest.py mulanje` (real only: insufficient-data message) and `--include-seed` (numbers, labelled demo).
- API: `npm run migrate`, toggle shift / shop closed via the UI and curl; forecast through `/api/forecast/mulanje` as owner and manager.
- Web: `npm run build`; screenshot the forecast card.
- Commit locally on the current branch; no push.
