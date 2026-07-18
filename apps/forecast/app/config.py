import os
from typing import Optional

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL: Optional[str] = os.getenv("DATABASE_URL")
# 5001 by default — macOS AirPlay Receiver listens on 5000 and answers 403,
# which made the dashboard report "Forecast service error" instead of the truth.
PORT: int = int(os.getenv("FORECAST_PORT", "5001"))
