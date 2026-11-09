import { useEffect, useRef, useState } from "react"
import { useMediaQuery } from "@/lib/use-media-query"
import { cn } from "@/lib/utils"
import { Card, Skeleton } from "@/components/dashboard/primitives"
import { EmptyState } from "@/components/dashboard/table"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { api, apiCsv, ApiRequestError } from "@/lib/api"
import { saveCsv } from "@/lib/csv"
import { toast } from "@/lib/toast"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import {
    commissionQuery,
    markCommissionPaid,
    voidCommissionPayout,
    type CommissionBranchSubtotal,
    type CommissionPeriod,
    type CommissionReport,
    type CommissionReportRow,
    type CommissionTotals,
} from "@/lib/commissions"

const PERIOD_OPTIONS: { value: CommissionPeriod; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "this_week", label: "This week" },
    { value: "last_week", label: "Last week" },
    { value: "this_month", label: "This month" },
    { value: "custom", label: "Custom range" },
]

const inputClass =
    "rounded-md border border-border bg-card px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary"

const TABLE_GRID = "md:grid md:grid-cols-[1.6fr_1.4fr_0.8fr_1.1fr_0.7fr_1.1fr] md:items-center md:gap-2"
const TABLE_GRID_STATUS = "md:grid md:grid-cols-[1.6fr_1.4fr_0.8fr_1.1fr_0.7fr_1.1fr_1.7fr] md:items-center md:gap-2"

/** A barber's row the panel is asking the user to confirm marking paid or undoing. */
type PayoutAction = { kind: "pay" | "void"; row: CommissionReportRow }

/** Dates arrive as YYYY-MM-DD; parse and format in UTC so the viewer's time zone can't shift them. */
function formatRange(from: string, to: string): string {
    const part = (date: string, options: Intl.DateTimeFormatOptions) =>
        new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" })
    const day = (date: string) => `${part(date, { weekday: "short" })} ${part(date, { day: "numeric", month: "short" })}`
    const year = part(to, { year: "numeric" })
    return from === to ? `${day(from)} ${year}` : `${day(from)} – ${day(to)} ${year}`
}

function Stat({ label, value, className }: { label: string; value: string | number; className?: string }) {
    return (
        <div className="flex items-baseline justify-between gap-2 md:hidden">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className={cn("text-[13px] font-semibold tabular-nums text-foreground", className)}>{value}</span>
        </div>
    )
}

function formatPaidDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Blantyre" })
}

function StatusCell({
    row,
    busy,
    onAction,
}: {
    row: CommissionReportRow
    busy: boolean
    onAction: (action: PayoutAction) => void
}) {
    const payout = row.payout
    if (!payout) return null
    if (payout.status === "before_tracking") return <span className="text-xs text-muted-foreground">Before tracking</span>
    if (payout.status === "not_finished") return <span className="text-xs text-muted-foreground">Week not finished</span>
    if (payout.status === "nothing_to_pay") return <span className="text-xs text-muted-foreground">Nothing to pay</span>
    if (payout.status === "unpaid") {
        return (
            <button
                type="button"
                onClick={() => onAction({ kind: "pay", row })}
                disabled={busy}
                aria-label={`Mark ${row.barberName} as paid`}
                className="neu-btn-primary cursor-pointer rounded-xl px-3.5 py-[7px] text-[11px] font-bold disabled:cursor-default disabled:opacity-40"
            >
                Mark as paid
            </button>
        )
    }
    return (
        <div className="flex flex-col items-start gap-0.5">
            <span className="text-[13px] font-semibold tabular-nums text-foreground">Paid {formatMk(payout.amount)}</span>
            <span className="text-[11px] text-muted-foreground">
                by {payout.paidBy} · {formatPaidDate(payout.paidAt)}
            </span>
            {payout.difference > 0 && (
                <span className="text-[11px] font-semibold text-amber-700">{formatMk(payout.difference)} more owed</span>
            )}
            {payout.difference < 0 && (
                <span className="text-[11px] font-semibold text-destructive">{formatMk(-payout.difference)} overpaid</span>
            )}
            <button
                type="button"
                onClick={() => onAction({ kind: "void", row })}
                disabled={busy}
                aria-label={`Undo payout for ${row.barberName}`}
                className="cursor-pointer text-[11px] font-semibold text-muted-foreground underline-offset-2 hover:text-destructive hover:underline disabled:cursor-default disabled:opacity-40"
            >
                Undo
            </button>
        </div>
    )
}

