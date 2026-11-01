import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { ApiRequestError } from "@/lib/api"
import { fetchForecast, type ForecastResponse } from "@/lib/forecast"

export function OwnerForecast({ branchId, branchName }: { branchId: string; branchName: string }) {
    // Owner-facing 7-day revenue forecast, from GET /api/forecast/:branchId
    // (proxied to the Flask/NeuralProphet service).
    const [forecast, setForecast] = useState<ForecastResponse | null>(null)
    const [error, setError] = useState<string | null>(null)
    const requestedBranchId = useRef(branchId)

    useEffect(() => {
        requestedBranchId.current = branchId

        fetchForecast(branchId)
            .then((result) => {
                if (requestedBranchId.current !== branchId) return
                setForecast(result)
            })
            .catch((err) => {
                if (requestedBranchId.current !== branchId) return
                setError(err instanceof ApiRequestError ? err.message : "Could not load the revenue forecast.")
            })
    }, [branchId])

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p className="text-[13px] font-medium text-muted-foreground">
                    Forecast service offline — start the forecast server to enable predictions.
                </p>
            </Card>
        )
    }
    if (!forecast) {
        return (
            <Card className="px-5 py-8 text-center">
                <p className="text-[13px] text-muted-foreground">
                    Forecasting revenue… (first run can take up to a minute)
                </p>
            </Card>
        )
    }

    const maxForecast = Math.max(1, ...forecast.forecast.map((point) => point.revenue))
    const total = forecast.forecast.reduce((sum, point) => sum + point.revenue, 0)

    return (
        <Card className="p-[22px]">
            <div className="mb-[22px] flex items-center justify-between">
                <div>
                    <h3 className="mb-0.5 font-sans text-sm font-bold text-foreground">Revenue Forecast — Next 7 Days</h3>
                    <p className="text-[11px] text-muted-foreground">{branchName}</p>
                </div>
                {forecast.model === "neuralprophet" ? (
                    <Badge tone="gold">NEURALPROPHET</Badge>
                ) : (
                    <Badge tone="neutral">NAIVE BASELINE</Badge>
                )}
            </div>
            <div className="flex h-[130px] items-end gap-2 border-b border-muted pb-2">
                {forecast.forecast.map((point) => (
                    <div
                        key={point.date}
                        className="flex h-full flex-1 flex-col items-center gap-[5px]"
                        title={`${point.date} — ${formatMk(point.revenue)}`}
                    >
                        <div className="flex w-full flex-1 items-end">
                            <div
                                className={cn(
                                    "w-full rounded-t-[3px] transition-all duration-300",
                                    point.revenue === maxForecast ? "bg-primary" : "bg-primary/60",
                                )}
                                style={{ height: `${Math.round((point.revenue / maxForecast) * 100)}%` }}
                            />
                        </div>
                        <span className="text-[11px] tracking-[0.5px] text-muted-foreground">
                            {new Date(point.date).toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()}
                        </span>
                    </div>
                ))}
            </div>
            <div className="mt-3.5 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Projected next 7 days</p>
                <p className="text-lg font-bold tabular-nums text-foreground">{formatMk(total)}</p>
            </div>
        </Card>
    )
}
