import { useState } from "react"
import { Badge, Card, type BadgeTone } from "@/components/dashboard/primitives"
import { AUDIT_ACTION_LABEL, type AuditAction, type AuditEntry } from "@/lib/audit"
import { downloadCsv } from "@/lib/csv"
import { BRANCHES } from "@/constants/branches"

const ACTION_TONE: Record<AuditAction, BadgeTone> = {
    payment_recorded: "green",
    product_sale_recorded: "gold",
    payment_deleted: "red",
    inventory_updated: "amber",
    clock_in: "blue",
    clock_out: "neutral",
    walkin_added: "blue",
    walkin_seated: "green",
    walkin_removed: "neutral",
    booking_created: "blue",
    inventory_low: "amber",
}

function branchName(branchId: string): string {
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
        ? "grid grid-cols-[110px_90px_1fr_110px_2.4fr] items-center gap-2"
        : "grid grid-cols-[110px_90px_110px_2.4fr] items-center gap-2"

    const exportCsv = () => {
        downloadCsv(
            `freshfades-audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
            ["Timestamp", "Actor", "Branch", "Action", "Description"],
            filtered.map((entry) => [
                new Date(entry.timestamp).toLocaleString("en-GB"),
                entry.actor,
                branchName(entry.branchId),
                AUDIT_ACTION_LABEL[entry.action],
                entry.description,
            ]),
        )
    }

    return (
        <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h3 className="font-sans text-sm font-bold text-foreground">Audit Log</h3>
                <div className="flex items-center gap-2.5">
                    {allowBranchFilter && (
                        <select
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
                        className="cursor-pointer rounded-md border-none bg-foreground px-4 py-2 text-[11px] font-bold tracking-[1px] text-primary disabled:cursor-default disabled:opacity-40"
                    >
                        EXPORT CSV ↓
                    </button>
                </div>
            </div>
            <div className={`${grid} border-b border-border bg-muted px-5 py-3`}>
                {(allowBranchFilter
                    ? ["TIME", "ACTOR", "BRANCH", "ACTION", "DESCRIPTION"]
                    : ["TIME", "ACTOR", "ACTION", "DESCRIPTION"]
                ).map((header) => (
                    <span key={header} className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">
                        {header}
                    </span>
                ))}
            </div>
            {filtered.map((entry) => (
                <div key={entry.id} className={`${grid} border-b border-muted px-5 py-3 last:border-b-0`}>
                    <span className="text-xs tabular-nums text-muted-foreground">
                        {new Date(entry.timestamp).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="truncate text-xs font-semibold text-foreground">{entry.actor}</span>
                    {allowBranchFilter && (
                        <span className="truncate text-xs text-muted-foreground">{branchName(entry.branchId)}</span>
                    )}
                    <span>
                        <Badge tone={ACTION_TONE[entry.action]}>{AUDIT_ACTION_LABEL[entry.action].toUpperCase()}</Badge>
                    </span>
                    <span className="truncate text-xs text-muted-foreground" title={entry.description}>
                        {entry.description}
                    </span>
                </div>
            ))}
            {filtered.length === 0 && (
                <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No audit entries yet.</p>
            )}
        </Card>
    )
}
