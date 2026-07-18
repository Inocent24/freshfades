import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, Skeleton } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, formatMk } from "@/components/dashboard/dashboard-data"
import { OwnerForecast } from "@/components/owner/OwnerForecast"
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

const WEEK_DAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

/** The last 7 days (oldest first) as YYYY-MM-DD in local time. */
function last7Days(): string[] {
    const days: string[] = []
    for (let offset = 6; offset >= 0; offset--) {
        const day = new Date()
        day.setDate(day.getDate() - offset)
        days.push(
            `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`,
        )
    }
    return days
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
    const [weekPayments, setWeekPayments] = useState<Payment[] | null>(null)
    const [bookings, setBookings] = useState<Booking[] | null>(null)
    const [queue, setQueue] = useState<QueueEntry[] | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        let cancelled = false
        const fail = (err: unknown, fallback: string) => {
            if (!cancelled) setError(err instanceof ApiRequestError ? err.message : fallback)
        }
        setRevenueToday(null)
        setWeekPayments(null)
        setBookings(null)

        fetchPaymentSummary(branchId)
            .then((summary) => {
                if (cancelled) return
                const row = summary.branches.find((entry) => entry.branchId === branchId)
                setRevenueToday(row?.today ?? 0)
            })
            .catch((err: unknown) => fail(err, "Could not load the revenue summary."))

        const days = last7Days()
        fetchPaymentsFiltered({ branchId, from: days[0], to: days[days.length - 1] })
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
    const weekTotal = weeklyRevenue.reduce((sum, value) => sum + value, 0)

    const sortedBookings = [...(bookings ?? [])].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot))
    const noShows = sortedBookings.filter((booking) => booking.status === "no_show")
    const heatmap = bookingsByHour(bookings ?? [])
    const heatmapMax = Math.max(1, ...heatmap.map((slot) => slot.count))

    const kpis = [
        {
            label: "REVENUE TODAY",
            value: revenueToday === null ? null : formatMk(revenueToday),
            note: "from recorded payments",
            icon: "₲",
            iconClass: "bg-green-50 text-green-600",
        },
        {
            label: "BOOKINGS TODAY",
            value: bookings === null ? null : String(bookings.length),
            note: "scheduled at this branch",
            icon: "📅",
            iconClass: "bg-blue-50",
        },
        {
            label: "WALK-INS WAITING",
            value: queue === null ? null : String(queue.length),
            note: "in the queue now",
            icon: "🚶",
            iconClass: "bg-orange-50",
        },
        {
            label: "NO-SHOWS TODAY",
            value: bookings === null ? null : String(noShows.length),
            note: "from today's bookings",
            icon: "⚠",
            iconClass: "bg-red-50",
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

            {/* KPI cards */}
            <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
                {kpis.map((kpi) => (
                    <Card key={kpi.label} className="px-[22px] py-5 shadow-sm">
                        <div className="mb-3.5 flex items-start justify-between">
                            <p className="text-[11px] font-semibold tracking-[0.5px] text-muted-foreground">{kpi.label}</p>
                            <div className={cn("flex h-7 w-7 items-center justify-center rounded-md text-[13px] font-bold", kpi.iconClass)}>
                                {kpi.icon}
                            </div>
                        </div>
                        {kpi.value === null ? (
                            <Skeleton className="h-9 w-24" />
                        ) : (
                            <p className="font-serif text-[28px] font-bold tabular-nums tracking-[-0.5px] text-foreground">{kpi.value}</p>
                        )}
                        <div className="mt-1.5 flex items-center gap-[5px]">
                            <span className="text-[11px] text-muted-foreground">{kpi.note}</span>
                        </div>
                    </Card>
                ))}
            </div>

            <div className="mb-6 grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
                {/* Weekly revenue bar chart — real payments, last 7 days */}
                <Card className="p-[22px]">
                    <div className="mb-[22px] flex items-center justify-between">
                        <div>
                            <h3 className="mb-0.5 font-sans text-sm font-bold text-foreground">Weekly Revenue</h3>
                            <p className="text-[11px] text-muted-foreground">{branchName}</p>
                        </div>
                        <div className="rounded-md bg-muted p-1">
                            <span className="px-2.5 py-1 text-[11px] font-semibold text-primary">Last 7 Days</span>
                        </div>
                    </div>
                    {weekPayments === null ? (
                        <Skeleton className="h-[130px] w-full" />
                    ) : (
                        <div className="flex h-[130px] items-end gap-2 border-b border-muted pb-2">
                            {weeklyRevenue.map((value, index) => (
                                <div key={days[index]} className="flex h-full flex-1 flex-col items-center gap-[5px]">
                                    <div className="flex w-full flex-1 items-end">
                                        <div
                                            className={cn(
                                                "w-full rounded-t-[3px] transition-all duration-300",
                                                index === days.length - 1 ? "bg-primary" : "bg-border",
                                            )}
                                            style={{ height: `${Math.round((value / maxWeekly) * 100)}%` }}
                                        />
                                    </div>
                                    <span className="text-[9px] tracking-[0.5px] text-muted-foreground">
                                        {WEEK_DAY_LABELS[new Date(`${days[index]}T12:00:00`).getDay()]}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className="mt-3.5 flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">Total last 7 days</p>
                        <p className="text-lg font-bold tabular-nums text-foreground">{formatMk(weekTotal)}</p>
                    </div>
                </Card>

                {/* Busy hours */}
                <Card className="p-[22px]">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Busy Hours</h3>
                    <p className="mb-4 text-[11px] text-muted-foreground">Today's bookings by hour</p>
                    <div className="flex flex-col gap-[7px]">
                        {bookings !== null && heatmap.length === 0 && (
                            <p className="text-[13px] text-muted-foreground">No bookings for today yet.</p>
                        )}
                        {heatmap.map((slot) => (
                            <div key={slot.hour} className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[10px] text-muted-foreground">{slot.hour}</span>
                                <div className="h-3.5 flex-1 overflow-hidden rounded-[3px] bg-muted">
                                    <div
                                        className={cn(
                                            "h-full rounded-[3px]",
                                            slot.count >= 4 ? "bg-primary" : slot.count >= 3 ? "bg-primary/60" : "bg-border",
                                        )}
                                        style={{ width: `${Math.round((slot.count / heatmapMax) * 100)}%` }}
                                    />
                                </div>
                                <span className="w-4 text-right text-[10px] text-muted-foreground">{slot.count}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4">
                <OwnerForecast key={branchId} branchId={branchId} branchName={branchName} />
            </div>

            {/* Top services & best-selling products — cross-branch, with its own branch filter */}
            <div className="mb-6">
                <TopSellersPanels allowBranchFilter defaultPeriod="today" />
            </div>

            <div className="grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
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
                                        {BOOKING_STATUS_LABEL[appt.status]}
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
                        <h3 className="font-sans text-sm font-bold text-foreground">No-Show Alerts</h3>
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
                                    <Badge tone="red">NO-SHOW</Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    )
}
