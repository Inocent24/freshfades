import { useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, type BadgeTone } from "@/components/dashboard/primitives"
import { TableRow, EmptyState } from "@/components/dashboard/table"
import { AUDIT_ACTION_LABEL, isAuditAction, type AuditAction, type AuditEntry } from "@/lib/audit"
import { downloadCsv } from "@/lib/csv"
import { BRANCHES } from "@/constants/branches"

const ACTION_TONE: Record<AuditAction, BadgeTone> = {
    payment_recorded: "green",
    product_sale_recorded: "gold",
    payment_deleted: "red",
    order_reverted: "red",
    inventory_updated: "amber",
    clock_in: "blue",
    clock_out: "neutral",
    barber_removed: "red",
    barber_moved: "amber",
    walkin_added: "blue",
    walkin_seated: "green",
    walkin_removed: "neutral",
    booking_created: "blue",
    inventory_low: "amber",
    shift_opened: "green",
    shift_closed: "neutral",
    shop_closed: "neutral",
    commission_viewed: "neutral",
    commission_exported: "blue",
    commission_paid: "green",
    commission_payout_voided: "red",
    gallery_photo_uploaded: "green",
    gallery_photo_deleted: "red",
    shift_report_sent: "blue",
    expense_created: "amber",
    expense_deleted: "red",
}

function actionLabel(action: string): string {
    return isAuditAction(action) ? AUDIT_ACTION_LABEL[action] : action
}

function actionTone(action: string): BadgeTone {
    return isAuditAction(action) ? ACTION_TONE[action] : "neutral"
}

function branchName(branchId: string | null): string {
    if (branchId === null || branchId === "all") return "All branches"
    return BRANCHES.find((branch) => branch.id === branchId)?.name ?? branchId
}

export function AuditLogPanel({
    entries,
    allowBranchFilter = false,
}: {
    /** Newest-first entries; manager passes one branch, owner passes all. */
    entries: AuditEntry[]
    /** Owner view: show branch column and filter dropdown. */
    allowBranchFilter?: boolean
}) {
    const [branchFilter, setBranchFilter] = useState("all")

    const filtered =
        allowBranchFilter && branchFilter !== "all"
            ? entries.filter((entry) => entry.branchId === branchFilter)
            : entries

    const grid = allowBranchFilter
        ? "grid grid-cols-[110px_90px_1fr_180px_2.4fr] items-center gap-2 max-md:grid-cols-[9rem_minmax(0,1fr)] max-md:gap-x-3 max-md:gap-y-1.5"
        : "grid grid-cols-[110px_90px_180px_2.4fr] items-center gap-2 max-md:grid-cols-[9rem_minmax(0,1fr)] max-md:gap-x-3 max-md:gap-y-1.5"

    const exportCsv = () => {
        downloadCsv(
            `freshfades-audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
            ["Timestamp", "Actor", "Branch", "Action", "Description"],
            filtered.map((entry) => [
                new Date(entry.timestamp).toLocaleString("en-GB"),
                entry.actor,
                branchName(entry.branchId),
                actionLabel(entry.action),
                entry.description,
            ]),
        )
    }

    return (
        <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h2 className="font-sans text-sm font-bold text-foreground">Audit log</h2>
                <div className="flex items-center gap-2.5">
                    {allowBranchFilter && (
                        <select
                            aria-label="Filter by branch"
                            value={branchFilter}
                            onChange={(event) => setBranchFilter(event.target.value)}
                            className="cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                        >
                            <option value="all">All Branches</option>
                            {BRANCHES.map((branch) => (
                                <option key={branch.id} value={branch.id}>{branch.name}</option>
                            ))}
                        </select>
                    )}
                    <button
                        onClick={exportCsv}
                        disabled={filtered.length === 0}
                        className="neu-btn-primary cursor-pointer rounded-xl px-4 py-2 text-[11px] font-bold disabled:cursor-default disabled:opacity-40"
                    >
                        Export CSV ↓
                    </button>
                </div>
            </div>
            <div className={cn(grid, "sticky top-0 z-10 border-b border-border bg-muted px-5 py-3 max-md:hidden")}>
                {(allowBranchFilter
                    ? ["Time", "Actor", "Branch", "Action", "Description"]
                    : ["Time", "Actor", "Action", "Description"]
                ).map((header) => (
                    <span key={header} className="text-xs font-medium text-muted-foreground">
                        {header}
                    </span>
                ))}
            </div>
            {filtered.map((entry, index) => (
                <TableRow key={entry.id} index={index} className={grid}>
                    <span className="text-xs tabular-nums text-muted-foreground max-md:col-start-1 max-md:row-start-1">
                        {new Date(entry.timestamp).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="truncate text-xs font-semibold text-foreground max-md:col-start-2 max-md:row-start-1">{entry.actor}</span>
                    {allowBranchFilter && (
                        <span className="truncate text-xs text-muted-foreground max-md:col-start-2 max-md:row-start-2">{branchName(entry.branchId)}</span>
                    )}
                    <span className="max-md:col-start-1 max-md:row-start-2">
                        <Badge tone={actionTone(entry.action)}>{actionLabel(entry.action)}</Badge>
                    </span>
                    <span className="text-xs text-muted-foreground max-md:col-span-2 max-md:row-start-3 max-md:break-words md:truncate" title={entry.description}>
                        {entry.description}
                    </span>
                </TableRow>
            ))}
            {filtered.length === 0 && <EmptyState message="No audit entries yet." />}
        </Card>
    )
}
