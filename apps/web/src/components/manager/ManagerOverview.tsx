import { cn } from "@/lib/utils"
import { Badge, Card, InitialAvatar } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, formatMk } from "@/components/dashboard/dashboard-data"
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
import type { StaffMember } from "@/components/manager/manager-data"
import { BOOKING_STATUS_LABEL, type Booking } from "@/lib/bookings"
import type { ManagerView } from "@/pages/ManagerDashboardPage"

/** Bookings-per-hour bars for today, derived from real bookings. */
function bookingsByHour(bookings: Booking[]): { hour: string; count: number }[] {
    const counts = new Map<string, number>()
    for (const booking of bookings) {
        const hour = `${booking.timeSlot.slice(0, 2)}:00`
        counts.set(hour, (counts.get(hour) ?? 0) + 1)
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([hour, count]) => ({ hour, count }))
}

/** Time of the next not-yet-started booking today, or null. */
function nextBookingTime(bookings: Booking[]): string | null {
    const now = new Date()
    const current = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    const upcoming = bookings
        .filter((booking) => booking.status === "confirmed" && booking.timeSlot > current)
        .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot))
    return upcoming[0]?.timeSlot ?? null
}

export function ManagerOverview({
    staff,
    clockedIn,
    onNav,
    revenueToday,
    servicesToday,
    paymentsToday,
    walkInQueue,
    dailyTarget,
    appointments,
    walkInsWaiting,
    noShowsToday,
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
    /** Today's bookings for this branch, from the API. */
    appointments: Booking[]
    /** Walk-ins currently waiting in the queue. */
    walkInsWaiting: number
    /** Today's bookings marked no-show. */
    noShowsToday: number
}) {
    const targetPct = dailyTarget !== null ? Math.min(100, Math.round((revenueToday / dailyTarget) * 100)) : 0

    const sortedAppointments = [...appointments].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot))
    const noShows = sortedAppointments.filter((booking) => booking.status === "no_show")
    const heatmap = bookingsByHour(appointments)
    const heatmapMax = Math.max(1, ...heatmap.map((slot) => slot.count))
    const nextService = nextBookingTime(appointments)

    const kpis = [
        { label: "REVENUE TODAY", value: formatMk(revenueToday), note: `${paymentsToday} ${paymentsToday === 1 ? "payment" : "payments"} recorded`, noteUp: revenueToday > 0, icon: "₲", iconClass: "bg-green-50 text-green-600" },
        { label: "SERVICES TODAY", value: String(servicesToday), note: "from recorded payments", noteUp: servicesToday > 0, icon: "✂", iconClass: "bg-blue-50" },
        { label: "WALK-INS WAITING", value: String(walkInsWaiting), note: "in the queue now", noteUp: walkInsWaiting > 0, icon: "🚶", iconClass: "bg-orange-50" },
        { label: "NO-SHOWS TODAY", value: String(noShowsToday), note: "from today's bookings", noteUp: false, icon: "⚠", iconClass: "bg-red-50" },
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
                        <p className="mb-1 text-[11px] font-bold tracking-[2px] text-primary">TODAY'S TARGET</p>
                        <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">
                            MK {dailyTarget.toLocaleString()}
                        </p>
                    </div>
                    <div className="relative min-w-40 flex-1">
                        <div className="mb-1.5 flex justify-between">
                            <span className="text-[11px] text-muted-foreground">Progress</span>
                            <span className="text-[11px] font-bold text-primary">{targetPct}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-[4px] bg-muted">
                            <div
                                className="h-full rounded-[4px] bg-gradient-to-r from-primary to-primary/60 transition-[width] duration-500"
                                style={{ width: `${targetPct}%` }}
                            />
                        </div>
                        <p className="mt-[5px] text-[11px] text-muted-foreground/60">
                            MK {revenueToday.toLocaleString()} earned · MK {Math.max(0, dailyTarget - revenueToday).toLocaleString()} remaining
                        </p>
                    </div>
                    <div className="relative text-right">
                        <p className="mb-[3px] text-[11px] text-muted-foreground/60">Next booking</p>
                        <p className="text-lg font-bold tabular-nums text-foreground">{nextService ?? "—"}</p>
                    </div>
                </div>
            )}

            {/* KPI row */}
            <div className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {kpis.map((kpi) => (
                    <Card key={kpi.label} className="px-5 py-[18px]">
                        <div className="mb-3 flex items-start justify-between">
                            <p className="text-[11px] font-semibold tracking-[0.5px] text-muted-foreground">{kpi.label}</p>
                            <div className={cn("flex h-7 w-7 items-center justify-center rounded-md text-[13px] font-bold", kpi.iconClass)}>
                                {kpi.icon}
                            </div>
                        </div>
                        <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{kpi.value}</p>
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
                {/* Today's bookings */}
                <Card className="p-[22px]">
                    <div className="mb-[18px] flex items-center justify-between">
                        <h3 className="font-sans text-sm font-bold text-foreground">Today's Bookings</h3>
                        <button
                            onClick={() => onNav("appts")}
                            className="cursor-pointer bg-transparent text-xs font-semibold text-primary"
                        >
                            View all →
                        </button>
                    </div>
                    <div className="flex flex-col">
                        {sortedAppointments.length === 0 && (
                            <p className="py-4 text-[13px] text-muted-foreground">No bookings for today yet.</p>
                        )}
                        {sortedAppointments.slice(0, 5).map((appt) => (
                            <div key={appt.id} className="flex items-center gap-3 border-b border-muted py-[11px] last:border-b-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
                                    <span className="text-[13px] font-bold text-primary">{appt.customerName[0]}</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13px] font-semibold text-foreground">{appt.customerName}</p>
                                    <p className="text-[11px] text-muted-foreground">{appt.service} · {appt.barber}</p>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-xs font-semibold text-foreground">{appt.timeSlot}</p>
                                    <Badge tone={APPT_STATUS_TONE[BOOKING_STATUS_LABEL[appt.status]]}>
                                        {BOOKING_STATUS_LABEL[appt.status]}
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Busy hours */}
                <Card className="p-[22px]">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Busy Hours</h3>
                    <p className="mb-4 text-[11px] text-muted-foreground">Today's bookings by hour</p>
                    <div className="flex flex-col gap-2">
                        {heatmap.length === 0 && (
                            <p className="text-[13px] text-muted-foreground">No bookings for today yet.</p>
                        )}
                        {heatmap.map((slot) => (
                            <div key={slot.hour} className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[11px] text-muted-foreground">{slot.hour}</span>
                                <div className="h-3.5 flex-1 overflow-hidden rounded-[3px] bg-muted">
                                    <div
                                        className={cn(
                                            "h-full rounded-[3px]",
                                            slot.count >= 4 ? "bg-primary" : slot.count >= 3 ? "bg-primary/60" : "bg-border",
                                        )}
                                        style={{ width: `${Math.round((slot.count / heatmapMax) * 100)}%` }}
                                    />
                                </div>
                                <span className="w-3.5 text-right text-[11px] text-muted-foreground">{slot.count}</span>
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
                        {noShows.length === 0 && (
                            <p className="text-[13px] text-muted-foreground">No no-shows today.</p>
                        )}
                        {noShows.map((booking) => (
                            <div key={booking.id} className="rounded-lg border border-red-200 bg-red-50/50 p-3">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-xs font-bold text-foreground">{booking.customerName}</p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                            {booking.service} · {booking.timeSlot}
                                        </p>
                                    </div>
                                    <Badge tone="red">NO-SHOW</Badge>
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
                                    <p className="text-[11px] text-muted-foreground">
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
