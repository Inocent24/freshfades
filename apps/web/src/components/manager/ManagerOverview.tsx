import { cn } from "@/lib/utils"
import { Badge, Card, InitialAvatar, Skeleton } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, apptStatusText, formatMk } from "@/components/dashboard/dashboard-data"
import { AnimatedCount, AnimatedMoney, Delta } from "@/components/dashboard/MoneyMotion"
import { TopSellersPanels } from "@/components/dashboard/TopSellers"
import { RevenueBreakdown } from "@/components/dashboard/RevenueBreakdown"
import { CalendarIcon, ClockIcon, GalleryIcon, ProductIcon } from "@/components/dashboard/QuickActions"
import { OverviewStage, PeopleIcon, PercentIcon, ReportIcon, WalletIcon, type StageTab, type StageTile } from "@/components/dashboard/OverviewStage"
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
    dailyTarget,
    appointments,
    noShowsToday,
    lowStockCount,
}: {
    /** Items at or under the low-stock level at this branch. */
    lowStockCount: number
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
    /** Branch's daily revenue target from settings; null = no target set (banner hidden). */
    dailyTarget: number | null
    /** Today's bookings for this branch, from the API. */
    appointments: Booking[]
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

    const figureClass =
        "mt-2 font-sans text-[clamp(40px,4.6vw,64px)] font-light leading-none tracking-[-0.02em] tabular-nums text-foreground"
    const onDuty = clockedIn.filter(Boolean).length

    const tabs: StageTab[] = [
        {
            id: "today",
            label: "Today",
            content: (
                <>
                    <div className="xl:pr-[160px]">
                        <p className="text-[13px] text-muted-foreground">Revenue today</p>
                        {paymentsLoaded ? (
                            <p className={figureClass}>
                                <AnimatedMoney value={revenueToday} />
                            </p>
                        ) : (
                            <Skeleton className="mt-3 h-14 w-48" />
                        )}
                        {paymentsLoaded && (
                            <div className="mt-2">
                                <Delta current={revenueToday} previous={revenueSameDayLastWeek} compareLabel={`last ${lastWeekday}`} />
                            </div>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                            {paymentsToday} {paymentsToday === 1 ? "payment" : "payments"} recorded
                        </p>
                    </div>
                    <dl className="mt-auto grid grid-cols-2 gap-3 pt-8">
                        {[
                            { label: "Services today", value: servicesToday, note: "From recorded payments" },
                            { label: "No-shows today", value: noShowsToday, note: "From today's bookings" },
                        ].map((stat) => (
                            <div key={stat.label} className="rounded-2xl neu-inset p-4">
                                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                                <dd className="mt-1.5 text-[26px] font-semibold leading-none tabular-nums text-foreground">
                                    <AnimatedCount value={stat.value} />
                                </dd>
                                <dd className="mt-1.5 text-[11px] text-muted-foreground">{stat.note}</dd>
                            </div>
                        ))}
                    </dl>
                </>
            ),
        },
        {
            id: "target",
            label: "Target",
            content:
                dailyTarget === null ? (
                    <div className="xl:pr-[160px]">
                        <p className="text-[13px] text-muted-foreground">Today's target</p>
                        <p className="mt-3 max-w-[40ch] text-sm text-foreground">
                            No daily target is set for this branch. The owner sets it under Branch settings.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="xl:pr-[160px]">
                            <p className="text-[13px] text-muted-foreground">Today's target</p>
                            <p className={figureClass}>{formatMk(dailyTarget)}</p>
                            <p className="mt-2 text-xs text-muted-foreground">
                                {formatMk(revenueToday)} earned, {formatMk(Math.max(0, dailyTarget - revenueToday))} to go
                            </p>
                        </div>
                        <div className="mt-auto pt-8">
                            <div className="mb-2 flex justify-between">
                                <span className="text-xs text-muted-foreground">Progress</span>
                                <span className="text-sm font-semibold tabular-nums text-foreground">{targetPct}%</span>
                            </div>
                            <div
                                role="progressbar"
                                aria-label="Progress to today's target"
                                aria-valuenow={targetPct}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                className="h-3 overflow-hidden rounded-full neu-inset"
                            >
                                <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${targetPct}%` }} />
                            </div>
                        </div>
                    </>
                ),
        },
        {
            id: "shift",
            label: "Shift",
            content: (
                <>
                    <div className="flex items-start justify-between gap-3 xl:pr-[160px]">
                        <div>
                            <p className="text-[13px] text-muted-foreground">Next booking</p>
                            <p className={figureClass}>{nextService ?? "None"}</p>
                        </div>
                    </div>
                    <div className="mt-auto pt-8">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="font-sans text-sm font-bold text-foreground">Staff on duty</h2>
                            <button
                                onClick={() => onNav("staff")}
                                className="-my-2 cursor-pointer bg-transparent py-2 text-xs font-semibold text-primary"
                            >
                                Manage staff
                            </button>
                        </div>
                        <div className="flex flex-col gap-2">
                            {staff.length === 0 && <p className="text-[13px] text-muted-foreground">No barbers at this branch yet.</p>}
                            {staff.map((member, index) => (
                                <div key={member.id} className="flex items-center gap-2.5 rounded-xl neu-inset p-2.5">
                                    <InitialAvatar initial={member.initial} />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold text-foreground">{member.name}</p>
                                        <p className="truncate text-[11px] text-muted-foreground">
                                            {member.role}, {member.clientsToday} clients today
                                        </p>
                                    </div>
                                    <Badge tone={clockedIn[index] ? "green" : "neutral"}>{clockedIn[index] ? "On duty" : "Off"}</Badge>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            ),
        },
    ]

    const tiles: StageTile[] = [
        { id: "barbers", label: "Barbers", icon: <PeopleIcon />, caption: "Profiles at this branch", description: "Add, edit and remove the barbers customers can book.", onOpen: () => onNav("barbers") },
        { id: "commission", label: "Barber commission", icon: <PercentIcon />, caption: "This pay week", description: "See what each barber has earned this pay week.", onOpen: () => onNav("commission") },
        { id: "report", label: "Shift report", icon: <ReportIcon />, caption: "End-of-day summary", description: "Today's revenue, clients and staff in one report for the owner.", onOpen: () => onNav("report") },
        { id: "gallery", label: "Gallery", icon: <GalleryIcon />, caption: "Shop photos", description: "Upload and remove the photos shown on the public gallery.", onOpen: () => onNav("gallery") },
        { id: "appts", label: "Appointments", icon: <CalendarIcon />, figure: String(appointments.length), caption: "booked today", description: "Today's bookings, new bookings and marking customers as done.", onOpen: () => onNav("appts") },
        { id: "payments", label: "Record payment", icon: <WalletIcon />, figure: String(paymentsToday), caption: paymentsToday === 1 ? "payment recorded today" : "payments recorded today", description: "Take payment for a service or a product sale.", onOpen: () => onNav("payments") },
        { id: "inventory", label: "Inventory", icon: <ProductIcon />, figure: String(lowStockCount), caption: lowStockCount === 1 ? "item low on stock" : "items low on stock", description: "Stock levels, prices and restock requests for your branch.", onOpen: () => onNav("inventory") },
        { id: "staff", label: "Staff and clock-in", icon: <ClockIcon />, figure: String(onDuty), caption: "on duty now", description: "Clock barbers in and out and see their share of today's revenue.", onOpen: () => onNav("staff") },
    ]

    return (
        <div>
            <OverviewStage tabs={tabs} tiles={tiles} defaultTileId="appts" label="Today at your branch" />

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
                        <h2 className="font-sans text-sm font-bold text-foreground">Today's bookings</h2>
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
                    <h2 className="mb-1 font-sans text-sm font-bold text-foreground">Busy hours</h2>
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

            <div className="grid grid-cols-1 gap-4">
                {/* No-show alerts */}
                <Card className="p-[22px]">
                    <div className="mb-4 flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-destructive" />
                        <h2 className="font-sans text-sm font-bold text-foreground">No-show alerts</h2>
                    </div>
                    <div className="flex flex-col gap-2.5">
                        {noShows.length === 0 && (
                            <p className="text-[13px] text-muted-foreground">No no-shows today.</p>
                        )}
                        {noShows.map((booking) => (
                            <div key={booking.id} className="rounded-lg border border-destructive/30 bg-danger-soft p-3">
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

            </div>
        </div>
    )
}
