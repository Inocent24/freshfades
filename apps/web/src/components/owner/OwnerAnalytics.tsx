import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { AnalyticsBarChart, AnalyticsFunnel, AnalyticsLineChart } from "@/components/dashboard/AnalyticsCharts"
import { ApiRequestError } from "@/lib/api"
import {
    fetchAnalyticsErrors,
    fetchAnalyticsSummary,
    fetchBookingFunnel,
    type AnalyticsPeriod,
    type BookingFunnel,
    type ErrorsReport,
    type EventsSummary,
} from "@/lib/analytics-api"

const PERIODS: AnalyticsPeriod[] = ["week", "month", "all"]
const PERIOD_LABELS: Record<AnalyticsPeriod, string> = { week: "This week", month: "This month", all: "All time" }

interface LoadedData {
    period: AnalyticsPeriod
    summary: EventsSummary
    funnel: BookingFunnel
    errors: ErrorsReport
}

export function OwnerAnalytics() {
    const [period, setPeriod] = useState<AnalyticsPeriod>("week")
    // Tags the loaded payload with the period it was fetched for, so "is this stale/loading"
    // can be derived from state instead of resetting state synchronously at the top of the effect.
    const [data, setData] = useState<LoadedData | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        Promise.all([fetchAnalyticsSummary(period), fetchBookingFunnel(period), fetchAnalyticsErrors(period)])
            .then(([summary, funnel, errors]) => {
                setData({ period, summary, funnel, errors })
                setError(null)
            })
            .catch((err: unknown) => {
                setError(err instanceof ApiRequestError ? err.message : "Could not load analytics.")
            })
    }, [period])

    // Tags data with the period it was loaded for, so type-narrowing (and the loading/error
    // state derivation below) is a plain null check rather than a separate boolean flag.
    const current = data && data.period === period ? data : null

    return (
        <div>
            <div className="mb-[18px] flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-sans text-base font-bold text-foreground">Analytics</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">Where visitors go, and where they get stuck</p>
                </div>
                <div className="flex shrink-0 rounded-xl neu-inset p-1">
                    {PERIODS.map((option) => (
                        <button
                            key={option}
                            onClick={() => setPeriod(option)}
                            className={cn(
                                "cursor-pointer rounded px-2.5 py-1 text-[11px] font-semibold",
                                option === period ? "rounded-lg bg-card text-primary neu-raised-sm" : "text-muted-foreground",
                            )}
                        >
                            {PERIOD_LABELS[option]}
                        </button>
                    ))}
                </div>
            </div>

            {!current && error && (
                <Card className="mb-[18px] px-5 py-4">
                    <p className="text-[13px] font-medium text-red-600">{error}</p>
                </Card>
            )}

            {!current && !error && (
                <Card className="px-5 py-8 text-center">
                    <p className="text-[13px] text-muted-foreground">Loading analytics…</p>
                </Card>
            )}

            {current && (
                <>
                    <div className="mb-[18px] grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                        <Card className="p-5">
                            <p className="mb-2.5 text-xs font-medium text-muted-foreground">Page views</p>
                            <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{current.summary.pageViews.totalViews}</p>
                            <p className="mt-1.5 text-[11px] text-muted-foreground">{current.summary.pageViews.uniqueUsers} unique visitors</p>
                        </Card>
                        <Card className="p-5">
                            <p className="mb-2.5 text-xs font-medium text-muted-foreground">Booking completion</p>
                            <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{current.funnel.completionRate}%</p>
                            <p className="mt-1.5 text-[11px] text-muted-foreground">
                                {current.funnel.stages[current.funnel.stages.length - 1].users} of {current.funnel.stages[0].users} starters finished
                            </p>
                        </Card>
                        <Card className={cn("p-5", current.errors.errorRate > 5 && "border-destructive/40 bg-destructive/5")}>
                            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                Error rate
                                {current.errors.errorRate > 5 && <span className="text-destructive">⚠</span>}
                            </p>
                            <p className={cn("font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em]", current.errors.errorRate > 5 ? "text-destructive" : "text-foreground")}>
                                {current.errors.errorRate}%
                            </p>
                            <p className="mt-1.5 text-[11px] text-muted-foreground">
                                {current.errors.recentErrors.reduce((sum, e) => sum + e.count, 0)} errors logged
                            </p>
                        </Card>
                        <Card className="p-5">
                            <p className="mb-2.5 text-xs font-medium text-muted-foreground">Total events</p>
                            <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{current.summary.totalEvents}</p>
                            <p className="mt-1.5 text-[11px] text-muted-foreground">across {current.summary.byType.length} event types</p>
                        </Card>
                    </div>

                    <div className="mb-4">
                        <AnalyticsLineChart
                            title="Daily Bookings Completed"
                            subtitle={PERIOD_LABELS[period]}
                            data={current.summary.dailyBookingsCompleted}
                        />
                    </div>

                    <div className="mb-4 grid grid-cols-2 gap-4 max-md:grid-cols-1">
                        <AnalyticsBarChart
                            title="Top 5 Services"
                            subtitle="By selection count"
                            data={current.summary.featureUsage.topServices}
                            emptyMessage="No service selections logged yet."
                        />
                        <AnalyticsBarChart
                            title="Top 5 Barbers"
                            subtitle="By booking count"
                            data={current.summary.featureUsage.topBarbers}
                            emptyMessage="No barber selections logged yet."
                        />
                    </div>

                    <div className="mb-4">
                        <AnalyticsFunnel
                            title="Booking Funnel"
                            subtitle="Unique visitors reaching each step"
                            stages={current.funnel.stages}
                        />
                    </div>

                    <Card className="overflow-hidden">
                        <div className="border-b border-border px-5 py-3.5">
                            <h3 className="text-xs font-medium text-muted-foreground">Most visited pages</h3>
                        </div>
                        {current.summary.pageViews.topPages.length === 0 ? (
                            <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No page views logged yet.</p>
                        ) : (
                            current.summary.pageViews.topPages.map((page, index) => (
                                <div
                                    key={page.page}
                                    className={cn("flex items-center justify-between border-b border-muted px-5 py-3 last:border-b-0", index % 2 === 0 && "bg-muted/40")}
                                >
                                    <span className="text-[13px] font-semibold text-foreground">{page.page}</span>
                                    <span className="text-[13px] tabular-nums text-muted-foreground">
                                        {page.views} views · {page.uniqueUsers} unique
                                    </span>
                                </div>
                            ))
                        )}
                    </Card>

                    {/* Error log is for the developer, not the owner: folded away by default. */}
                    <details className="group mt-4">
                    <summary className="w-fit cursor-pointer list-none rounded-lg px-1 py-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                        <span className="inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>{" "}
                        Technical details (for your developer)
                    </summary>
                    <Card className="mt-2 overflow-hidden">
                        <div className="border-b border-border px-5 py-3.5">
                            <h3 className="text-xs font-medium text-muted-foreground">Recent errors</h3>
                        </div>
                        {current.errors.recentErrors.length === 0 ? (
                            <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No errors logged in this period.</p>
                        ) : (
                            current.errors.recentErrors.map((err, index) => (
                                <div
                                    key={err.message}
                                    className={cn("flex items-center justify-between gap-4 border-b border-muted px-5 py-3 last:border-b-0", index % 2 === 0 && "bg-muted/40")}
                                >
                                    <span className="truncate text-[13px] font-medium text-foreground" title={err.message}>
                                        {err.message}
                                    </span>
                                    <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                                        {err.count}× · last {new Date(err.lastSeen).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                </div>
                            ))
                        )}
                    </Card>
                    </details>
                </>
            )}
        </div>
    )
}
