import { api } from "@/lib/api"

// Owner-facing revenue forecast, proxied through GET /api/forecast/:branchId
// to the Flask/NeuralProphet service (apps/forecast).

export interface ForecastPoint {
    date: string
    revenue: number
}

export interface ForecastResponse {
    branchId: string
    model: "naive" | "neuralprophet"
    forecast: ForecastPoint[]
}

export function fetchForecast(branchId: string): Promise<ForecastResponse> {
    return api<ForecastResponse>(`/forecast/${branchId}`)
}
