import { api } from "@/lib/api"

// Owner-facing revenue forecast, proxied through GET /api/forecast/:branchId
// to the Flask forecast service (apps/forecast).

export interface ForecastPoint {
    date: string
    revenue: number
    /** Split of `revenue` (the two parts sum exactly to it). */
    haircut_revenue_forecast?: number
    cosmetics_revenue_forecast?: number
}

export interface ForecastResponse {
    branchId: string
    model: "naive" | "weekday_avg" | "xgboost"
    forecast: ForecastPoint[]
}

export function fetchForecast(branchId: string): Promise<ForecastResponse> {
    return api<ForecastResponse>(`/forecast/${branchId}`)
}
