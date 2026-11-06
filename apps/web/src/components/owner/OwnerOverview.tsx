import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, Skeleton } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, apptStatusText, formatMk } from "@/components/dashboard/dashboard-data"
import { OwnerForecast } from "@/components/owner/OwnerForecast"
import { AnimatedCount, AnimatedMoney, Delta } from "@/components/dashboard/MoneyMotion"
import { TopSellersPanels } from "@/components/dashboard/TopSellers"
import {
    CalendarIcon,
    ChartIcon,
    DownloadIcon,
    GalleryIcon,
    ProductIcon,
    QuickActions,
    UserPlusIcon,
} from "@/components/dashboard/QuickActions"
import { fetchPaymentsFiltered, fetchPaymentSummary, sumAmount, type Payment } from "@/lib/payments"
import { BOOKING_STATUS_LABEL, fetchBookings, todayInBlantyre, type Booking } from "@/lib/bookings"
import { fetchQueue, type QueueEntry } from "@/lib/queue"
import { ApiRequestError } from "@/lib/api"
import type { OwnerView } from "@/pages/OwnerDashboardPage"

const WEEK_DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

/** The 7 days ending `endOffset` days ago (oldest first) as YYYY-MM-DD in local time. */
function last7Days(endOffset = 0): string[] {
    const days: string[] = []
    for (let offset = endOffset + 6; offset >= endOffset; offset--) {
        const day = new Date()
        day.setDate(day.getDate() - offset)
        days.push(
            `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`,
        )
    }
    return days
}

/** "Mon 2 Nov" for a YYYY-MM-DD string. */
function formatDayLabel(day: string): string {
    const date = new Date(`${day}T12:00:00`)
    return `${WEEK_DAY_LABELS[date.getDay()]} ${date.getDate()} ${date.toLocaleDateString("en-GB", { month: "short" })}`
}

function localDateOf(iso: string): string {
    const date = new Date(iso)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

/** Bookings-per-hour bars for today, derived from real bookings. */
function bookingsByHour(bookings: Booking[]): { hour: string; count: number }[] {
    const counts = new Map<string, number>()
    for (const booking of bookings) {
        const hour = `${booking.timeSlot.slice(0, 2)}:00`
        counts.set(hour, (counts.get(hour) ?? 0) + 1)
    }
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([hour, count]) => ({ hour, count }))
}

