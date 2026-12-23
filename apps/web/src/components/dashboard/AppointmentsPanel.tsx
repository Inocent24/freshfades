import { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { Badge, Card } from "@/components/dashboard/primitives"
import { Cell, EmptyState, HeaderRow, Table, TableRow } from "@/components/dashboard/table"
import { APPT_STATUS_TONE, apptStatusText } from "@/components/dashboard/dashboard-data"
import {
    BOOKING_STATUS_LABEL,
    fetchBookings,
    formatBookingDay,
    nowInBlantyre,
    setBookingStatusApi,
    type Booking,
    type BookingStatus,
} from "@/lib/bookings"
import { MAX_BOOKING_DAYS_AHEAD, addDays } from "@/lib/booking-date"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { fetchActiveBarbersForBranch } from "@/lib/staff"
import { BRANCHES } from "@/constants/branches"
import { NewBookingModal } from "@/components/manager/NewBookingModal"

// The manager's table has a time column of fixed width and an action column; the owner's spans all branches.
// Below xl the sidebar and narrow screens leave too little room for columns, so each row stacks as a card.
const STACKED = "max-xl:grid-cols-2 max-xl:gap-x-3 max-xl:gap-y-1.5"
const MANAGER_GRID = `grid grid-cols-[80px_1fr_1.2fr_1fr_0.8fr_0.8fr_220px] items-center gap-2 ${STACKED}`
const OWNER_GRID = `grid grid-cols-[1fr_1.4fr_1fr_1fr_0.8fr_0.8fr] items-center gap-2 ${STACKED}`

const ACTION_BUTTON =
    "neu-btn flex-auto cursor-pointer whitespace-nowrap rounded-xl px-2 py-[5px] text-[12px] font-medium text-muted-foreground hover:text-foreground disabled:cursor-default disabled:opacity-40 max-xl:min-h-9 max-xl:text-xs max-md:min-h-11"

const STATUS_TOAST: Partial<Record<BookingStatus, (name: string) => string>> = {
    completed: (name) => `${name} marked as done`,
    cancelled: (name) => `${name}'s booking cancelled`,
    no_show: (name) => `${name} marked as no-show`,
}

const CONFIRM_TEXT = {
    cancelled: {
        title: "Cancel this booking?",
        confirmLabel: "Cancel booking",
        message: (name: string, day: string, time: string) => `${name}'s booking on ${day} at ${time} will be cancelled, and the time opens up for someone else.`,
    },
    no_show: {
        title: "Mark as a no-show?",
        confirmLabel: "Mark no-show",
        message: (name: string, day: string, time: string) => `${name} will be marked as not arriving for the booking on ${day} at ${time}.`,
    },
}

const STATUS_OPTIONS = ["All Statuses", "Confirmed", "In Progress", "Completed", "No-show", "Cancelled"]

const selectClass =
    "cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"

function branchName(branchId: string): string {
    return BRANCHES.find((branch) => branch.id === branchId)?.name ?? branchId
}

/**
 * Bookings for today and the days customers can already book. The manager passes their `branchId` (the API already
 * scopes the list to it) and may create bookings and set their status; the owner leaves it out and sees every branch,
 * with the branch next to each client.
 */
export function AppointmentsPanel({ branchId }: { branchId?: string }) {
    const isManager = branchId !== undefined
    const grid = isManager ? MANAGER_GRID : OWNER_GRID
    const headers = isManager
        ? ["Time", "Client", "Service", "Barber", "Price", "Status", "Action"]
        : ["Time", "Client", "Service", "Barber", "Price", "Status"]
    const [now, setNow] = useState(nowInBlantyre)
    const [dayOffset, setDayOffset] = useState(0)
    // What was last fetched, and for which day, so another day's rows are never shown under the chosen one.
    const [loaded, setLoaded] = useState<{ date: string; bookings: Booking[]; error: string | null } | null>(null)
    const [busyIds, setBusyIds] = useState<number[]>([])
    const [confirming, setConfirming] = useState<{ booking: Booking; status: "no_show" | "cancelled" } | null>(null)
    const [statusFilter, setStatusFilter] = useState("All Statuses")
    const [barberFilter, setBarberFilter] = useState("All Barbers")
    const [barberNames, setBarberNames] = useState<string[]>([])
    const [showModal, setShowModal] = useState(false)
    const latestRequest = useRef(0)

    const days = Array.from({ length: MAX_BOOKING_DAYS_AHEAD + 1 }, (_, offset) => {
        const value = addDays(now.date, offset)
        return { offset, date: value, label: ["Today", "Tomorrow"][offset] ?? formatBookingDay(value) }
    })
    const date = days[dayOffset].date
    const dayName = ["today", "tomorrow"][dayOffset] ?? formatBookingDay(date)
    const tableLabel = dayOffset < 2 ? `${days[dayOffset].label}'s bookings` : `Bookings for ${dayName}`
    const current = loaded?.date === date ? loaded : null
    const bookings = current?.bookings ?? []

    const loadBookings = useCallback((day: string, dayText: string) => {
        const request = ++latestRequest.current
        fetchBookings(day)
            .then((result) => {
                // A slower answer for a day picked earlier must not replace the newer one.
                if (request === latestRequest.current) setLoaded({ date: day, bookings: result, error: null })
            })
            .catch((err: unknown) => {
                if (request !== latestRequest.current) return
                if (err instanceof ApiRequestError && err.status === 401) {
                    navigate("admin")
                    return
                }
                const message = err instanceof ApiRequestError ? err.message : `Could not load bookings for ${dayText}.`
                setLoaded({ date: day, bookings: [], error: message })
            })
    }, [])

    useEffect(() => {
        loadBookings(date, dayName)
    }, [date, dayName, loadBookings])

    // Keeps the day buttons and the "has this time come yet" check current while the page stays open.
    useEffect(() => {
        const timer = window.setInterval(() => setNow(nowInBlantyre()), 30_000)
        return () => window.clearInterval(timer)
    }, [])

    useEffect(() => {
        const branchIds = branchId === undefined ? BRANCHES.map((branch) => branch.id) : [branchId]
        Promise.all(branchIds.map(fetchActiveBarbersForBranch))
            .then((lists) => setBarberNames([...new Set(lists.flat().map((barber) => barber.name))]))
            // Only the filter's options depend on this; "All Barbers" keeps working without them.
            .catch(() => setBarberNames([]))
    }, [branchId])

    const filtered = bookings.filter(
        (booking) =>
            (statusFilter === "All Statuses" || BOOKING_STATUS_LABEL[booking.status] === statusFilter.toUpperCase()) &&
            (barberFilter === "All Barbers" || booking.barber === barberFilter),
    )

    const setStatus = async (booking: Booking, status: BookingStatus) => {
        setBusyIds((ids) => [...ids, booking.id])
        try {
            const updated = await setBookingStatusApi(booking.id, status)
            setLoaded(
                (previous) =>
                    previous && {
                        ...previous,
                        bookings: previous.bookings.map((entry) => (entry.id === updated.id ? updated : entry)),
                    },
            )
            toast.success(STATUS_TOAST[status]?.(booking.customerName) ?? "Booking updated")
        } catch (err) {
            toast.error(err instanceof ApiRequestError ? err.message : "Could not update the booking.")
        } finally {
            setBusyIds((ids) => ids.filter((id) => id !== booking.id))
        }
    }

    return (
        <div>
            <Card className="mb-[18px] flex flex-wrap items-center gap-2.5 px-5 py-4">
                <div role="group" aria-label="Day" className="flex flex-wrap gap-2 max-md:w-full">
                    {days.map((day) => (
                        <button
                            key={day.offset}
                            type="button"
                            aria-pressed={dayOffset === day.offset}
                            onClick={() => setDayOffset(day.offset)}
                            className={cn(
                                "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold max-xl:min-h-9 max-md:min-h-11",
                                dayOffset === day.offset ? "neu-btn-primary" : "neu-btn text-muted-foreground",
                            )}
                        >
                            {day.label}
                        </button>
                    ))}
                </div>
                <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={selectClass}>
                    {STATUS_OPTIONS.map((option) => (
                        <option key={option}>{option}</option>
                    ))}
                </select>
                <select aria-label="Filter by barber" value={barberFilter} onChange={(event) => setBarberFilter(event.target.value)} className={selectClass}>
                    <option>All Barbers</option>
                    {barberNames.map((name) => (
                        <option key={name}>{name}</option>
                    ))}
                </select>
                {isManager && (
                    <>
                        <div className="flex-1" />
                        <button
                            onClick={() => setShowModal(true)}
                            className="neu-btn-primary cursor-pointer rounded-xl px-5 py-2 text-xs font-bold"
                        >
                            New booking
                        </button>
                    </>
                )}
            </Card>

            {current === null ? (
                <Card className="px-5 py-8 text-center">
                    <p role="status" className="text-[13px] text-muted-foreground">Loading bookings for {dayName}…</p>
                </Card>
            ) : current.error ? (
                <Card className="px-5 py-4">
                    <p role="alert" className="text-[13px] font-medium text-destructive">{current.error}</p>
                </Card>
            ) : (
                <Card className="overflow-hidden">
                    <Table label={tableLabel}>
                        <HeaderRow headers={headers} className={cn(grid, "sticky top-0 z-10 border-b border-border bg-muted px-5 py-3 max-xl:sr-only")} />
                        {filtered.map((booking, index) => {
                            const open = booking.status === "confirmed" || booking.status === "in_progress"
                            const busy = busyIds.includes(booking.id)
                            // "HH:MM" and "YYYY-MM-DD" sort as text. The listed day is the booking's day.
                            const started = date < now.date || (date === now.date && booking.timeSlot <= now.time)
                            const which = `${booking.customerName}'s ${booking.timeSlot} booking`
                            return (
                                <TableRow key={booking.id} index={index} role="row" className={grid}>
                                    <Cell className="text-[13px] font-semibold text-foreground">{booking.timeSlot}</Cell>
                                    <Cell as="div" className="min-w-0 max-xl:col-span-2 max-xl:row-start-2">
                                        <p className="text-[13px] font-semibold text-foreground max-xl:break-words xl:truncate">{booking.customerName}</p>
                                        <p className="text-[12px] text-muted-foreground max-xl:break-words xl:truncate">
                                            {!isManager ? `${booking.customerPhone || "—"} · ${branchName(booking.branchId)}` : booking.customerPhone || "—"}
                                        </p>
                                    </Cell>
                                    <Cell as="div" className="min-w-0 max-xl:col-span-2">
                                        <p className="text-xs text-muted-foreground max-xl:break-words xl:truncate">{booking.service}</p>
                                        {booking.notes && <p className="break-words text-[12px] text-foreground">{booking.notes}</p>}
                                    </Cell>
                                    <Cell className="text-xs text-muted-foreground max-xl:break-words xl:truncate">
                                        <span className="xl:hidden">Barber: </span>
                                        {booking.barber}
                                    </Cell>
                                    <Cell className="text-[13px] font-semibold tabular-nums text-foreground max-xl:justify-self-end">{booking.price || "—"}</Cell>
                                    <Cell className="max-xl:col-start-2 max-xl:row-start-1 max-xl:justify-self-end">
                                        <Badge tone={APPT_STATUS_TONE[BOOKING_STATUS_LABEL[booking.status]]}>
                                            {apptStatusText(BOOKING_STATUS_LABEL[booking.status])}
                                        </Badge>
                                    </Cell>
                                    {isManager && (
                                        <Cell as="div" className="flex gap-1.5 max-xl:col-span-2 max-xl:mt-1 max-xl:gap-2.5">
                                            <button
                                                type="button"
                                                onClick={() => void setStatus(booking, "completed")}
                                                disabled={!open || !started || busy}
                                                aria-label={`Mark ${which} as done`}
                                                className={ACTION_BUTTON}
                                            >
                                                Mark done
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setConfirming({ booking, status: "no_show" })}
                                                disabled={!open || !started || busy}
                                                aria-label={`Mark ${which} as a no-show`}
                                                className={ACTION_BUTTON}
                                            >
                                                No-show
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setConfirming({ booking, status: "cancelled" })}
                                                disabled={!open || busy}
                                                aria-label={`Cancel ${which}`}
                                                className={ACTION_BUTTON}
                                            >
                                                Cancel
                                            </button>
                                        </Cell>
                                    )}
                                </TableRow>
                            )
                        })}
                    </Table>
                    {filtered.length === 0 && <EmptyState message={`No bookings for ${dayName}.`} />}
                </Card>
            )}

            {confirming && (
                <ConfirmDialog
                    destructive
                    title={CONFIRM_TEXT[confirming.status].title}
                    message={CONFIRM_TEXT[confirming.status].message(confirming.booking.customerName, formatBookingDay(date), confirming.booking.timeSlot)}
                    confirmLabel={CONFIRM_TEXT[confirming.status].confirmLabel}
                    onCancel={() => setConfirming(null)}
                    onConfirm={() => {
                        setConfirming(null)
                        void setStatus(confirming.booking, confirming.status)
                    }}
                />
            )}

            {isManager && showModal && (
                <NewBookingModal
                    branchId={branchId}
                    date={date}
                    onClose={() => setShowModal(false)}
                    onCreated={() => {
                        loadBookings(date, dayName)
                        toast.success("Booking created")
                    }}
                />
            )}
        </div>
    )
}
