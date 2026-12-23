import { useEffect, useState } from "react"
import { Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { cn } from "@/lib/utils"
import { ListPlaceholder } from "@/components/dashboard/TopSellers"
import { ApiRequestError } from "@/lib/api"
import { fetchRevenueBreakdown, type RevenueBreakdownItem, type RevenueBreakdownResponse } from "@/lib/payments"
import { formatDate } from "@/lib/dates"

type Range = "month" | "30d" | "90d"
const RANGES: Range[] = ["month", "30d", "90d"]
const RANGE_LABELS: Record<Range, string> = { month: "This month", "30d": "Last 30 days", "90d": "Last 90 days" }

/** Cutoff date for a range; undefined lets the API default to month start. */
function sinceFor(range: Range): string | undefined {
    if (range === "month") return undefined
    const date = new Date()
    date.setDate(date.getDate() - (range === "30d" ? 30 : 90))
    return date.toISOString().slice(0, 10)
}

function BreakdownColumn({
    heading,
    items,
    unitLabel,
    emptyNoun,
}: {
    heading: string
    items: RevenueBreakdownItem[]
    unitLabel: (count: number) => string
    emptyNoun: string
}) {
    if (items.length === 0) {
        return (
            <div>
                <h3 className="mb-3 text-xs font-medium text-muted-foreground">{heading}</h3>
                <p className="py-4 text-[13px] text-muted-foreground">No {emptyNoun} recorded in this period.</p>
            </div>
        )
    }
    return (
        <div>
            <h3 className="mb-3 text-xs font-medium text-muted-foreground">{heading}</h3>
            <div className="flex flex-col gap-[14px]">
                {items.map((item, index) => {
                    // Royal Gold accent on the top earner of each panel.
                    const isTop = index === 0
                    return (
                        <div key={item.name} className={cn(isTop && "-mx-3 rounded-lg bg-primary/[0.07] px-3 py-2.5")}>
                            <div className="mb-[7px] flex items-baseline justify-between gap-2 sm:items-center">
                                <span className="flex min-w-0 items-baseline gap-2 sm:items-center">
                                    <span
                                        className={cn(
                                            "w-4 shrink-0 text-[12px] font-bold",
                                            isTop ? "text-primary" : "text-muted-foreground",
                                        )}
                                    >
                                        {index + 1}
                                    </span>
                                    <span className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-2">
                                        <span
                                            className={cn(
                                                "text-[13px] font-semibold sm:truncate",
                                                isTop ? "text-primary" : "text-foreground",
                                            )}
                                        >
                                            {item.name}
                                        </span>
                                        <span className="shrink-0 text-[12px] text-muted-foreground">{unitLabel(item.count)}</span>
                                    </span>
                                </span>
                                <span className="shrink-0 text-[13px] font-bold tabular-nums text-foreground">
                                    {formatMk(item.revenue)}
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-[4px] bg-muted">
                                <div className="h-full rounded-[4px] bg-primary" style={{ width: `${item.percentage}%` }} />
                            </div>
                            <p className="mt-[5px] text-[12px] text-muted-foreground">{item.percentage}% of revenue</p>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

/**
 * Top 5 services and products ranked by revenue share, over a selectable range.
 * The API scopes managers to their own branch via the JWT; owners see all branches.
 */
export function RevenueBreakdown({ scopeLabel = "all branches" }: { scopeLabel?: string }) {
    const [range, setRange] = useState<Range>("month")
    const [data, setData] = useState<RevenueBreakdownResponse | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        fetchRevenueBreakdown({ since: sinceFor(range) })
            .then((response) => {
                setData(response)
                setError(null)
            })
            .catch((err) =>
                setError(err instanceof ApiRequestError ? err.message : "Could not load the revenue breakdown."),
            )
    }, [range])

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p className="text-[13px] font-medium text-destructive">{error}</p>
            </Card>
        )
    }

    return (
        <Card className="p-[22px]">
            <div className="mb-[18px] flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-sans text-sm font-bold text-foreground">Revenue breakdown</h2>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                        Top earners by revenue share, {scopeLabel}{data ? ` · since ${formatDate(data.since)}` : ""}
                    </p>
                </div>
                <div className="flex shrink-0 rounded-xl neu-inset p-1 max-sm:w-full">
                    {RANGES.map((option) => (
                        <button
                            key={option}
                            onClick={() => setRange(option)}
                            className={cn(
                                "cursor-pointer rounded px-2.5 py-1 text-[12px] font-semibold max-md:min-h-11 max-md:min-w-11 max-sm:flex-auto max-sm:whitespace-nowrap max-sm:px-0.5",
                                option === range ? "rounded-lg bg-card text-primary neu-raised-sm" : "text-muted-foreground",
                            )}
                        >
                            {RANGE_LABELS[option]}
                        </button>
                    ))}
                </div>
            </div>

            {!data ? (
                <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                    <p role="status" className="sr-only">Loading revenue breakdown…</p>
                    {["Services", "Products"].map((heading) => (
                        <div key={heading}>
                            <h3 className="mb-3 text-xs font-medium text-muted-foreground">{heading}</h3>
                            <ListPlaceholder />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1">
                    <BreakdownColumn
                        heading="Services"
                        items={data.services}
                        unitLabel={(count) => `${count}× performed`}
                        emptyNoun="service payments"
                    />
                    <BreakdownColumn
                        heading="Products"
                        items={data.products}
                        unitLabel={(count) => `${count} ${count === 1 ? "unit" : "units"} sold`}
                        emptyNoun="product sales"
                    />
                </div>
            )}
        </Card>
    )
}
