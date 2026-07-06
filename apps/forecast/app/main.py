from typing import Optional

from fastapi import FastAPI
from pydantic import BaseModel, Field

from .db import fetch_daily_revenue
from .forecast import ForecastResult, revenue_forecast

app = FastAPI(title="FreshFades Forecast Service")


class RevenueForecastRequest(BaseModel):
    branchId: Optional[str] = None
    horizonDays: int = Field(default=7, ge=1, le=90)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/forecast/revenue")
def forecast_revenue(body: RevenueForecastRequest) -> ForecastResult:
    history = fetch_daily_revenue(body.branchId)
    return revenue_forecast(history, body.horizonDays)
