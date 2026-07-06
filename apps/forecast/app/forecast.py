from datetime import date, timedelta
from typing import TypedDict


class ForecastPoint(TypedDict):
    date: str
    revenue: int


class ForecastResult(TypedDict):
    model: str
    forecast: list[ForecastPoint]


def _neuralprophet_available() -> bool:
    try:
        import neuralprophet  # noqa: F401
    except ImportError:
        return False
    return True


def revenue_forecast(history: list[tuple[str, int]], horizon_days: int) -> ForecastResult:
    """Forecasts daily revenue `horizon_days` days into the future.

    `history` is a list of (date, total) tuples, oldest first (see
    `db.fetch_daily_revenue`). Falls back to a naive (mean-of-history)
    forecast when NeuralProphet isn't installed or there isn't enough
    history (< 14 points) to fit a model.

    The returned horizon always starts tomorrow: when history ends before
    today (e.g. only seeded data from a past month), the model predicts
    across the gap and those catch-up days are discarded.
    """
    if len(history) >= 14 and _neuralprophet_available():
        import pandas as pd
        from neuralprophet import NeuralProphet, set_random_seed

        last_date = date.fromisoformat(history[-1][0])
        gap_days = max(0, (date.today() - last_date).days)

        set_random_seed(42)
        df = pd.DataFrame(history, columns=["ds", "y"])
        df["ds"] = pd.to_datetime(df["ds"])
        model = NeuralProphet(daily_seasonality=False, weekly_seasonality=True, yearly_seasonality=False)
        model.fit(df, freq="D", progress=None)
        future = model.make_future_dataframe(df, periods=gap_days + horizon_days)
        forecast_df = model.predict(future)
        tail = forecast_df.tail(horizon_days)
        points: list[ForecastPoint] = [
            {"date": row.ds.date().isoformat(), "revenue": max(0, round(float(row.yhat1)))}
            for row in tail.itertuples()
        ]
        return {"model": "neuralprophet", "forecast": points}

    return _naive_forecast(history, horizon_days)


def _naive_forecast(history: list[tuple[str, int]], horizon_days: int) -> ForecastResult:
    mean_revenue = round(sum(total for _, total in history) / len(history)) if history else 0
    last_date = date.fromisoformat(history[-1][0]) if history else date.today()
    start = max(last_date, date.today())

    forecast: list[ForecastPoint] = [
        {"date": (start + timedelta(days=offset)).isoformat(), "revenue": mean_revenue}
        for offset in range(1, horizon_days + 1)
    ]
    return {"model": "naive", "forecast": forecast}
