import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, Skeleton } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, apptStatusText, formatMk } from "@/components/dashboard/dashboard-data"
import { OwnerForecast } from "@/components/owner/OwnerForecast"
import { AnimatedCount, AnimatedMoney, Delta } from "@/components/dashboard/MoneyMotion"
import { TopSellersPanels } from "@/components/dashboard/TopSellers"
import { CalendarIcon, ChartIcon, DownloadIcon, GalleryIcon, ProductIcon, UserPlusIcon } from "@/components/dashboard/QuickActions"
import { OverviewStage, PercentIcon, ReportIcon, type StageTab, type StageTile } from "@/components/dashboard/OverviewStage"
import { fetchPaymentsFiltered, fetchPaymentSummary, sumAmount, type Payment } from "@/lib/payments"
import { BOOKING_STATUS_LABEL, fetchBookings, todayInBlantyre, type Booking } from "@/lib/bookings"
import { ApiRequestError } from "@/lib/api"
import { fetchExpenseSummary } from "@/lib/expenses"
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
    lowStockCount,
    pendingRestock,
}: {
    branchId: string
    branchName: string
    onNav: (view: OwnerView) => void
    /** Items at or under the low-stock level at this branch; null while inventory loads. */
    lowStockCount: number | null
    /** Restock requests waiting for a decision, across branches. */
    pendingRestock: number
}) {
    const [revenueToday, setRevenueToday] = useState<number | null>(null)
    const [weekPayments, setWeekPayments] = useState<Payment[] | null>(null)
    const [bookings, setBookings] = useState<Booking[] | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [hoverDay, setHoverDay] = useState<number | null>(null)
    const [expensesToday, setExpensesToday] = useState<number | null>(null)
    const [expensesWeek, setExpensesWeek] = useState<number | null>(null)

    const [loadedBranchId, setLoadedBranchId] = useState(branchId)
    if (loadedBranchId !== branchId) {
        setLoadedBranchId(branchId)
        setRevenueToday(null)
        setWeekPayments(null)
        setBookings(null)
        setExpensesToday(null)
        setExpensesWeek(null)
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
            })
            .catch((err: unknown) => fail(err, "Could not load the revenue summary."))

        // Expenses for the same branch and the same day / 7-day windows as the revenue shown.
        const weekDays = last7Days()
        const todayDay = weekDays[6]
        fetchExpenseSummary({ branchId, from: todayDay, to: todayDay })
            .then((result) => {
                if (!cancelled) setExpensesToday(result.total)
            })
            .catch(() => undefined)
        fetchExpenseSummary({ branchId, from: weekDays[0], to: todayDay })
            .then((result) => {
                if (!cancelled) setExpensesWeek(result.total)
            })
            .catch(() => undefined)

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

    const profitTiles = (revenue: number | null, expenses: number | null, label: string) =>
        [
            { label: `Expenses ${label}`, value: expenses === null ? null : formatMk(expenses), negative: false },
            {
                label: `Net profit ${label}`,
                value: revenue === null || expenses === null ? null : `${revenue - expenses < 0 ? "−" : ""}${formatMk(Math.abs(revenue - expenses))}`,
                negative: revenue !== null && expenses !== null && revenue - expenses < 0,
            },
        ].map((stat) => (
            <div key={stat.label} className="rounded-2xl neu-inset p-4">
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className={cn("mt-1.5 text-[26px] font-semibold leading-none tabular-nums", stat.negative ? "text-destructive" : "text-foreground")}>
                    {stat.value === null ? <Skeleton className="h-7 w-24" /> : stat.value}
                </dd>
                <dd className="mt-1.5 text-[11px] text-muted-foreground">{stat.negative ? "Loss: expenses exceed revenue" : "Revenue minus expenses"}</dd>
            </div>
        ))

    const figureClass =
        "mt-2 font-sans text-[clamp(40px,4.6vw,64px)] font-light leading-none tracking-[-0.02em] tabular-nums text-foreground"

    const weekChart =
        weekPayments === null ? (
            <Skeleton className="h-[150px] w-full" />
        ) : weekTotal === 0 ? (
            <p className="text-[13px] text-muted-foreground">No payments recorded in the last 7 days.</p>
        ) : (
            <div
                role="group"
                aria-label={`Revenue per day, last 7 days, ${branchName}`}
                className="flex h-[150px] items-end gap-2 border-b border-border pb-2"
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
                            className="flex h-full flex-1 flex-col items-center gap-[5px] rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            onMouseEnter={() => setHoverDay(index)}
                            onMouseLeave={() => setHoverDay(null)}
                            onFocus={() => setHoverDay(index)}
                            onBlur={() => setHoverDay(null)}
                        >
                            <div className="relative flex w-full flex-1 items-end">
                                <div
                                    className={cn(
                                        "w-full rounded-t-[4px] transition-all duration-300",
                                        value === 0 ? "bg-border" : index === days.length - 1 ? "bg-primary" : "bg-primary/55",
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
                                        className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold text-background"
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
        )

    const tabs: StageTab[] = [
        {
            id: "today",
            label: "Today",
            content: (
                <>
                    <div className="xl:pr-[160px]">
                        <p className="text-[13px] text-muted-foreground">Revenue today at {branchName}</p>
                        {revenueToday === null ? (
                            <Skeleton className="mt-3 h-14 w-48" />
                        ) : (
                            <p className={figureClass}>
                                <AnimatedMoney value={revenueToday} />
                            </p>
                        )}
                        {revenueToday !== null && weekPayments !== null && (
                            <div className="mt-2">
                                <Delta current={revenueToday} previous={sameDayLastWeek} compareLabel={`last ${weekdayLabel}`} />
                            </div>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">From recorded payments</p>
                    </div>
                    <dl className="mt-auto grid grid-cols-2 gap-3 pt-8">
                        {[
                            { label: "Bookings today", value: bookings === null ? null : bookings.length, note: "Scheduled at this branch" },
                            { label: "No-shows today", value: bookings === null ? null : noShows.length, note: "From today's bookings" },
                        ].map((stat) => (
                            <div key={stat.label} className="rounded-2xl neu-inset p-4">
                                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                                <dd className="mt-1.5 text-[26px] font-semibold leading-none tabular-nums text-foreground">
                                    {stat.value === null ? <Skeleton className="h-7 w-12" /> : <AnimatedCount value={stat.value} />}
                                </dd>
                                <dd className="mt-1.5 text-[11px] text-muted-foreground">{stat.note}</dd>
                            </div>
                        ))}
                        {profitTiles(revenueToday, expensesToday, "today")}
                    </dl>
                </>
            ),
        },
        {
            id: "week",
            label: "This week",
            content: (
                <>
                    <div className="xl:pr-[160px]">
                        <p className="text-[13px] text-muted-foreground">Revenue, last 7 days at {branchName}</p>
                        <p className={figureClass}>{weekPayments === null ? formatMk(0) : <AnimatedMoney value={weekTotal} />}</p>
                        {weekPayments !== null && (
                            <div className="mt-2">
                                <Delta current={weekTotal} previous={prevWeekTotal} compareLabel="previous 7 days" />
                            </div>
                        )}
                    </div>
                    <dl className="mt-6 grid grid-cols-2 gap-3">
                        {profitTiles(weekPayments === null ? null : weekTotal, expensesWeek, "(7 days)")}
                    </dl>
                    <div className="mt-auto pt-8">{weekChart}</div>
                </>
            ),
        },
        {
            id: "forecast",
            label: "Forecast",
            content: (
                <OwnerForecast
                    key={branchId}
                    branchId={branchId}
                    branchName={branchName}
                    lastWeekTotal={weekPayments === null ? undefined : weekTotal}
                />
            ),
        },
    ]

    const count = (value: number | null) => (value === null ? undefined : String(value))
    const tiles: StageTile[] = [
        { id: "staff", label: "Staff", icon: <UserPlusIcon />, caption: "Users and roles", description: "Add managers, reset passwords and see who can sign in.", onOpen: () => onNav("staff") },
        { id: "commission", label: "Barber commission", icon: <PercentIcon />, caption: "Weekly payouts", description: "See what each barber earned this pay week and mark payouts as paid.", onOpen: () => onNav("commission") },
        { id: "gallery", label: "Gallery", icon: <GalleryIcon />, caption: "Shop photos", description: "Upload and remove the photos shown on the public gallery.", onOpen: () => onNav("gallery") },
        { id: "exports", label: "Export reports", icon: <DownloadIcon />, caption: "CSV downloads", description: "Download payments, bookings and stock as CSV files.", onOpen: () => onNav("exports") },
        { id: "appts", label: "Appointments", icon: <CalendarIcon />, figure: count(bookings === null ? null : bookings.length), caption: "booked today", description: `Today's bookings at ${branchName}, with their status.`, onOpen: () => onNav("appts") },
        { id: "revenue", label: "Revenue", icon: <ChartIcon />, figure: weekPayments === null ? undefined : formatMk(weekTotal), caption: "in the last 7 days", description: "Revenue by branch, payment method and period.", onOpen: () => onNav("revenue") },
        { id: "inventory", label: "Inventory", icon: <ProductIcon />, figure: count(lowStockCount), caption: lowStockCount === 1 ? "item low on stock" : "items low on stock", description: `Stock levels and prices for ${branchName}.`, onOpen: () => onNav("inventory") },
        { id: "stock", label: "Branch stock", icon: <ReportIcon />, figure: String(pendingRestock), caption: pendingRestock === 1 ? "restock request waiting" : "restock requests waiting", description: "Approve or decline restock requests and compare stock across branches.", onOpen: () => onNav("stock") },
    ]

    return (
        <div>
            <OverviewStage tabs={tabs} tiles={tiles} defaultTileId="appts" label={`${branchName} overview`} />

            {error && (
                <div className="mb-5 rounded-xl border border-destructive/30 bg-danger-soft px-5 py-4">
                    <p role="alert" className="text-[13px] font-medium text-destructive">{error}</p>
                </div>
            )}

            {/* Busy hours */}
            <Card className="mb-6 p-[22px]">
                <h2 className="mb-1 font-sans text-sm font-bold text-foreground">Busy hours</h2>
                <p className="mb-4 text-[11px] text-muted-foreground">Today's bookings by hour</p>
                <div className="flex flex-col gap-[7px]">
                    {/* Holds roughly the finished card's height so the panels below don't jump when bookings arrive. */}
                    {bookings === null && <div aria-hidden="true" className="h-[98px] rounded-lg neu-inset motion-safe:animate-pulse" />}
                    {bookings !== null && heatmap.length === 0 && (
                        <p className="text-[13px] text-muted-foreground">No bookings for today yet.</p>
                    )}
                    {heatmap.map((slot) => (
                        <div key={slot.hour} className="flex items-center gap-2">
                            <span className="w-9 shrink-0 text-[11px] text-muted-foreground">{slot.hour}</span>
                            <div className="h-3.5 flex-1 overflow-hidden rounded-[3px] bg-muted">
                                <div
                                    className="h-full rounded-[3px] bg-primary"
                                    style={{ width: `${Math.round((slot.count / heatmapMax) * 100)}%` }}
                                />
                            </div>
                            <span className="w-4 text-right text-[11px] tabular-nums text-foreground">{slot.count}</span>
                        </div>
                    ))}
                </div>
            </Card>

            {/* Top services & best-selling products — cross-branch, with its own branch filter */}
            <div className="mb-6">
                <TopSellersPanels allowBranchFilter defaultPeriod="today" />
            </div>

            <div className="grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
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
                        <div className="h-2 w-2 rounded-full bg-destructive" />
                        <h2 className="font-sans text-sm font-bold text-foreground">No-show alerts</h2>
                    </div>
                    <div className="flex flex-col gap-2.5">
                        {bookings !== null && noShows.length === 0 && (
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
