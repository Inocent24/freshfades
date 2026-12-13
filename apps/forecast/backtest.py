"""Holdout backtest for the revenue models.

    python backtest.py <branch> [--test-days 28] [--include-seed]

Trains on everything before the last N usable days, predicts those N days and
reports MAE / RMSE / MAPE (non-zero days only) on total daily revenue for the
weekday-average and XGBoost models, plus NeuralProphet when installed (this is
the only place NeuralProphet is still used). Writes backtest_results.csv.

Demo (seed) rows are excluded by default. --include-seed exists only to
exercise the pipeline on demo data and labels its output DEMO DATA.
"""
import argparse
import sys
from datetime import timedelta
from importlib.util import find_spec

import numpy as np
import pandas as pd

from app.db import fetch_branch_days, fetch_daily_split
from app.features import build_daily_table
from app.forecast import weekday_avg_predict, xgboost_predict

RESULTS_FILE = "backtest_results.csv"


def neuralprophet_predict(train: pd.DataFrame, dates: list) -> dict:
    from neuralprophet import NeuralProphet, set_random_seed

    set_random_seed(42)
    usable = train[~train["excluded"]]
    df = pd.DataFrame({"ds": usable["date"], "y": usable["revenue"]})
    model = NeuralProphet(daily_seasonality=False, weekly_seasonality=True, yearly_seasonality=False)
    model.fit(df, freq="D", progress=None)
    last = df["ds"].max().date()
    future = model.make_future_dataframe(df, periods=(max(dates) - last).days)
    forecast = model.predict(future).set_index("ds")
    by_day = {ts.date(): float(v) for ts, v in forecast["yhat1"].items()}
    return {d: max(0.0, by_day.get(d, float("nan"))) for d in dates}


def metrics(actual: np.ndarray, predicted: np.ndarray) -> dict[str, float]:
    error = predicted - actual
    nonzero = actual != 0
    mape = float(np.mean(np.abs(error[nonzero] / actual[nonzero])) * 100) if nonzero.any() else float("nan")
    return {
        "MAE": float(np.mean(np.abs(error))),
        "RMSE": float(np.sqrt(np.mean(error**2))),
        "MAPE%": mape,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("branch")
    parser.add_argument("--test-days", type=int, default=28)
    parser.add_argument("--include-seed", action="store_true")
    args = parser.parse_args()

    label = " (DEMO DATA: includes seed rows)" if args.include_seed else ""
    table = build_daily_table(
        fetch_daily_split(args.branch, include_seed=args.include_seed), fetch_branch_days(args.branch)
    )
    usable = table[~table["excluded"]] if len(table) else table
    if len(usable) < 2 * args.test_days:
        print(
            f"{args.branch}: not enough real history ({len(usable)} usable days, "
            f"need >= {2 * args.test_days} = 2x test days). Nothing to backtest."
        )
        return 0

    test_days = usable.tail(args.test_days)
    test_start, test_end = test_days["date"].min(), test_days["date"].max()
    train = table[table["date"] < test_start].reset_index(drop=True)
    if int((~train["excluded"]).sum()) < args.test_days:
        print(f"{args.branch}: not enough usable training days before the test window.")
        return 0

    dates = [(test_start + timedelta(days=i)).date() for i in range((test_end - test_start).days + 1)]
    scored = test_days["date"].dt.date.tolist()
    actual = test_days["revenue"].to_numpy(dtype=float)

    def total(prediction: dict) -> np.ndarray:
        return np.array([sum(prediction[d]) for d in scored], dtype=float)

    predictions: dict[str, np.ndarray] = {"weekday_avg": total(weekday_avg_predict(train, dates))}
    try:
        predictions["xgboost"] = total(xgboost_predict(train, dates))
    except Exception as error:  # noqa: BLE001 - e.g. libomp missing on macOS
        print(f"xgboost skipped: {type(error).__name__}: {next((l.strip() for l in reversed(str(error).splitlines()) if l.strip()), "")[:160]}", file=sys.stderr)
    if find_spec("neuralprophet") is not None:
        try:
            np_pred = neuralprophet_predict(train, dates)
            predictions["neuralprophet"] = np.array([np_pred[d] for d in scored], dtype=float)
        except Exception as error:  # noqa: BLE001 - report and carry on without the NP column
            print(f"neuralprophet skipped: {error}", file=sys.stderr)

    print(
        f"Backtest {args.branch}{label}: train {int((~train['excluded']).sum())} usable days "
        f"(to {train['date'].max().date()}), test {len(scored)} days "
        f"({test_start.date()} .. {test_end.date()})"
    )
    print(f"{'model':<14}{'MAE':>12}{'RMSE':>12}{'MAPE%':>10}")
    for name, predicted in predictions.items():
        m = metrics(actual, predicted)
        print(f"{name:<14}{m['MAE']:>12,.0f}{m['RMSE']:>12,.0f}{m['MAPE%']:>10.1f}")

    result = pd.DataFrame({"date": scored, "actual": actual, **{k: np.round(v) for k, v in predictions.items()}})
    result.insert(0, "branch", args.branch)
    result["demo_data"] = args.include_seed
    result.to_csv(RESULTS_FILE, index=False)
    print(f"Wrote {RESULTS_FILE}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
