import os
from typing import Optional

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL: Optional[str] = os.getenv("DATABASE_URL")


def require_database_url() -> str:
    """The database URL, or a clear startup error when it is missing."""
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL is not set. Copy .env.example to .env and set it before starting the forecast service.")
    return DATABASE_URL


# 5001 by default — macOS AirPlay Receiver listens on 5000 and answers 403,
# which made the dashboard report "Forecast service error" instead of the truth.
# FORECAST_PORT, else PORT (hosts like Render inject it), else 5001.
PORT: int = int(os.getenv("FORECAST_PORT") or os.getenv("PORT") or "5001")
# 127.0.0.1 for local runs; the Docker image sets 0.0.0.0 so the port can be published.
HOST: str = os.getenv("FORECAST_HOST", "127.0.0.1")


def _parse_payday_anchors(raw: str) -> list[int | str]:
    """Parses "1,15,25,last" into [1, 15, 25, "last"]; ignores blanks and bad tokens."""
    anchors: list[int | str] = []
    for token in raw.split(","):
        token = token.strip().lower()
        if token == "last":
            anchors.append("last")
        elif token.isdigit() and 1 <= int(token) <= 31:
            anchors.append(int(token))
    return anchors


# Days of the month that count as payday; the model sees "within ±window of an anchor".
PAYDAY_ANCHORS: list[int | str] = _parse_payday_anchors(os.getenv("PAYDAY_ANCHORS", "1,15,25,last"))
def _parse_window_days(raw: str, default: int = 2) -> int:
    """A non-negative whole number of days; anything else falls back to the default."""
    try:
        value = int(raw.strip())
    except ValueError:
        return default
    return value if value >= 0 else default


PAYDAY_WINDOW_DAYS: int = _parse_window_days(os.getenv("PAYDAY_WINDOW_DAYS", "2"))

# Model selection by number of usable real (non-seed) trading days.
# < MIN_DAYS_WEEKDAY_AVG -> naive, < MIN_DAYS_XGBOOST -> weekday_avg, else xgboost.
# Re-check after 2-3 months of real data.
MIN_DAYS_WEEKDAY_AVG: int = 14
MIN_DAYS_XGBOOST: int = 180
