import { cn } from "@/lib/utils"
import { Badge, Card, InitialAvatar, Skeleton } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, apptStatusText, formatMk } from "@/components/dashboard/dashboard-data"
import { AnimatedCount, AnimatedMoney, Delta } from "@/components/dashboard/MoneyMotion"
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
    revenueSameDayLastWeek,
    paymentsLoaded,
    servicesToday,
    paymentsToday,
    tipsToday,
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
    /** Revenue recorded on the same weekday last week. */
    revenueSameDayLastWeek: number
    /** False until the payments fetch resolves (avoids animating a fake 0 → real jump). */
    paymentsLoaded: boolean
    servicesToday: number
    paymentsToday: number
    /** Tips received today; not part of revenue. */
    tipsToday: number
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

    const lastWeekDate = new Date()
    lastWeekDate.setDate(lastWeekDate.getDate() - 7)
    const lastWeekday = lastWeekDate.toLocaleDateString("en-GB", { weekday: "long" })

    const kpis = [
        {
            label: "Revenue today",
            value: paymentsLoaded ? <AnimatedMoney value={revenueToday} /> : null,
            note: `${paymentsToday} ${paymentsToday === 1 ? "payment" : "payments"} recorded · Tips ${formatMk(tipsToday)}`,
            noteUp: revenueToday > 0,
            delta: paymentsLoaded ? (
                <Delta current={revenueToday} previous={revenueSameDayLastWeek} compareLabel={`last ${lastWeekday}`} />
            ) : null,
        },
        { label: "Services today", value: <AnimatedCount value={servicesToday} />, note: "from recorded payments", noteUp: servicesToday > 0, delta: null },
        { label: "Walk-ins waiting", value: <AnimatedCount value={walkInsWaiting} />, note: "in the queue now", noteUp: walkInsWaiting > 0, delta: null },
        { label: "No-shows today", value: <AnimatedCount value={noShowsToday} />, note: "from today's bookings", noteUp: false, delta: null },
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
                        <p className="mb-1 text-xs font-medium text-primary">Today's target</p>
                        <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">
                            {formatMk(dailyTarget)}
                        </p>
                    </div>
                    <div className="relative min-w-40 flex-1">
                        <div className="mb-1.5 flex justify-between">
                            <span className="text-[11px] text-muted-foreground">Progress</span>
                            <span className="text-xs font-medium text-primary">{targetPct}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-[4px] bg-muted">
                            <div
                                className="h-full rounded-[4px] bg-gradient-to-r from-primary to-primary/60 transition-[width] duration-500"
                                style={{ width: `${targetPct}%` }}
                            />
                        </div>
                        <p className="mt-[5px] text-[11px] text-muted-foreground/60">
                            {formatMk(revenueToday)} earned · {formatMk(Math.max(0, dailyTarget - revenueToday))} remaining
                        </p>
                    </div>
                    <div className="relative text-right">
                        <p className="mb-[3px] text-[11px] text-muted-foreground/60">Next booking</p>
                        <p className="text-lg font-bold tabular-nums text-foreground">{nextService ?? "—"}</p>
                    </div>
                </div>
            )}

            {/* KPI strip */}
            <Card className="mb-5 grid grid-cols-4 overflow-hidden max-md:grid-cols-2">
                {kpis.map((kpi, index) => (
                    <div
                        key={kpi.label}
                        className={cn(
                            "p-5",
                            index > 0 && "md:border-l md:border-border",
                            index % 2 === 1 && "max-md:border-l max-md:border-border",
                            index >= 2 && "max-md:border-t max-md:border-border",
                        )}
                    >
                        <p className="text-xs text-muted-foreground">{kpi.label}</p>
                        {kpi.value === null ? (
                            <Skeleton className="mt-2 h-8 w-24" />
                        ) : (
                            <p className="mt-2 font-sans text-[24px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{kpi.value}</p>
                        )}
                        <p className={cn("mt-1 text-xs", kpi.noteUp ? "font-semibold text-green-600" : "text-muted-foreground")}>
                            {kpi.note}
                        </p>
                        {kpi.delta && <div className="mt-1">{kpi.delta}</div>}
                    </div>
                ))}
            </Card>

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
                        <h3 className="font-sans text-sm font-bold text-foreground">Today's bookings</h3>
                        <button
                            onClick={() => onNav("appts")}
                            className="-my-2 cursor-pointer bg-transparent py-2 text-xs font-semibold text-primary"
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
                                        {apptStatusText(BOOKING_STATUS_LABEL[appt.status])}
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Busy hours */}
                <Card className="p-[22px]">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Busy hours</h3>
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
                        <h3 className="font-sans text-sm font-bold text-foreground">No-show alerts</h3>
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
                                    <Badge tone="red">No-show</Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Staff on duty */}
                <Card className="p-[22px]">
                    <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-sans text-sm font-bold text-foreground">Staff on duty</h3>
                        <button
                            onClick={() => onNav("staff")}
                            className="-my-2 cursor-pointer bg-transparent py-2 text-xs font-semibold text-primary"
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
                                    {clockedIn[index] ? "On duty" : "Off"}
                                </Badge>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    )
}
