import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { fetchPaymentSummary, type PaymentSummaryResponse, type TopItemsByPeriod } from "@/lib/payments"

type Period = "today" | "week" | "month"
const PERIODS: Period[] = ["today", "week", "month"]
const PERIOD_LABELS: Record<Period, string> = { today: "Today", week: "This week", month: "This month" }
const PERIOD_PHRASE: Record<Period, string> = { today: "today", week: "this week", month: "this month" }

function TopItemsCard({
    title,
    subtitle,
    items,
    unitLabel,
    revenueNoun,
    emptyNoun,
    defaultPeriod,
}: {
    title: string
    subtitle: string
    items: TopItemsByPeriod
    unitLabel: (count: number) => string
    /** e.g. "service" / "product" — used in the "{pct}% of {noun} revenue" caption. */
    revenueNoun: string
    /** e.g. "service payments" / "product sales" — used in the empty-state sentence. */
    emptyNoun: string
    defaultPeriod: Period
}) {
    const [period, setPeriod] = useState<Period>(defaultPeriod)
    const rows = items[period]
    const topRevenue = Math.max(1, rows[0]?.revenue ?? 1)

    return (
        <Card className="p-[22px]">
            <div className="mb-[18px] flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-sans text-sm font-bold text-foreground">{title}</h2>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</p>
                </div>
                <div className="flex shrink-0 rounded-xl neu-inset p-1">
                    {PERIODS.map((option) => (
                        <button
                            key={option}
                            onClick={() => setPeriod(option)}
                            className={cn(
                                "cursor-pointer rounded px-2.5 py-1 text-[12px] font-semibold max-md:min-h-11 max-md:min-w-11",
                                option === period ? "rounded-lg bg-card text-primary neu-raised-sm" : "text-muted-foreground",
                            )}
                        >
                            {PERIOD_LABELS[option]}
                        </button>
                    ))}
                </div>
            </div>

            {rows.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-muted-foreground">
                    No {emptyNoun} recorded {PERIOD_PHRASE[period]} yet.
                </p>
            ) : (
                <div className="flex flex-col gap-[14px]">
                    {rows.map((row, index) => (
                        <div key={row.name}>
                            <div className="mb-[7px] flex items-baseline justify-between gap-2 sm:items-center">
                                <span className="flex min-w-0 items-baseline gap-2 sm:items-center">
                                    <span className="w-4 shrink-0 text-xs font-medium text-muted-foreground">{index + 1}</span>
                                    <span className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-2">
                                        <span className="text-[13px] font-semibold text-foreground sm:truncate">{row.name}</span>
                                        <span className="shrink-0 text-[12px] text-muted-foreground">{unitLabel(row.count)}</span>
                                    </span>
                                </span>
                                <span className="shrink-0 text-[13px] font-bold tabular-nums text-foreground">
                                    {formatMk(row.revenue)}
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-[4px] bg-muted">
                                <div
                                    className="h-full rounded-[4px] bg-primary"
                                    style={{ width: `${Math.round((row.revenue / topRevenue) * 100)}%` }}
                                />
                            </div>
                            <p className="mt-[5px] text-[12px] text-muted-foreground">
                                {row.pct}% of {revenueNoun} revenue
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    )
}

/** Placeholder rows shaped like the finished lists (four rows, the usual length), shown while data loads. */
export function ListPlaceholder({ rows = 4 }: { rows?: number }) {
    return (
        <div aria-hidden="true" className="flex flex-col gap-[14px]">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="h-[56px] rounded-lg neu-inset motion-safe:animate-pulse" />
            ))}
        </div>
    )
}

function TopItemsPlaceholder({ title, subtitle }: { title: string; subtitle: string }) {
    return (
        <Card className="p-[22px]">
            <div className="mb-[18px] flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-sans text-sm font-bold text-foreground">{title}</h2>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</p>
                </div>
                <div aria-hidden="true" className="h-[30px] w-[190px] rounded-xl neu-inset" />
            </div>
            <ListPlaceholder />
        </Card>
    )
}

export function TopSellersPanels({
    allowBranchFilter = false,
    defaultPeriod = "month",
}: {
    allowBranchFilter?: boolean
    defaultPeriod?: Period
}) {
    const [summary, setSummary] = useState<PaymentSummaryResponse | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [branchId, setBranchId] = useState("all")

    useEffect(() => {
        fetchPaymentSummary(allowBranchFilter && branchId !== "all" ? branchId : undefined)
            .then((data) => {
                setSummary(data)
                setError(null)
            })
            .catch((err) =>
                setError(err instanceof ApiRequestError ? err.message : "Could not load the top sellers."),
            )
    }, [allowBranchFilter, branchId])

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p className="text-[13px] font-medium text-destructive">{error}</p>
            </Card>
        )
    }
    return (
        <div>
            {allowBranchFilter && (
                <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="text-[15px] font-semibold text-foreground">Top sellers</h2>
                    <select aria-label="Filter by branch"
                        value={branchId}
                        onChange={(event) => setBranchId(event.target.value)}
                        className="cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                    >
                        <option value="all">All branches</option>
                        {BRANCHES.map((branch) => (
                            <option key={branch.id} value={branch.id}>{branch.name}</option>
                        ))}
                    </select>
                </div>
            )}
            {!summary ? (
                <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
                    <p role="status" className="sr-only">Loading top sellers…</p>
                    <TopItemsPlaceholder title="Top services" subtitle="Most performed, from recorded payments" />
                    <TopItemsPlaceholder title="Top products" subtitle="Best sellers, from recorded product sales" />
                </div>
            ) : (
            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
                <TopItemsCard
                    title="Top services"
                    subtitle="Most performed, from recorded payments"
                    items={summary.topServices}
                    unitLabel={(count) => `${count}× performed`}
                    revenueNoun="service"
                    emptyNoun="service payments"
                    defaultPeriod={defaultPeriod}
                />
                <TopItemsCard
                    title="Top products"
                    subtitle="Best sellers, from recorded product sales"
                    items={summary.topProducts}
                    unitLabel={(count) => `${count} ${count === 1 ? "unit" : "units"} sold`}
                    revenueNoun="product"
                    emptyNoun="product sales"
                    defaultPeriod={defaultPeriod}
                />
            </div>
            )}
        </div>
    )
}
