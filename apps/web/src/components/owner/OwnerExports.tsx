import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { loadInventory } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"
import { api, apiCsv, ApiRequestError } from "@/lib/api"
import { downloadCsv, saveCsv } from "@/lib/csv"

type DateRange = "today" | "week" | "month" | "custom"

const RANGE_OPTIONS: { value: DateRange; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "custom", label: "Custom Range" },
]

const inputClass =
    "rounded-md border border-border bg-card px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary"

function isoDate(date: Date): string {
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Resolve the selected range to from/to dates; null while a custom range is incomplete. */
function rangeDates(range: DateRange, from: string, to: string): { from: string; to: string } | null {
    const now = new Date()
    if (range === "today") return { from: isoDate(now), to: isoDate(now) }
    if (range === "week") {
        const monday = new Date(now)
        monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
        return { from: isoDate(monday), to: isoDate(now) }
    }
    if (range === "month") return { from: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)), to: isoDate(now) }
    return from && to ? { from, to } : null
}

interface ExportCounts {
    payments: number
    appointments: number
}

export function OwnerExports() {
    const [range, setRange] = useState<DateRange>("today")
    const [from, setFrom] = useState("")
    const [to, setTo] = useState("")
    // Record counts in range, from GET /api/exports/summary. The result is keyed
    // by its query string so a stale response never shows for the current range.
    const [summary, setSummary] = useState<{ query: string; counts?: ExportCounts; error?: string } | null>(null)
    const [exportError, setExportError] = useState<string | null>(null)

    const dates = rangeDates(range, from, to)
    const query = dates ? `?from=${dates.from}&to=${dates.to}` : ""

    useEffect(() => {
        if (!query) return
        let cancelled = false
        api<ExportCounts>(`/exports/summary${query}`)
            .then((counts) => {
                if (!cancelled) setSummary({ query, counts })
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setSummary({
                        query,
                        error: err instanceof ApiRequestError ? err.message : "Could not load export counts.",
                    })
                }
            })
        return () => {
            cancelled = true
        }
    }, [query])

    const counts = (summary?.query === query ? summary.counts : undefined) ?? null
    const error = (summary?.query === query ? summary.error : undefined) ?? exportError

    const stamp = new Date().toISOString().slice(0, 10)

    const exportCsvFromApi = async (path: string, filename: string) => {
        try {
            saveCsv(filename, await apiCsv(path))
        } catch (err) {
            setExportError(err instanceof ApiRequestError ? err.message : "Export failed — try again.")
        }
    }

    const countLabel = (count: number | undefined, noun: string): string => {
        if (!dates) return "select a date range"
        if (count === undefined) return "counting…"
        return `${count} ${count === 1 ? noun : `${noun}s`} in range`
    }

    const inventoryRows = BRANCHES.flatMap((branch) =>
        loadInventory(`ff_inventory_${branch.id}`).map((item) => ({ branch: branch.name, ...item })),
    )

    const exports = [
        {
            title: "Revenue Report",
            description: "Every recorded payment (services and product sales) across all branches.",
            count: countLabel(counts?.payments, "payment"),
            disabled: !dates || !counts || counts.payments === 0,
            run: () => exportCsvFromApi(`/exports/revenue${query}`, `freshfades-revenue-${range}-${stamp}.csv`),
        },
        {
            title: "Appointments Report",
            description: "Appointments booked online, across all branches.",
            count: countLabel(counts?.appointments, "appointment"),
            disabled: !dates || !counts || counts.appointments === 0,
            run: () => exportCsvFromApi(`/exports/appointments${query}`, `freshfades-appointments-${range}-${stamp}.csv`),
        },
        {
            title: "Inventory Report",
            description: "Current stock snapshot per branch (date range does not apply).",
            count: `${inventoryRows.length} stock lines`,
            disabled: inventoryRows.length === 0,
            run: () =>
                downloadCsv(
                    `freshfades-inventory-${stamp}.csv`,
                    ["Branch", "Product", "Category", "In Stock", "Sell Price (MK)"],
                    inventoryRows.map((row) => [row.branch, row.name, row.category, row.stock, row.price]),
                ),
        },
    ]

    return (
        <div>
            {/* Date range filter */}
            <Card className="mb-[18px] flex flex-wrap items-center gap-2.5 px-5 py-4">
                <span className="text-[10px] font-semibold tracking-[1.5px] text-muted-foreground">DATE RANGE</span>
                <div className="flex flex-wrap gap-2">
                    {RANGE_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            onClick={() => setRange(option.value)}
                            className={cn(
                                "cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold",
                                range === option.value
                                    ? "border-none bg-primary text-primary-foreground"
                                    : "border border-border bg-card text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
                {range === "custom" && (
                    <div className="flex items-center gap-2">
                        <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={inputClass} />
                        <span className="text-xs text-muted-foreground">to</span>
                        <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className={inputClass} />
                    </div>
                )}
            </Card>

            {error && (
                <Card className="mb-[18px] px-5 py-4">
                    <p className="text-[13px] font-medium text-red-600">{error}</p>
                </Card>
            )}

            {/* Export cards */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
                {exports.map((item) => (
                    <Card key={item.title} className="flex flex-col p-[22px]">
                        <h3 className="mb-1 font-sans text-sm font-bold text-foreground">{item.title}</h3>
                        <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">{item.description}</p>
                        <p className="mb-4 text-xs font-semibold text-foreground">{item.count}</p>
                        <button
                            onClick={item.run}
                            disabled={item.disabled}
                            className={cn(
                                "mt-auto w-full rounded-md border-none py-2.5 text-[11px] font-bold tracking-[1.5px]",
                                item.disabled
                                    ? "cursor-not-allowed bg-border text-muted-foreground"
                                    : "cursor-pointer bg-foreground text-primary hover:brightness-110",
                            )}
                        >
                            EXPORT CSV ↓
                        </button>
                    </Card>
                ))}
            </div>
        </div>
    )
}
