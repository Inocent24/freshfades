from datetime import date, timedelta
from typing import Optional, TypedDict

import numpy as np
import pandas as pd

from .config import MIN_DAYS_WEEKDAY_AVG, MIN_DAYS_XGBOOST
from .features import FEATURE_COLUMNS, TARGETS, calendar_features, today_local

# Mean of the same weekday over this many most-recent weeks.
WEEKDAY_AVG_WEEKS = 8

XGB_PARAMS = dict(
    max_depth=3,
    n_estimators=300,
    learning_rate=0.05,
    subsample=0.8,
    min_child_weight=2,
    reg_lambda=1,
    random_state=42,
)


class ForecastPoint(TypedDict):
    date: str
    revenue: int
    haircut_revenue_forecast: int
    cosmetics_revenue_forecast: int


class ForecastResult(TypedDict):
    model: str
    forecast: list[ForecastPoint]


Prediction = dict[date, tuple[float, float]]  # day -> (haircut, cosmetics)


def _usable(table: pd.DataFrame) -> pd.DataFrame:
    return table[~table["excluded"]]


def closed_weekdays(table: pd.DataFrame) -> set[int]:
    """Weekdays with closed-day records but no usable (trading) day at all, e.g. a shop that never opens on Sundays."""
    if table.empty or "closed" not in table:
        return set()
    usable_days = set(_usable(table)["day_of_week"])
    return {int(d) for d in table.loc[table["closed"], "day_of_week"].unique()} - {int(d) for d in usable_days}


def naive_predict(table: pd.DataFrame, dates: list[date]) -> Prediction:
    """Mean of all usable days, per target."""
    usable = _usable(table)
    means = tuple(float(usable[t].mean()) if len(usable) else 0.0 for t in TARGETS)
    return {d: means for d in dates}  # type: ignore[misc]


def weekday_avg_predict(table: pd.DataFrame, dates: list[date]) -> Prediction:
    """Per target, mean of the same weekday over the last 8 usable weeks.

    A weekday with no usable data falls back to the overall mean, unless the shop
    was recorded closed on it (and never traded), which forecasts 0.
    """
    usable = _usable(table)
    if usable.empty:
        return {d: (0.0, 0.0) for d in dates}
    closed = closed_weekdays(table)
    cutoff = usable["date"].max() - pd.Timedelta(weeks=WEEKDAY_AVG_WEEKS)
    recent = usable[usable["date"] > cutoff]
    overall = {t: float(usable[t].mean()) for t in TARGETS}

    prediction: Prediction = {}
    for d in dates:
        if d.weekday() in closed:
            prediction[d] = (0.0, 0.0)
            continue
        same = recent[recent["day_of_week"] == d.weekday()]
        if same.empty:
            same = usable[usable["day_of_week"] == d.weekday()]
        prediction[d] = tuple(  # type: ignore[assignment]
            float(same[t].mean()) if len(same) else overall[t] for t in TARGETS
        )
    return prediction


def xgboost_predict(table: pd.DataFrame, dates: list[date]) -> Prediction:
    """Two XGBoost regressors (haircuts, cosmetics) with recursive prediction.

    Predicts day by day from the day after the table ends through the last
    requested date, feeding each prediction back in so lag_7 / lag_28 beyond
    known data use predicted values. Returns only the requested dates.
    """
    from xgboost import XGBRegressor

    from .features import target_frame

    usable_mask = ~table["excluded"]
    models: dict[str, XGBRegressor] = {}
    for target in TARGETS:
        features = target_frame(table, target)
        model = XGBRegressor(**XGB_PARAMS)
        model.fit(features[usable_mask], table.loc[usable_mask, target])
        models[target] = model

    series = {t: dict(zip(table["date"].dt.date, table[t])) for t in TARGETS}
    last_known = table["date"].max().date()
    wanted = set(dates)
    end = max(dates)

    prediction: Prediction = {}
    day = last_known + timedelta(days=1)
    while day <= end:
        row = calendar_features([day])
        values: list[float] = []
        for target in TARGETS:
            row["lag_7"] = series[target].get(day - timedelta(days=7), np.nan)
            row["lag_28"] = series[target].get(day - timedelta(days=28), np.nan)
            predicted = max(0.0, float(models[target].predict(row[FEATURE_COLUMNS])[0]))
            series[target][day] = predicted
            values.append(predicted)
        if day in wanted:
            prediction[day] = (values[0], values[1])
        day += timedelta(days=1)
    return prediction


def choose_model(usable_days: int) -> str:
    if usable_days >= MIN_DAYS_XGBOOST:
        return "xgboost"
    if usable_days >= MIN_DAYS_WEEKDAY_AVG:
        return "weekday_avg"
    return "naive"


def revenue_forecast(table: pd.DataFrame, horizon_days: int, today: Optional[date] = None) -> ForecastResult:
    """Forecasts daily revenue for the `horizon_days` days starting tomorrow.

    `table` comes from `features.build_daily_table`. The model is chosen by the
    number of usable real days: naive (< 14), weekday_avg (14-179), xgboost
    (>= 180). Each point carries a haircut / cosmetics split that sums exactly
    to `revenue` (both parts are rounded and clipped at 0 first).
    """
    today = today or today_local()
    dates = [today + timedelta(days=offset) for offset in range(1, horizon_days + 1)]
    usable_days = int((~table["excluded"]).sum()) if len(table) else 0
    model = choose_model(usable_days)

    if model == "xgboost":
        prediction = xgboost_predict(table, dates)
        # Trees extrapolate poorly for a weekday they never saw trading: keep it at 0.
        closed = closed_weekdays(table)
        prediction = {d: (0.0, 0.0) if d.weekday() in closed else values for d, values in prediction.items()}
    elif model == "weekday_avg":
        prediction = weekday_avg_predict(table, dates)
    else:
        prediction = naive_predict(table, dates)

    points: list[ForecastPoint] = []
    for d in dates:
        haircut = max(0, round(prediction[d][0]))
        cosmetics = max(0, round(prediction[d][1]))
        points.append(
            {
                "date": d.isoformat(),
                "revenue": haircut + cosmetics,
                "haircut_revenue_forecast": haircut,
                "cosmetics_revenue_forecast": cosmetics,
            }
        )
    return {"model": model, "forecast": points}