/** Role attribute for a table part: only on the md layout, where the grid really is a table. */
function tableRole(semantic: boolean, role: "row" | "cell"): { role?: "row" | "cell" } {
    return semantic ? { role } : {}
}

function ReportRow({
    row,
    withStatus,
    busy,
    semantic,
    onAction,
}: {
    row: CommissionReportRow
    withStatus: boolean
    busy: boolean
    /** True on the md layout, where the row is a real grid row and its cells carry table roles. */
    semantic: boolean
    onAction: (action: PayoutAction) => void
}) {
    const cell = tableRole(semantic, "cell")
    return (
        <div
            {...tableRole(semantic, "row")}
            className={cn("border-b border-border/70 px-4 py-3 transition-colors hover:bg-[rgb(255_255_255/0.35)]", withStatus ? TABLE_GRID_STATUS : TABLE_GRID)}
        >
            <div className="mb-2 flex flex-col md:mb-0 md:contents">
                <span {...cell} className="truncate text-[13px] font-semibold text-foreground">{row.barberName}</span>
                <span {...cell} className="truncate text-xs text-muted-foreground">{row.branchName}</span>
            </div>
            <div className="flex flex-col gap-1 md:contents">
                <Stat label="Services" value={row.services} />
                <Stat label="Revenue" value={formatMk(row.revenue)} />
                <Stat label="Rate" value={`${row.rate}%`} />
                <Stat label="Commission" value={formatMk(row.commission)} className="text-primary" />
            </div>
            <span {...cell} className="hidden text-[13px] tabular-nums text-foreground md:block">{row.services}</span>
            <span {...cell} className="hidden text-[13px] tabular-nums text-foreground md:block">{formatMk(row.revenue)}</span>
            <span {...cell} className="hidden text-[13px] tabular-nums text-muted-foreground md:block">{row.rate}%</span>
            <span {...cell} className="hidden text-[13px] font-semibold tabular-nums text-primary md:block">{formatMk(row.commission)}</span>
            {withStatus && (
                <div {...cell} className="mt-2 md:mt-0">
                    <StatusCell row={row} busy={busy} onAction={onAction} />
                </div>
            )}
        </div>
    )
}

function SummaryRow({
    label,
    sub,
    totals,
    strong,
    withStatus,
    semantic,
}: {
    label: string
    sub?: string
    totals: CommissionTotals
    strong?: boolean
    withStatus: boolean
    semantic: boolean
}) {
    const cell = tableRole(semantic, "cell")
    return (
        <div
            {...tableRole(semantic, "row")}
            className={cn("border-b border-border/70 px-4 py-3 font-bold", strong ? "bg-muted" : "bg-muted/50", withStatus ? TABLE_GRID_STATUS : TABLE_GRID)}
        >
            <div className="mb-2 flex flex-col md:mb-0 md:contents">
                <span {...cell} className="truncate text-[13px] text-foreground">{label}</span>
                <span {...cell} className="truncate text-xs font-normal text-muted-foreground md:text-[13px]">{sub ?? ""}</span>
            </div>
            <div className="flex flex-col gap-1 md:contents">
                <Stat label="Services" value={totals.services} />
                <Stat label="Revenue" value={formatMk(totals.revenue)} />
                <Stat label="Commission" value={formatMk(totals.commission)} className="text-primary" />
            </div>
            <span {...cell} className="hidden text-[13px] tabular-nums text-foreground md:block">{totals.services}</span>
            <span {...cell} className="hidden text-[13px] tabular-nums text-foreground md:block">{formatMk(totals.revenue)}</span>
            <span {...cell} className="hidden md:block" />
            <span {...cell} className="hidden text-[13px] tabular-nums text-primary md:block">{formatMk(totals.commission)}</span>
            {withStatus && <span {...cell} className="hidden md:block" />}
        </div>
    )
}

