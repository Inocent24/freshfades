import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, InitialAvatar } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { fetchWeeklyCommissions, type BarberCommission } from "@/lib/commissions"
import { LEADERBOARD, OWNER_STAFF } from "@/components/owner/owner-data"
import { OwnerManageUsers } from "@/components/owner/OwnerManageUsers"

const LEADERBOARD_GRID = "grid grid-cols-[32px_1.5fr_1fr_1fr_1fr_1fr] items-center gap-2"

function StatRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-xs font-bold tabular-nums text-foreground">{value}</span>
        </div>
    )
}

export function OwnerStaff() {
    // 30% commission per barber this week, across all branches — from GET /api/payments/commissions.
    const [commissions, setCommissions] = useState<BarberCommission[] | null>(null)
    const [commissionsFailed, setCommissionsFailed] = useState(false)

    useEffect(() => {
        fetchWeeklyCommissions()
            .then(setCommissions)
            .catch(() => setCommissionsFailed(true))
    }, [])

    const commissionValue = (name: string): React.ReactNode => {
        if (commissionsFailed) return <span className="text-muted-foreground">unavailable</span>
        if (!commissions) return <span className="text-muted-foreground">…</span>
        return formatMk(commissions.find((c) => c.barber === name)?.commission ?? 0)
    }

    return (
        <div>
            <OwnerManageUsers />

            <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
                {OWNER_STAFF.map((member) => (
                    <Card key={member.name} className="p-[22px]">
                        <div className="mb-[18px] flex items-center gap-3.5">
                            <InitialAvatar initial={member.initial} size={48} />
                            <div className="flex-1">
                                <p className="text-sm font-bold text-foreground">{member.name}</p>
                                <p className="mt-0.5 text-[11px] text-muted-foreground">{member.role}</p>
                            </div>
                            <Badge tone={member.activeTone}>{member.activeLabel}</Badge>
                        </div>
                        <div className="flex flex-col gap-2.5">
                            <StatRow label="Today's clients" value={member.clientsToday} />
                            <StatRow label="Revenue today" value={member.revenueToday} />
                            <StatRow
                                label="Avg rating"
                                value={
                                    <span className="flex items-center gap-1">
                                        <span className="text-primary">★</span>
                                        {member.rating}
                                    </span>
                                }
                            />
                            <div className="flex justify-between">
                                <span className="text-xs text-muted-foreground">No-shows flagged</span>
                                <span className={cn("text-xs font-bold", member.noShowsClass)}>{member.noShows}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-xs text-muted-foreground">Commission this week (all branches)</span>
                                <span className="text-xs font-bold tabular-nums text-primary">
                                    {commissionValue(member.name)}
                                </span>
                            </div>
                        </div>
                        <div className="mt-4">
                            <div className="mb-[5px] flex justify-between">
                                <span className="text-[10px] text-muted-foreground">Weekly target</span>
                                <span className="text-[10px] font-semibold text-foreground">{member.targetPct}%</span>
                            </div>
                            <div className="h-[5px] overflow-hidden rounded-[3px] bg-muted">
                                <div
                                    className={cn("h-full rounded-[3px]", member.targetPct > 70 ? "bg-primary" : "bg-primary/60")}
                                    style={{ width: `${member.targetPct}%` }}
                                />
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Leaderboard */}
            <Card className="p-[22px]">
                <h3 className="mb-[18px] font-sans text-sm font-bold text-foreground">Performance Leaderboard — This Week</h3>
                <div className={`${LEADERBOARD_GRID} rounded-t-lg bg-muted px-4 py-2.5`}>
                    {["#", "BARBER", "CLIENTS", "REVENUE", "RATING", "RETENTION"].map((header) => (
                        <span key={header} className="text-[10px] font-bold tracking-[0.5px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {LEADERBOARD.map((row) => (
                    <div key={row.rank} className={`${LEADERBOARD_GRID} border-b border-muted px-4 py-3.5 last:border-b-0`}>
                        <span className={cn("text-sm font-bold", row.rankClass)}>{row.rank}</span>
                        <div className="flex items-center gap-[9px]">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                                <span className="text-xs font-bold text-primary">{row.initial}</span>
                            </div>
                            <span className="text-[13px] font-semibold text-foreground">{row.name}</span>
                        </div>
                        <span className="text-[13px] font-semibold text-foreground">{row.clients}</span>
                        <span className="text-[13px] font-semibold tabular-nums text-foreground">{row.revenue}</span>
                        <span className="flex items-center gap-[3px] text-[13px] font-semibold text-foreground">
                            <span className="text-primary">★</span>
                            {row.rating}
                        </span>
                        <span className="text-[13px] font-semibold text-green-600">{row.retention}</span>
                    </div>
                ))}
            </Card>
        </div>
    )
}
