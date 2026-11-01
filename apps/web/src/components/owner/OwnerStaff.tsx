import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { fetchWeeklyCommissions, type BarberCommission } from "@/lib/commissions"
import { BRANCHES } from "@/constants/branches"
import { OwnerManageUsers } from "@/components/owner/OwnerManageUsers"

const LEADERBOARD_GRID = "grid grid-cols-[32px_1.5fr_1fr_1fr_1fr_1fr] items-center gap-2"

const RANK_CLASSES = ["text-primary", "text-foreground", "text-muted-foreground"]

export function OwnerStaff() {
    // Commission per barber per branch this week — from GET /api/payments/commissions.
    // Rate is a fixed branch policy (BRANCH_COMMISSION_RATES on the API), not editable here.
    const [commissions, setCommissions] = useState<BarberCommission[] | null>(null)
    const [commissionsFailed, setCommissionsFailed] = useState(false)

    useEffect(() => {
        fetchWeeklyCommissions()
            .then(setCommissions)
            .catch(() => setCommissionsFailed(true))
    }, [])

    return (
        <div>
            <OwnerManageUsers />

            {/* Leaderboard — this week's recorded service payments, all branches */}
            <Card className="p-[22px]">
                <h3 className="mb-[18px] font-sans text-sm font-bold text-foreground">Performance Leaderboard — This Week</h3>
                {commissionsFailed && (
                    <p className="text-[13px] font-medium text-red-600">Could not load this week's commissions.</p>
                )}
                {!commissionsFailed && !commissions && (
                    <p className="text-[13px] text-muted-foreground">Loading leaderboard…</p>
                )}
                {commissions && (
                    <>
                        <div className={`${LEADERBOARD_GRID} rounded-t-lg bg-muted px-4 py-2.5`}>
                            {["#", "BARBER", "SERVICES", "REVENUE", "COMMISSION", "RATE"].map((header) => (
                                <span key={header} className="text-[11px] font-bold tracking-[0.5px] text-muted-foreground">
                                    {header}
                                </span>
                            ))}
                        </div>
                        {[...commissions]
                            .sort((a, b) => b.revenue - a.revenue)
                            .map((row, index) => {
                                const branchName = BRANCHES.find((b) => b.id === row.branchId)?.name ?? row.branchId
                                return (
                                    <div
                                        key={`${row.barber}-${row.branchId}`}
                                        className={`${LEADERBOARD_GRID} border-b border-muted px-4 py-3.5 last:border-b-0`}
                                    >
                                        <span className={cn("text-sm font-bold", RANK_CLASSES[index] ?? "text-muted-foreground")}>
                                            {index + 1}
                                        </span>
                                        <div className="flex items-center gap-[9px]">
                                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                                                <span className="text-xs font-bold text-primary">{row.barber[0]}</span>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-[13px] font-semibold text-foreground">{row.barber}</p>
                                                <p className="truncate text-[11px] text-muted-foreground">{branchName}</p>
                                            </div>
                                        </div>
                                        <span className="text-[13px] font-semibold text-foreground">{row.services}</span>
                                        <span className="text-[13px] font-semibold tabular-nums text-foreground">{formatMk(row.revenue)}</span>
                                        <span className="text-[13px] font-semibold tabular-nums text-primary">{formatMk(row.commission)}</span>
                                        <span className="text-[13px] font-semibold text-muted-foreground">{row.rate}%</span>
                                    </div>
                                )
                            })}
                    </>
                )}
            </Card>
        </div>
    )
}
