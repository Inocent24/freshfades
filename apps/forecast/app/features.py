"""Daily feature table for the revenue models.

One row per calendar day. A day is either *usable* (we know what it sold,
including a genuine MK0) or *excluded* (shop closed, or no record and no
sales, i.e. we simply don't know). Excluded days keep NaN targets so they
neither drag averages to zero nor appear as lag values.
"""
import calendar
from datetime import date, datetime, timedelta
from typing import Iterable, Optional, Sequence
from zoneinfo import ZoneInfo

import holidays
import numpy as np
import pandas as pd

from .config import PAYDAY_ANCHORS, PAYDAY_WINDOW_DAYS

TARGETS = ("haircut_revenue", "cosmetics_revenue")
FEATURE_COLUMNS = [
    "day_of_week",
    *[f"dow_{i}" for i in range(7)],
    "is_payday_window",
    "is_holiday",
    "day_of_month",
    "lag_7",
    "lag_28",
]

_HOLIDAYS = holidays.country_holidays("MW")


def today_local() -> date:
    """Today's date in the shops' timezone (Africa/Blantyre)."""
    return datetime.now(ZoneInfo("Africa/Blantyre")).date()


def _anchor_date(year: int, month: int, anchor: "int | str") -> date:
    last = calendar.monthrange(year, month)[1]
    return date(year, month, last if anchor == "last" else min(int(anchor), last))


def is_payday_window(
    day: date,
    anchors: Sequence["int | str"] = tuple(PAYDAY_ANCHORS),
    window_days: int = PAYDAY_WINDOW_DAYS,
) -> bool:
    """True if `day` is within ±window_days of any payday anchor.

    Month-boundary aware: neighbouring months' anchors are checked too, so the
    1st counts as near the previous month's "last" and vice versa.
    """
    first_of_month = day.replace(day=1)
    neighbours = [first_of_month - timedelta(days=1), first_of_month, first_of_month + timedelta(days=31)]
    for ref in neighbours:
        for anchor in anchors:
            if abs((day - _anchor_date(ref.year, ref.month, anchor)).days) <= window_days:
                return True
    return False


def calendar_features(dates: Iterable[date]) -> pd.DataFrame:
    """Date-only features (no lags) for the given days."""
    days = list(dates)
    frame = pd.DataFrame({"date": pd.to_datetime(days)})
    frame["day_of_week"] = [d.weekday() for d in days]
    for i in range(7):
        frame[f"dow_{i}"] = (frame["day_of_week"] == i).astype(int)
    frame["is_payday_window"] = [int(is_payday_window(d)) for d in days]
    frame["is_holiday"] = [int(d in _HOLIDAYS) for d in days]
    frame["day_of_month"] = [d.day for d in days]
    return frame


def build_daily_table(
    split_rows: Sequence[tuple[date, int, int]],
    day_status: dict[date, str],
    today: Optional[date] = None,
) -> pd.DataFrame:
    """Continuous calendar table from the first known day through yesterday.

    `split_rows` are (day, haircut_total, cosmetics_total). `day_status` maps
    day -> 'open' | 'closed'. Today is left out (still trading); the models
    predict from today onward. Returns an empty frame when nothing is known.
    """
    today = today or today_local()
    sales = {day: (haircut, cosmetics) for day, haircut, cosmetics in split_rows}
    known = [d for d in [*sales.keys(), *day_status.keys()] if d < today]
    if not known:
        return pd.DataFrame(columns=["date", "excluded", "closed", "revenue", *TARGETS, *FEATURE_COLUMNS])

    start, end = min(known), today - timedelta(days=1)
    days = [start + timedelta(days=i) for i in range((end - start).days + 1)]

    haircut: list[float] = []
    cosmetics: list[float] = []
    excluded: list[bool] = []
    closed: list[bool] = []
    for day in days:
        status = day_status.get(day)
        has_sales = day in sales
        if status == "closed":
            usable, values = False, (np.nan, np.nan)
        elif has_sales:
            usable, values = True, sales[day]
        elif status == "open":
            usable, values = True, (0, 0)  # open but nothing sold: a real MK0
        else:
            usable, values = False, (np.nan, np.nan)  # no record, no sales: no data
        excluded.append(not usable)
        closed.append(status == "closed")
        haircut.append(values[0])
        cosmetics.append(values[1])

    table = calendar_features(days)
    table["excluded"] = excluded
    table["closed"] = closed  # excluded because the shop was explicitly closed (vs. simply no data)
    table["haircut_revenue"] = haircut
    table["cosmetics_revenue"] = cosmetics
    table["revenue"] = table["haircut_revenue"] + table["cosmetics_revenue"]
    for target in TARGETS:
        table[f"{target}_lag_7"] = table[target].shift(7)
        table[f"{target}_lag_28"] = table[target].shift(28)
    return table


def target_frame(table: pd.DataFrame, target: str) -> pd.DataFrame:
    """Feature matrix for one target, with its own lag_7 / lag_28 columns."""
    frame = table.copy()
    frame["lag_7"] = frame[f"{target}_lag_7"]
    frame["lag_28"] = frame[f"{target}_lag_28"]
    return frame[FEATURE_COLUMNS]
