import { cn } from "@/lib/utils"
import { Badge, Card, InitialAvatar } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, HEATMAP, HEATMAP_MAX, formatMk } from "@/components/dashboard/dashboard-data"
import { TopSellersPanels } from "@/components/dashboard/TopSellers"
import { RevenueBreakdown } from "@/components/dashboard/RevenueBreakdown"
import {
    CalendarIcon,
    ClockIcon,
    GalleryIcon,
    ProductIcon,
    QuickActions,
    WalkInIcon,
} from "@/components/dashboard/QuickActions"
import { APPOINTMENTS, NO_SHOWS, type StaffMember } from "@/components/manager/manager-data"
import type { ManagerView } from "@/pages/ManagerDashboardPage"

export function ManagerOverview({
    staff,
    clockedIn,
    onNav,
    revenueToday,
    servicesToday,
    paymentsToday,
    walkInQueue,
    dailyTarget,
}: {
    staff: StaffMember[]
    clockedIn: boolean[]
    onNav: (view: ManagerView) => void
    /** Today's totals from recorded payments (services + product sales). */
    revenueToday: number
    servicesToday: number
    paymentsToday: number
    /** Walk-in queue panel, composed by the page. */
    walkInQueue?: React.ReactNode
    /** Branch's daily revenue target from settings; null = no target set (banner hidden). */
    dailyTarget: number | null
}) {
    const targetPct = dailyTarget !== null ? Math.min(100, Math.round((revenueToday / dailyTarget) * 100)) : 0

    const kpis = [
        { label: "REVENUE TODAY", value: formatMk(revenueToday), note: `${paymentsToday} ${paymentsToday === 1 ? "payment" : "payments"} recorded`, noteUp: revenueToday > 0, icon: "₲", iconClass: "bg-green-50 text-green-600" },
        { label: "SERVICES TODAY", value: String(servicesToday), note: "from recorded payments", noteUp: servicesToday > 0, icon: "✂", iconClass: "bg-blue-50" },
        { label: "WALK-INS", value: "5", note: "↑ 1 vs yesterday", noteUp: true, icon: "🚶", iconClass: "bg-orange-50" },
        { label: "NO-SHOWS", value: "1", note: "— same as yesterday", noteUp: false, icon: "⚠", iconClass: "bg-red-50" },
    ]

    const quickActions = [
        { label: "Add Walk-in", icon: <WalkInIcon />, onClick: () => onNav("overview") },
        { label: "New Appointment", icon: <CalendarIcon />, onClick: () => onNav("appts") },
        { label: "Upload Gallery Photo", icon: <GalleryIcon />, onClick: () => onNav("gallery") },
        { label: "Add Product", icon: <ProductIcon />, onClick: () => onNav("inventory") },
        { label: "Clock In/Out", icon: <ClockIcon />, onClick: () => onNav("staff") },
    ]

    return (
        <div>
            <QuickActions actions={quickActions} />

            {/* Daily target banner (dark) — only when the owner has set a target for this branch */}
            {dailyTarget !== null && (
                <div className="dark relative mb-5 flex flex-wrap items-center gap-6 overflow-hidden rounded-xl bg-background px-6 py-[18px]">
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent to-primary/10" />
                    <div className="relative">
                        <p className="mb-1 text-[9px] font-bold tracking-[2px] text-primary">TODAY'S TARGET</p>
                        <p className="font-serif text-[26px] font-bold tabular-nums text-foreground">
                            MK {dailyTarget.toLocaleString()}
                        </p>
                    </div>
                    <div className="relative min-w-40 flex-1">
                        <div className="mb-1.5 flex justify-between">
                            <span className="text-[11px] text-muted-foreground">Progress</span>
                            <span className="text-[11px] font-bold text-primary">{targetPct}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-[4px] bg-white/[0.08]">
                            <div
                                className="h-full rounded-[4px] bg-gradient-to-r from-primary to-primary/60 transition-[width] duration-500"
                                style={{ width: `${targetPct}%` }}
                            />
                        </div>
                        <p className="mt-[5px] text-[10px] text-muted-foreground/60">
                            MK {revenueToday.toLocaleString()} earned · MK {Math.max(0, dailyTarget - revenueToday).toLocaleString()} remaining
                        </p>
                    </div>
                    <div className="relative text-right">
                        <p className="mb-[3px] text-[10px] text-muted-foreground/60">Next service in</p>
                        <p className="text-lg font-bold tabular-nums text-foreground">14 min</p>
                    </div>
                </div>
            )}

            {/* KPI row */}
            <div className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {kpis.map((kpi) => (
                    <Card key={kpi.label} className="px-5 py-[18px] shadow-sm">
                        <div className="mb-3 flex items-start justify-between">
                            <p className="text-[10px] font-semibold tracking-[0.5px] text-muted-foreground">{kpi.label}</p>
                            <div className={cn("flex h-7 w-7 items-center justify-center rounded-md text-[13px] font-bold", kpi.iconClass)}>
                                {kpi.icon}
                            </div>
                        </div>
                        <p className="font-serif text-[26px] font-bold tabular-nums tracking-[-0.5px] text-foreground">{kpi.value}</p>
                        <div className="mt-[5px] flex items-center gap-[5px]">
                            <span className={cn("text-[11px]", kpi.noteUp ? "font-semibold text-green-600" : "text-muted-foreground")}>
                                {kpi.note}
                            </span>
                        </div>
                    </Card>
                ))}
            </div>

            {walkInQueue}

            <div className="mb-5">
                <TopSellersPanels defaultPeriod="today" />
            </div>

            {/* Branch is locked server-side to the manager's JWT — no branchId param. */}
            <div className="mb-5">
                <RevenueBreakdown scopeLabel="your branch" />
            </div>

            <div className="mb-5 grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
                {/* Today's queue */}
                <Card className="p-[22px]">
                    <div className="mb-[18px] flex items-center justify-between">
                        <h3 className="font-sans text-sm font-bold text-foreground">Today's Queue</h3>
                        <button
                            onClick={() => onNav("appts")}
                            className="cursor-pointer bg-transparent text-xs font-semibold text-primary"
                        >
                            View all →
                        </button>
                    </div>
                    <div className="flex flex-col">
                        {APPOINTMENTS.slice(0, 5).map((appt) => (
                            <div key={appt.time} className="flex items-center gap-3 border-b border-muted py-[11px] last:border-b-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
                                    <span className="text-[13px] font-bold text-primary">{appt.client[0]}</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13px] font-semibold text-foreground">{appt.client}</p>
                                    <p className="text-[11px] text-muted-foreground">{appt.service} · {appt.barber}</p>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-xs font-semibold text-foreground">{appt.time}</p>
                                    <Badge tone={APPT_STATUS_TONE[appt.status]}>{appt.status}</Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Busy hours */}
                <Card className="p-[22px]">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Busy Hours</h3>
                    <p className="mb-4 text-[11px] text-muted-foreground">Bookings by hour</p>
                    <div className="flex flex-col gap-2">
                        {HEATMAP.map((slot) => (
                            <div key={slot.hour} className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[10px] text-muted-foreground">{slot.hour}</span>
                                <div className="h-3.5 flex-1 overflow-hidden rounded-[3px] bg-muted">
                                    <div
                                        className={cn(
                                            "h-full rounded-[3px]",
                                            slot.count >= 4 ? "bg-primary" : slot.count >= 3 ? "bg-primary/60" : "bg-border",
                                        )}
                                        style={{ width: `${Math.round((slot.count / HEATMAP_MAX) * 100)}%` }}
                                    />
                                </div>
                                <span className="w-3.5 text-right text-[10px] text-muted-foreground">{slot.count}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
                {/* No-show alerts */}
                <Card className="p-[22px]">
                    <div className="mb-4 flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-red-500" />
                        <h3 className="font-sans text-sm font-bold text-foreground">No-Show Alerts</h3>
                    </div>
                    <div className="flex flex-col gap-2.5">
                        {NO_SHOWS.map((noShow) => (
                            <div key={noShow.name} className="rounded-lg border border-red-200 bg-red-50/50 p-3">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-xs font-bold text-foreground">{noShow.name}</p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">{noShow.service}</p>
                                        <p className="mt-1 text-[10px] font-semibold text-red-500">{noShow.strikes}</p>
                                    </div>
                                    <Badge tone={noShow.tagTone}>{noShow.tag}</Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Staff on duty */}
                <Card className="p-[22px]">
                    <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-sans text-sm font-bold text-foreground">Staff On Duty</h3>
                        <button
                            onClick={() => onNav("staff")}
                            className="cursor-pointer bg-transparent text-xs font-semibold text-primary"
                        >
                            Manage →
                        </button>
                    </div>
                    <div className="flex flex-col gap-2.5">
                        {staff.map((member, index) => (
                            <div key={member.id} className="flex items-center gap-2.5 rounded-lg bg-muted p-2.5">
                                <InitialAvatar initial={member.initial} />
                                <div className="flex-1">
                                    <p className="text-xs font-semibold text-foreground">{member.name}</p>
                                    <p className="text-[10px] text-muted-foreground">
                                        {member.role} · {member.clientsToday} clients today
                                    </p>
                                </div>
                                <Badge tone={clockedIn[index] ? "green" : "neutral"}>
                                    {clockedIn[index] ? "ON DUTY" : "OFF"}
                                </Badge>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    )
}
