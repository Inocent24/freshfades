import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, InitialAvatar } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { fetchWeeklyCommissions, type BarberCommission } from "@/lib/commissions"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { fetchBarbers, updateBarberCommissionApi, type Barber } from "@/lib/staff"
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
    // Commission per barber this week, across all branches — from GET /api/payments/commissions.
    const [commissions, setCommissions] = useState<BarberCommission[] | null>(null)
    const [commissionsFailed, setCommissionsFailed] = useState(false)

    // Each barber's commission rate, across all branches — GET /api/staff/:branchId, looped per branch.
    const [barbers, setBarbers] = useState<Barber[]>([])
    const [barbersLoading, setBarbersLoading] = useState(true)
    const [barbersError, setBarbersError] = useState<string | null>(null)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editValue, setEditValue] = useState("")
    const [saveError, setSaveError] = useState<string | null>(null)

    useEffect(() => {
        fetchWeeklyCommissions()
            .then(setCommissions)
            .catch(() => setCommissionsFailed(true))
    }, [])

    useEffect(() => {
        Promise.all(BRANCHES.map((branch) => fetchBarbers(branch.id)))
            .then((results) => setBarbers(results.flat()))
            .catch((err: unknown) => setBarbersError(err instanceof ApiRequestError ? err.message : "Could not load barbers."))
            .finally(() => setBarbersLoading(false))
    }, [])

    const commissionValue = (name: string): React.ReactNode => {
        if (commissionsFailed) return <span className="text-muted-foreground">unavailable</span>
        if (!commissions) return <span className="text-muted-foreground">…</span>
        return formatMk(commissions.find((c) => c.barber === name)?.commission ?? 0)
    }

    const startEdit = (barber: Barber) => {
        setEditingId(barber.id)
        setEditValue(String(barber.commissionRate))
        setSaveError(null)
    }

    const cancelEdit = () => {
        setEditingId(null)
        setSaveError(null)
    }

    const saveEdit = async (barber: Barber) => {
        const parsed = Number(editValue)
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
            setSaveError("Enter a commission rate between 0 and 100.")
            return
        }
        try {
            const updated = await updateBarberCommissionApi(barber.id, parsed)
            setBarbers((current) => current.map((b) => (b.id === updated.id ? updated : b)))
            setEditingId(null)
            setSaveError(null)
        } catch (err) {
            setSaveError(err instanceof ApiRequestError ? err.message : "Could not update the commission rate.")
        }
    }

    return (
        <div>
            {/* Barber commission rate management — GET/PATCH /api/staff */}
            <Card className="mb-6 overflow-hidden">
                <div className="border-b border-border px-[22px] py-[18px]">
                    <h3 className="font-sans text-sm font-bold text-foreground">Barber Commission Rates</h3>
                </div>
                {barbersError ? (
                    <p className="px-[22px] py-4 text-[13px] font-medium text-red-600">{barbersError}</p>
                ) : barbersLoading ? (
                    <p className="px-[22px] py-4 text-[13px] text-muted-foreground">Loading barbers…</p>
                ) : (
                    barbers.map((barber) => {
                        const branchName = BRANCHES.find((b) => b.id === barber.branchId)?.name ?? barber.branchId
                        const isEditing = editingId === barber.id
                        return (
                            <div
                                key={barber.id}
                                className="flex items-center gap-3 border-b border-muted px-[22px] py-3.5 last:border-b-0"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-[13px] font-semibold text-foreground">{barber.name}</p>
                                    <p className="text-[11px] text-muted-foreground">{branchName}</p>
                                </div>
                                {isEditing ? (
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={editValue}
                                            onChange={(e) => setEditValue(e.target.value)}
                                            className="w-16 rounded-md border border-border bg-card px-2 py-1.5 text-[13px] text-foreground outline-none focus:border-primary"
                                        />
                                        <button
                                            onClick={() => void saveEdit(barber)}
                                            className="cursor-pointer whitespace-nowrap rounded-md border-none bg-foreground px-3 py-1.5 text-[11px] font-bold text-primary"
                                        >
                                            SAVE
                                        </button>
                                        <button
                                            onClick={cancelEdit}
                                            className="cursor-pointer whitespace-nowrap rounded-md border border-border bg-transparent px-3 py-1.5 text-[11px] text-muted-foreground"
                                        >
                                            CANCEL
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-3">
                                        <span className="text-[13px] font-bold tabular-nums text-primary">{barber.commissionRate}%</span>
                                        <button
                                            onClick={() => startEdit(barber)}
                                            className="cursor-pointer whitespace-nowrap rounded-md border border-border bg-transparent px-3 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                                        >
                                            EDIT
                                        </button>
                                    </div>
                                )}
                            </div>
                        )
                    })
                )}
                {saveError && <p className="px-[22px] py-3 text-[12px] font-medium text-red-600">{saveError}</p>}
            </Card>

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
