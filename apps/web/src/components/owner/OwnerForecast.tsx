import { useEffect, useRef, useState } from "react"
import { Badge, Card } from "@/components/dashboard/primitives"
import { AnimatedMoney, Delta } from "@/components/dashboard/MoneyMotion"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { ApiRequestError } from "@/lib/api"
import { fetchForecast, type ForecastPoint, type ForecastResponse } from "@/lib/forecast"

const MODEL_LABEL: Record<ForecastResponse["model"], string> = {
    xgboost: "XGBoost",
    weekday_avg: "Weekday average",
    naive: "Simple average",
}

/** "Sat 7 Nov" for a YYYY-MM-DD (or ISO) date string. */
function formatDayLabel(dateStr: string): string {
    const date = new Date(`${dateStr.slice(0, 10)}T12:00:00`)
    const weekday = date.toLocaleDateString("en-GB", { weekday: "short" })
    return `${weekday} ${date.getDate()} ${date.toLocaleDateString("en-GB", { month: "short" })}`
}

function splitText(point: ForecastPoint): string {
    if (point.haircut_revenue_forecast === undefined || point.cosmetics_revenue_forecast === undefined) return ""
    return ` (haircuts ${formatMk(point.haircut_revenue_forecast)}, cosmetics ${formatMk(point.cosmetics_revenue_forecast)})`
}

export function OwnerForecast({
    branchId,
    branchName,
    lastWeekTotal,
}: {
    branchId: string
    branchName: string
    /** Actual revenue over the last 7 days; enables the comparison under the projected total. */
    lastWeekTotal?: number
}) {
    // Owner-facing 7-day revenue forecast, from GET /api/forecast/:branchId
    // (proxied to the Flask forecast service).
    const [forecast, setForecast] = useState<ForecastResponse | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [hoverIndex, setHoverIndex] = useState<number | null>(null)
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
            <p className="rounded-xl neu-inset px-4 py-3 text-[13px] text-muted-foreground">
                The revenue forecast isn't available right now. It will appear here once it's back.
            </p>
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
    // First bar holding the highest value (so equal bars label only the first).
    const labelIndex = forecast.forecast.findIndex((point) => point.revenue === maxForecast)
    const total = forecast.forecast.reduce((sum, point) => sum + point.revenue, 0)
    const hasSplit = forecast.forecast.every(
        (point) => point.haircut_revenue_forecast !== undefined && point.cosmetics_revenue_forecast !== undefined,
    )
    const haircutTotal = forecast.forecast.reduce((sum, point) => sum + (point.haircut_revenue_forecast ?? 0), 0)
    const cosmeticsTotal = forecast.forecast.reduce((sum, point) => sum + (point.cosmetics_revenue_forecast ?? 0), 0)

    return (
        <Card className="p-[22px]">
            <div className="mb-[22px] flex items-center justify-between">
                <div>
                    <h3 className="mb-0.5 font-sans text-sm font-bold text-foreground">Revenue forecast — next 7 days</h3>
                    <p className="text-[11px] text-muted-foreground">{branchName}</p>
                    {forecast.model !== "xgboost" && (
                        <p className="mt-1 text-xs text-muted-foreground">
                            {forecast.model === "naive"
                                ? "Same figure every day until 14 days of real sales are recorded; then it follows each weekday."
                                : "Based on each weekday's recent sales. The full model switches on after 180 days of real sales."}
                        </p>
                    )}
                </div>
                <Badge tone={forecast.model === "xgboost" ? "gold" : "neutral"}>{MODEL_LABEL[forecast.model]}</Badge>
            </div>
            <div className="flex h-[130px] items-end gap-2 border-b border-muted pb-2">
                {forecast.forecast.map((point, index) => {
                    const dayText = formatDayLabel(point.date)
                    const barHeight = `${Math.round((point.revenue / maxForecast) * 100)}%`
                    const isLabelled = index === labelIndex
                    const split = splitText(point).trim().replace(/^\(|\)$/g, "")
                    return (
                        <div
                            key={point.date}
                            tabIndex={0}
                            aria-label={`${dayText} forecast: ${formatMk(point.revenue)}`}
                            className="flex h-full flex-1 flex-col items-center gap-[5px] rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                            onMouseEnter={() => setHoverIndex(index)}
                            onMouseLeave={() => setHoverIndex(null)}
                            onFocus={() => setHoverIndex(index)}
                            onBlur={() => setHoverIndex(null)}
                        >
                            <div className="relative flex w-full flex-1 items-end">
                                <div
                                    className="w-full rounded-t-[3px] border-2 border-dashed border-primary bg-primary/15 transition-all duration-300"
                                    style={{ height: barHeight }}
                                />
                                {isLabelled && (
                                    <span
                                        className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold tabular-nums text-foreground"
                                        style={{ bottom: `calc(${barHeight} + 3px)` }}
                                    >
                                        {formatMk(point.revenue)}
                                    </span>
                                )}
                                {hoverIndex === index && (
                                    <div
                                        className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold text-background shadow-lg"
                                        style={{ bottom: `calc(${barHeight} + ${isLabelled ? 22 : 6}px)` }}
                                    >
                                        <div>
                                            {dayText}: {formatMk(point.revenue)}
                                        </div>
                                        {split && <div className="font-normal">{split}</div>}
                                    </div>
                                )}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                {new Date(`${point.date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short" })}
                            </span>
                        </div>
                    )
                })}
            </div>
            <div className="mt-2 flex items-center gap-1.5">
                <span
                    aria-hidden="true"
                    className="inline-block h-[10px] w-[10px] rounded-[2px] border-2 border-dashed border-primary bg-primary/15"
                />
                <span className="text-[11px] text-muted-foreground">Forecast (not actual sales)</span>
            </div>
            <div className="mt-3.5 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Projected next 7 days</p>
                <p className="text-lg font-bold tabular-nums text-foreground">
                    <AnimatedMoney value={total} />
                </p>
            </div>
            {lastWeekTotal !== undefined && forecast.model !== "naive" && (
                <div className="mt-1 text-right">
                    <Delta current={total} previous={lastWeekTotal} compareLabel="last 7 days actual" />
                </div>
            )}
            {hasSplit && (
                <p className="mt-1 text-right text-[11px] tabular-nums text-muted-foreground">
                    Haircuts {formatMk(haircutTotal)} · Cosmetics {formatMk(cosmeticsTotal)}
                </p>
            )}
        </Card>
    )
}
