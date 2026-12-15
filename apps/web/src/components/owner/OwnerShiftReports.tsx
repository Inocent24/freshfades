import { useEffect, useState } from "react"
import { Card, Skeleton } from "@/components/dashboard/primitives"
import { EmptyState, TableRow } from "@/components/dashboard/table"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { fetchShiftReports, type ShiftReport } from "@/lib/shift-reports"

const branchName = (branchId: string) => BRANCHES.find((b) => b.id === branchId)?.name ?? branchId

function formatDay(day: string): string {
    const [year, month, date] = day.split("-").map(Number)
    return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    })
}

function formatSent(iso: string): string {
    const date = new Date(iso)
    return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
}

function ReportNote({ label, text }: { label: string; text: string | null }) {
    if (!text || !text.trim()) return null
    return (
        <div>
            <p className="mb-0.5 text-[11px] font-medium text-muted-foreground">{label}</p>
            <p className="whitespace-pre-wrap break-words text-[13px] text-foreground">{text}</p>
        </div>
    )
}

export function OwnerShiftReports() {
    const [branchFilter, setBranchFilter] = useState<"all" | string>("all")
    const [reports, setReports] = useState<ShiftReport[] | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        fetchShiftReports(branchFilter === "all" ? undefined : branchFilter)
            .then((loaded) => {
                if (cancelled) return
                setReports([...loaded].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
            })
            .catch((err: unknown) => {
                if (cancelled) return
                setError(err instanceof ApiRequestError ? err.message : "Could not load the shift reports.")
            })
        return () => {
            cancelled = true
        }
    }, [branchFilter])

    return (
        <Card className="mb-5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h2 className="font-sans text-sm font-bold text-foreground">Shift reports</h2>
                <select
                    aria-label="Filter by branch"
                    value={branchFilter}
                    onChange={(e) => {
                        setReports(null)
                        setError(null)
                        setBranchFilter(e.target.value)
                    }}
                    className="cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                >
                    <option value="all">All Branches</option>
                    {BRANCHES.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>
            </div>
            {error ? (
                <p role="alert" className="px-5 py-6 text-[13px] text-destructive">{error}</p>
            ) : reports === null ? (
                <div className="space-y-2.5 p-5">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Skeleton key={index} className="h-24 w-full" />
                    ))}
                </div>
            ) : reports.length === 0 ? (
                <EmptyState message="No shift reports yet." />
            ) : (
                reports.map((report, index) => (
                    <TableRow key={report.id} index={index} className="flex flex-col gap-3">
                        <div>
                            <p className="text-[13px] font-semibold text-foreground">
                                {branchName(report.branchId)} · {formatDay(report.day)}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Sent by {report.submittedBy} · {formatSent(report.createdAt)}
                            </p>
                        </div>
                        <dl className="grid grid-cols-3 gap-2 max-[420px]:grid-cols-1">
                            {[
                                { label: "Revenue", value: formatMk(report.revenue) },
                                { label: "Payments", value: String(report.paymentsCount) },
                                { label: "No-shows", value: String(report.noShows) },
                            ].map((stat) => (
                                <div key={stat.label} className="rounded-lg bg-muted/50 px-3 py-2 max-[420px]:flex max-[420px]:items-center max-[420px]:justify-between">
                                    <dt className="text-[11px] text-muted-foreground">{stat.label}</dt>
                                    <dd className="text-[13px] font-bold tabular-nums text-foreground">{stat.value}</dd>
                                </div>
                            ))}
                        </dl>
                        <ReportNote label="Issues / Incidents" text={report.issues} />
                        <ReportNote label="Inventory Requests" text={report.inventoryRequests} />
                        <ReportNote label="General Notes" text={report.notes} />
                    </TableRow>
                ))
            )}
        </Card>
    )
}