export function OwnerOverview({
    branchId,
    branchName,
    onNav,
}: {
    branchId: string
    branchName: string
    onNav: (view: OwnerView) => void
}) {
    const [revenueToday, setRevenueToday] = useState<number | null>(null)
    const [tipsToday, setTipsToday] = useState(0)
    const [weekPayments, setWeekPayments] = useState<Payment[] | null>(null)
    const [bookings, setBookings] = useState<Booking[] | null>(null)
    const [queue, setQueue] = useState<QueueEntry[] | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [hoverDay, setHoverDay] = useState<number | null>(null)

    const [loadedBranchId, setLoadedBranchId] = useState(branchId)
    if (loadedBranchId !== branchId) {
        setLoadedBranchId(branchId)
        setRevenueToday(null)
        setWeekPayments(null)
        setBookings(null)
    }

    useEffect(() => {
        let cancelled = false
        const fail = (err: unknown, fallback: string) => {
            if (!cancelled) setError(err instanceof ApiRequestError ? err.message : fallback)
        }

        fetchPaymentSummary(branchId)
            .then((summary) => {
                if (cancelled) return
                const row = summary.branches.find((entry) => entry.branchId === branchId)
                setRevenueToday(row?.today ?? 0)
                setTipsToday(row?.tips.today ?? 0)
            })
            .catch((err: unknown) => fail(err, "Could not load the revenue summary."))

        // 14 days: the visible 7 plus the 7 before, for the week-over-week comparisons.
        const priorDays = last7Days(7)
        const days = last7Days()
        fetchPaymentsFiltered({ branchId, from: priorDays[0], to: days[days.length - 1] })
            .then((payments) => {
                if (!cancelled) setWeekPayments(payments)
            })
            .catch((err: unknown) => fail(err, "Could not load this week's payments."))

        fetchBookings(todayInBlantyre())
            .then((all) => {
                if (!cancelled) setBookings(all.filter((booking) => booking.branchId === branchId))
            })
            .catch((err: unknown) => fail(err, "Could not load today's bookings."))

        fetchQueue()
            .then((entries) => {
                if (!cancelled) setQueue(entries.filter((entry) => entry.branchId === branchId))
            })
            .catch((err: unknown) => fail(err, "Could not load the walk-in queue."))

        return () => {
            cancelled = true
        }
    }, [branchId])

    const days = last7Days()
    const weeklyRevenue = days.map((day) =>
        weekPayments ? sumAmount(weekPayments.filter((payment) => localDateOf(payment.timestamp) === day)) : 0,
    )
    const maxWeekly = Math.max(1, ...weeklyRevenue)
    const maxIndex = Math.max(...weeklyRevenue) > 0 ? weeklyRevenue.indexOf(Math.max(...weeklyRevenue)) : -1
    const weekTotal = weeklyRevenue.reduce((sum, value) => sum + value, 0)
    const prevDays = last7Days(7)
    const prevWeekTotal = weekPayments
        ? sumAmount(weekPayments.filter((payment) => prevDays.includes(localDateOf(payment.timestamp))))
        : 0
    const sameDayLastWeek = weekPayments
        ? sumAmount(weekPayments.filter((payment) => localDateOf(payment.timestamp) === prevDays[6]))
        : 0
    const weekdayLabel = new Date(`${days[6]}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long" })

    const sortedBookings = [...(bookings ?? [])].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot))
    const noShows = sortedBookings.filter((booking) => booking.status === "no_show")
    const heatmap = bookingsByHour(bookings ?? [])
    const heatmapMax = Math.max(1, ...heatmap.map((slot) => slot.count))

    const kpis = [
        {
            label: "Revenue today",
            value: revenueToday === null ? null : <AnimatedMoney value={revenueToday} />,
            note: `from recorded payments · Tips ${formatMk(tipsToday)}`,
            delta:
                revenueToday !== null && weekPayments !== null ? (
                    <Delta current={revenueToday} previous={sameDayLastWeek} compareLabel={`last ${weekdayLabel}`} />
                ) : null,
        },
        {
            label: "Bookings today",
            value: bookings === null ? null : <AnimatedCount value={bookings.length} />,
            note: "scheduled at this branch",
        },
        {
            label: "Walk-ins waiting",
            value: queue === null ? null : <AnimatedCount value={queue.length} />,
            note: "in the queue now",
        },
        {
            label: "No-shows today",
            value: bookings === null ? null : <AnimatedCount value={noShows.length} />,
            note: "from today's bookings",
        },
    ]

    const quickActions = [
        { label: "New Appointment", icon: <CalendarIcon />, onClick: () => onNav("appts") },
        { label: "Upload Gallery Photo", icon: <GalleryIcon />, onClick: () => onNav("gallery") },
        { label: "Add Product", icon: <ProductIcon />, onClick: () => onNav("inventory") },
        { label: "Manage Users", icon: <UserPlusIcon />, onClick: () => onNav("staff") },
        { label: "View All Reports", icon: <ChartIcon />, onClick: () => onNav("revenue") },
        { label: "Export CSV", icon: <DownloadIcon />, onClick: () => onNav("exports") },
    ]

    return (
        <div>
            <QuickActions actions={quickActions} />

            {error && (
                <div className="mb-5 rounded-xl border border-red-500/30 bg-red-50 px-5 py-4">
                    <p className="text-[13px] font-medium text-red-700">{error}</p>
                </div>
            )}

            {/* KPI strip */}
            <Card className="mb-6 grid grid-cols-4 overflow-hidden max-md:grid-cols-2">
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
                        <p className="mt-1 text-xs text-muted-foreground">{kpi.note}</p>
                        {kpi.delta && <div className="mt-1">{kpi.delta}</div>}
                    </div>
                ))}
            </Card>

            <div className="mb-6 grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
                {/* Weekly revenue bar chart — real payments, last 7 days */}
                <Card className="p-[22px]">
                    <div className="mb-[22px] flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 className="mb-0.5 font-sans text-sm font-bold text-foreground">Weekly revenue</h3>
                            <p className="text-[11px] text-muted-foreground">{branchName}</p>
                        </div>
                        <div className="rounded-xl neu-inset p-1">
                            <span className="block rounded-lg bg-card px-2.5 py-1 text-[11px] font-semibold text-primary neu-raised-sm">Last 7 days</span>
                        </div>
                    </div>
                    {weekPayments === null ? (
                        <Skeleton className="h-[130px] w-full" />
                    ) : weekTotal === 0 ? (
                        <p className="py-2 text-[13px] text-muted-foreground">No payments recorded in the last 7 days.</p>
                    ) : (
                        <div
                            role="group"
                            aria-label={`Revenue per day, last 7 days, ${branchName}`}
                            className="flex h-[130px] items-end gap-2 border-b border-muted pb-2"
                        >
                            {weeklyRevenue.map((value, index) => {
                                const dayText = formatDayLabel(days[index])
                                const barHeight = value === 0 ? "2px" : `${Math.round((value / maxWeekly) * 100)}%`
                                const isMax = index === maxIndex
                                return (
                                    <div
                                        key={days[index]}
                                        tabIndex={0}
                                        aria-label={`${dayText}: ${formatMk(value)}`}
                                        className="flex h-full flex-1 flex-col items-center gap-[5px] rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                                        onMouseEnter={() => setHoverDay(index)}
                                        onMouseLeave={() => setHoverDay(null)}
                                        onFocus={() => setHoverDay(index)}
                                        onBlur={() => setHoverDay(null)}
                                    >
                                        <div className="relative flex w-full flex-1 items-end">
                                            <div
                                                className={cn(
                                                    "w-full rounded-t-[3px] transition-all duration-300",
                                                    value === 0
                                                        ? "bg-border"
                                                        : index === days.length - 1
                                                          ? "bg-primary"
                                                          : "bg-primary/60",
                                                )}
                                                style={{ height: barHeight }}
                                            />
                                            {isMax && (
                                                <span
                                                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold tabular-nums text-foreground"
                                                    style={{ bottom: `calc(${barHeight} + 3px)` }}
                                                >
                                                    {formatMk(value)}
                                                </span>
                                            )}
                                            {hoverDay === index && (
                                                <div
                                                    className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold text-background shadow-lg"
                                                    style={{ bottom: `calc(${barHeight} + ${isMax ? 22 : 6}px)` }}
                                                >
                                                    {dayText}: {formatMk(value)}
                                                </div>
                                            )}
                                        </div>
                                        <span className="text-[11px] text-muted-foreground">
                                            {WEEK_DAY_LABELS[new Date(`${days[index]}T12:00:00`).getDay()]}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                    <div className="mt-3.5 flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">Total last 7 days</p>
                        <p className="text-lg font-bold tabular-nums text-foreground">
                            {weekPayments === null ? formatMk(0) : <AnimatedMoney value={weekTotal} />}
                        </p>
                    </div>
                    {weekPayments !== null && (
                        <div className="mt-1 text-right">
                            <Delta current={weekTotal} previous={prevWeekTotal} compareLabel="previous 7 days" />
                        </div>
                    )}
                </Card>

                {/* Busy hours */}
                <Card className="p-[22px]">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Busy hours</h3>
                    <p className="mb-4 text-[11px] text-muted-foreground">Today's bookings by hour</p>
                    <div className="flex flex-col gap-[7px]">
                        {bookings !== null && heatmap.length === 0 && (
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
                                <span className="w-4 text-right text-[11px] text-muted-foreground">{slot.count}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4">
                <OwnerForecast
                    key={branchId}
                    branchId={branchId}
                    branchName={branchName}
                    lastWeekTotal={weekPayments === null ? undefined : weekTotal}
                />
            </div>

            {/* Top services & best-selling products — cross-branch, with its own branch filter */}
            <div className="mb-6">
                <TopSellersPanels allowBranchFilter defaultPeriod="today" />
            </div>

            <div className="grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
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
                        {bookings !== null && sortedBookings.length === 0 && (
                            <p className="py-4 text-[13px] text-muted-foreground">No bookings at {branchName} today.</p>
                        )}
                        {sortedBookings.slice(0, 6).map((appt) => (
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

                {/* No-show tracker */}
                <Card className="p-[22px]">
                    <div className="mb-4 flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-red-500" />
                        <h3 className="font-sans text-sm font-bold text-foreground">No-show alerts</h3>
                    </div>
                    <div className="flex flex-col gap-2.5">
                        {bookings !== null && noShows.length === 0 && (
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
            </div>
        </div>
    )
}