export function BarberCommissionPanel({ allowBranchFilter = false }: { allowBranchFilter?: boolean }) {
    // null = no choice yet: the API picks the default period (Last week on Mondays) and the
    // response tells us which button to highlight.
    const [period, setPeriod] = useState<CommissionPeriod | null>(null)
    const [customFrom, setCustomFrom] = useState("")
    const [customTo, setCustomTo] = useState("")
    const [branchId, setBranchId] = useState("all")
    // Keyed by query string so a stale response never shows for the current filters.
    const [result, setResult] = useState<{ query: string; report?: CommissionReport; error?: string } | null>(null)
    const [downloadError, setDownloadError] = useState<string | null>(null)
    const firstRequest = useRef(true)
    // Bumped after a payout change so the same query is fetched again.
    const [reload, setReload] = useState(0)
    const [pending, setPending] = useState<PayoutAction | null>(null)
    const [saving, setSaving] = useState(false)

    const incompleteCustom = period === "custom" && (!customFrom || !customTo)
    const query = incompleteCustom
        ? ""
        : commissionQuery({
              period: period ?? undefined,
              from: customFrom,
              to: customTo,
              branchId: allowBranchFilter && branchId !== "all" ? branchId : undefined,
          })

    useEffect(() => {
        if (incompleteCustom) return
        let cancelled = false
        // Only the page's first request records a "viewed" audit entry; filter changes don't.
        const logView = firstRequest.current
        firstRequest.current = false
        const path = `/payments/commissions/report${query ? `${query}${logView ? "&logView=1" : ""}` : logView ? "?logView=1" : ""}`
        api<CommissionReport>(path)
            .then((report) => {
                if (!cancelled) setResult({ query, report })
            })
            .catch((err: unknown) => {
                if (cancelled) return
                if (err instanceof ApiRequestError && err.status === 401) {
                    navigate("login")
                    return
                }
                setResult({ query, error: err instanceof ApiRequestError ? err.message : "Could not load commission." })
            })
            // A payout change keeps the buttons disabled until this refetch has finished.
            .finally(() => {
                if (!cancelled) setSaving(false)
            })
        return () => {
            cancelled = true
        }
    }, [query, incompleteCustom, reload])

    const current = !incompleteCustom && result?.query === query ? result : null
    const report = current?.report ?? null
    const selected = period ?? report?.period ?? null
    const loading = !incompleteCustom && !current
    const grouped = allowBranchFilter && branchId === "all"
    // Table roles only apply on the md layout; below it the rows are stacked cards with labelled stats.
    const isMd = useMediaQuery("(min-width: 768px)")

    const choosePeriod = (value: CommissionPeriod) => {
        if (value === selected) return
        setPeriod(value)
        setDownloadError(null)
    }

    const download = async () => {
        if (!report) return
        setDownloadError(null)
        try {
            // Re-request the exact resolved range so the file always matches what is on screen.
            const csvQuery = commissionQuery({
                period: "custom",
                from: report.from,
                to: report.to,
                branchId: report.branchId ?? undefined,
            })
            saveCsv(`freshfades-commission-${report.from}-to-${report.to}.csv`, await apiCsv(`/exports/commissions${csvQuery}`))
        } catch (err) {
            if (err instanceof ApiRequestError && err.status === 401) {
                navigate("login")
                return
            }
            setDownloadError(err instanceof ApiRequestError ? err.message : "Export failed — try again.")
        }
    }

    const error = current?.error ?? downloadError
    const withStatus = report?.payoutWeek != null

    const confirmAction = async () => {
        if (!pending || !report?.payoutWeek) return
        const { kind, row } = pending
        setSaving(true)
        try {
            if (kind === "pay") {
                await markCommissionPaid({
                    barberId: row.barberId,
                    weekStart: report.payoutWeek.weekStart,
                    branchId: row.branchId,
                    expectedAmount: row.commission,
                })
                toast.success(`${row.barberName} marked as paid`)
            } else if (row.payout?.status === "paid") {
                await voidCommissionPayout(row.payout.id)
                toast.success(`Payout for ${row.barberName} undone`)
            }
        } catch (err) {
            if (err instanceof ApiRequestError && err.status === 401) {
                navigate("login")
                return
            }
            // Includes a 409 ("already marked paid", changed amount): show the server's message.
            toast.error(err instanceof ApiRequestError ? err.message : "Could not update the payout.")
        }
        // Success or failure, the report may have changed: close the dialog and refetch, keeping the
        // buttons disabled until the new report arrives.
        setPending(null)
        setReload((count) => count + 1)
    }

    const dialog = (() => {
        if (!pending || !report?.payoutWeek) return null
        const { kind, row } = pending
        const week = formatRange(report.payoutWeek.weekStart, report.payoutWeek.weekEnd)
        if (kind === "pay") {
            return {
                title: "Mark as paid?",
                message: `Mark ${row.barberName} as paid ${formatMk(row.commission)} for ${week}?`,
                confirmLabel: "Mark as paid",
                destructive: false,
            }
        }
        const amount = row.payout?.status === "paid" ? row.payout.amount : row.commission
        return {
            title: "Undo payout?",
            message: `Undo the ${formatMk(amount)} payout to ${row.barberName} for ${week}? The payout is kept in history and can be marked paid again.`,
            confirmLabel: "Undo payout",
            destructive: true,
        }
    })()

    return (
        <div>
            <Card className="mb-[18px] flex flex-wrap items-center gap-2.5 px-5 py-4">
                <span id="pay-period-label" className="text-xs font-medium text-muted-foreground">Pay period</span>
                <div role="group" aria-labelledby="pay-period-label" className="flex flex-wrap gap-2">
                    {PERIOD_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={selected === option.value}
                            onClick={() => choosePeriod(option.value)}
                            className={cn(
                                "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold",
                                selected === option.value ? "neu-btn-primary" : "neu-btn text-muted-foreground",
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
                {selected === "custom" && (
                    <div className="flex flex-wrap items-center gap-2">
                        <input type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} className={inputClass} aria-label="From date" />
                        <span className="text-xs text-muted-foreground">to</span>
                        <input type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} className={inputClass} aria-label="To date" />
                    </div>
                )}
                {allowBranchFilter && (
                    <select
                        value={branchId}
                        onChange={(event) => setBranchId(event.target.value)}
                        aria-label="Branch"
                        className="cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                    >
                        <option value="all">All branches</option>
                        {BRANCHES.map((branch) => (
                            <option key={branch.id} value={branch.id}>{branch.name}</option>
                        ))}
                    </select>
                )}
            </Card>

            {error && (
                <Card className="mb-[18px] px-5 py-4">
                    <p role="alert" className="text-[13px] font-medium text-red-700">{error}</p>
                </Card>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                    <div>
                        <h2 className="font-sans text-sm font-bold text-foreground">Barber commission</h2>
                        <p role="status" className="mt-0.5 text-xs text-muted-foreground">
                            {incompleteCustom
                                ? "Choose a start and end date."
                                : report
                                  ? formatRange(report.from, report.to)
                                  : "Loading…"}
                        </p>
                    </div>
                    <button
                        onClick={() => void download()}
                        disabled={!report}
                        className="neu-btn-primary cursor-pointer rounded-xl px-4 py-2 text-[11px] font-bold disabled:cursor-default disabled:opacity-40"
                    >
                        Download CSV ↓
                    </button>
                </div>

                {loading && (
                    <div className="space-y-2.5 p-5">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <Skeleton key={index} className="h-12 w-full" />
                        ))}
                    </div>
                )}

                {report && report.rows.length === 0 && <EmptyState message="No barbers or commission for this period." />}

                {report && report.rows.length > 0 && (
                    <div {...(isMd ? { role: "table", "aria-label": "Barber commission" } : {})}>
                        <div
                            {...(isMd ? { role: "row" } : {})}
                            className={cn("hidden rounded-t-lg bg-muted px-4 py-2.5", withStatus ? TABLE_GRID_STATUS : TABLE_GRID)}
                        >
                            {["Barber", "Branch", "Services", "Revenue", "Rate", "Commission", ...(withStatus ? ["Status"] : [])].map((header) => (
                                <span key={header} {...(isMd ? { role: "columnheader" } : {})} className="text-xs font-medium text-muted-foreground">
                                    {header}
                                </span>
                            ))}
                        </div>
                        {grouped
                            ? report.branches.map((branch: CommissionBranchSubtotal) => (
                                  <div key={branch.branchId}>
                                      {report.rows
                                          .filter((row) => row.branchId === branch.branchId)
                                          .map((row) => (
                                              <ReportRow key={`${row.barberId}|${row.branchId}`} row={row} withStatus={withStatus} busy={saving} semantic={isMd} onAction={setPending} />
                                          ))}
                                      <SummaryRow label="Subtotal" sub={branch.branchName} totals={branch} withStatus={withStatus} semantic={isMd} />
                                  </div>
                              ))
                            : report.rows.map((row) => <ReportRow key={`${row.barberId}|${row.branchId}`} row={row} withStatus={withStatus} busy={saving} semantic={isMd} onAction={setPending} />)}
                        <SummaryRow label="Total" totals={report.totals} strong withStatus={withStatus} semantic={isMd} />
                    </div>
                )}
            </Card>

            {dialog && (
                <ConfirmDialog
                    title={dialog.title}
                    message={dialog.message}
                    confirmLabel={saving ? "Saving…" : dialog.confirmLabel}
                    destructive={dialog.destructive}
                    onConfirm={() => void confirmAction()}
                    onCancel={() => {
                        if (!saving) setPending(null)
                    }}
                />
            )}
        </div>
    )
}
