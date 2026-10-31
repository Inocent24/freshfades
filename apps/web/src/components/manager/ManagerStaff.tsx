import { cn } from "@/lib/utils"
import { Badge, Card, InitialAvatar } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import type { BarberCommission } from "@/lib/commissions"
import type { StaffMember } from "@/components/manager/manager-data"

function StatBlock({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="mb-0.5 text-[10px] font-semibold tracking-[1.5px] text-muted-foreground">{label}</p>
            <p className="font-sans text-[22px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{value}</p>
        </div>
    )
}

function StatRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-xs font-bold tabular-nums text-foreground">{value}</span>
        </div>
    )
}

export function ManagerStaff({
    staff,
    clockedIn,
    clockInTimes,
    onToggleClock,
    revenueToday,
    commissions,
}: {
    staff: StaffMember[]
    clockedIn: boolean[]
    /** Formatted clock-in time per staff member (e.g. "08:05"), or null when off duty. */
    clockInTimes: (string | null)[]
    onToggleClock: (index: number) => void
    revenueToday: string
    /** This week's 30% commission per barber, from recorded payments. */
    commissions: BarberCommission[]
}) {
    const totalClients = staff.reduce((sum, member) => sum + member.clientsToday, 0)

    return (
        <div>
            {/* Clock-in status bar */}
            <Card className="mb-[18px] flex flex-wrap items-center gap-4 px-[22px] py-4">
                <StatBlock label="CLOCKED IN TODAY" value={`${clockedIn.filter(Boolean).length} / ${staff.length}`} />
                <div className="h-10 w-px shrink-0 bg-border" />
                <StatBlock label="TOTAL CLIENTS TODAY" value={String(totalClients)} />
                <div className="h-10 w-px shrink-0 bg-border" />
                <StatBlock label="BRANCH REVENUE TODAY" value={revenueToday} />
            </Card>

            {/* Staff cards */}
            <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                {staff.map((member, index) => {
                    const onDuty = clockedIn[index]
                    return (
                        <Card key={member.id} className="p-[22px]">
                            <div className="mb-[18px] flex items-center gap-3.5">
                                <InitialAvatar initial={member.initial} size={48} />
                                <div className="flex-1">
                                    <p className="text-sm font-bold text-foreground">{member.name}</p>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground">{member.role}</p>
                                </div>
                                <Badge tone={onDuty ? "green" : "neutral"}>{onDuty ? "ON DUTY" : "OFF"}</Badge>
                            </div>
                            <div className="mb-4 flex flex-col gap-[9px]">
                                <StatRow label="Clocked in" value={onDuty ? (clockInTimes[index] ?? "Not in") : "Not in"} />
                                <StatRow label="Clients today" value={String(member.clientsToday)} />
                                <StatRow label="Revenue today" value={member.revenueToday} />
                                <div className="flex justify-between">
                                    <span className="text-xs text-muted-foreground">Commission this week</span>
                                    <span className="text-xs font-bold tabular-nums text-primary">
                                        {formatMk(commissions.find((c) => c.barber === member.name)?.commission ?? 0)}
                                    </span>
                                </div>
                                <StatRow
                                    label="Avg rating"
                                    value={
                                        <span className="flex items-center gap-1">
                                            <span className="text-primary">★</span>
                                            {member.rating}
                                        </span>
                                    }
                                />
                            </div>
                            <div>
                                <div className="mb-[5px] flex justify-between">
                                    <span className="text-[10px] text-muted-foreground">Share of today's revenue</span>
                                    <span className="text-[10px] font-semibold text-foreground">{member.sharePct}%</span>
                                </div>
                                <div className="h-[5px] overflow-hidden rounded-[3px] bg-muted">
                                    <div
                                        className={cn("h-full rounded-[3px]", member.sharePct > 70 ? "bg-primary" : "bg-primary/60")}
                                        style={{ width: `${member.sharePct}%` }}
                                    />
                                </div>
                            </div>
                            <button
                                onClick={() => onToggleClock(index)}
                                className={cn(
                                    "mt-3.5 w-full cursor-pointer rounded-md border-none p-[9px] text-[11px] font-bold tracking-[1px]",
                                    onDuty ? "bg-red-500/10 text-red-500" : "bg-green-500/10 text-green-600",
                                )}
                            >
                                {onDuty ? "CLOCK OUT" : "CLOCK IN"}
                            </button>
                        </Card>
                    )
                })}
            </div>
        </div>
    )
}
