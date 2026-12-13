import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { Badge, Card } from "@/components/dashboard/primitives"
import { Cell, EmptyState, HeaderRow, Table, TableRow } from "@/components/dashboard/table"
import { APPT_STATUS_TONE, apptStatusText } from "@/components/dashboard/dashboard-data"
import { BOOKING_STATUS_LABEL, fetchBookings, setBookingStatusApi, todayInBlantyre, type Booking } from "@/lib/bookings"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { fetchActiveBarbersForBranch } from "@/lib/staff"
import { BRANCHES } from "@/constants/branches"
import { NewBookingModal } from "@/components/manager/NewBookingModal"

// The manager's table has a time column of fixed width and an action column; the owner's spans all branches.
const MANAGER_GRID = "grid grid-cols-[80px_1fr_1.2fr_1fr_0.8fr_0.8fr_100px] items-center gap-2"
const OWNER_GRID = "grid grid-cols-[1fr_1.4fr_1fr_1fr_0.8fr_0.8fr] items-center gap-2"

const STATUS_OPTIONS = ["All Statuses", "Confirmed", "In Progress", "Completed", "No-show", "Cancelled"]

const selectClass =
    "cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"

function branchName(branchId: string): string {
    return BRANCHES.find((branch) => branch.id === branchId)?.name ?? branchId
}

/**
 * Today's bookings. The manager passes their `branchId` (the API already scopes the list to it) and may create
 * bookings and mark them done; the owner leaves it out and sees every branch, with the branch next to each client.
 */
export function AppointmentsPanel({
    branchId,
    canCreate = false,
    canMarkDone = false,
}: {
    branchId?: string
    canCreate?: boolean
    canMarkDone?: boolean
}) {
    const showBranch = branchId === undefined
    const grid = canMarkDone ? MANAGER_GRID : OWNER_GRID
    const headers = canMarkDone
        ? ["Time", "Client", "Service", "Barber", "Price", "Status", "Action"]
        : ["Time", "Client", "Service", "Barber", "Price", "Status"]
    const [bookings, setBookings] = useState<Booking[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [statusFilter, setStatusFilter] = useState("All Statuses")
    const [barberFilter, setBarberFilter] = useState("All Barbers")
    const [barberNames, setBarberNames] = useState<string[]>([])
    const [showModal, setShowModal] = useState(false)

    const refreshBookings = () => {
        fetchBookings(todayInBlantyre())
            .then(setBookings)
            .catch((err: unknown) => {
                if (err instanceof ApiRequestError && err.status === 401) {
                    navigate("admin")
                    return
                }
                setError(err instanceof ApiRequestError ? err.message : "Could not load today's bookings.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refreshBookings()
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

    const markDone = async (booking: Booking) => {
        try {
            const updated = await setBookingStatusApi(booking.id, "completed")
            setBookings((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
            toast.success(`${booking.customerName} marked as done`)
        } catch (err) {
            toast.error(err instanceof ApiRequestError ? err.message : "Could not update the booking.")
        }
    }

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p role="alert" className="text-[13px] font-medium text-destructive">{error}</p>
            </Card>
        )
    }
    if (loading) {
        return (
            <Card className="px-5 py-8 text-center">
                <p role="status" className="text-[13px] text-muted-foreground">Loading today's bookings…</p>
            </Card>
        )
    }

    return (
        <div>
            <Card className="mb-[18px] flex flex-wrap items-center gap-2.5 px-5 py-4">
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
                {canCreate && (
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

            <Card className="overflow-hidden">
                <Table label="Today's bookings">
                    <HeaderRow headers={headers} className={cn(grid, "sticky top-0 z-10 border-b border-border bg-muted px-5 py-3")} />
                    {filtered.map((booking, index) => (
                        <TableRow key={booking.id} index={index} role="row" className={grid}>
                            <Cell className="text-[13px] font-semibold text-foreground">{booking.timeSlot}</Cell>
                            <Cell as="div" className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-foreground">{booking.customerName}</p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {showBranch ? `${booking.customerPhone || "—"} · ${branchName(booking.branchId)}` : booking.customerPhone || "—"}
                                </p>
                            </Cell>
                            <Cell className="truncate text-xs text-muted-foreground">{booking.service}</Cell>
                            <Cell className="truncate text-xs text-muted-foreground">{booking.barber}</Cell>
                            <Cell className="text-[13px] font-semibold tabular-nums text-foreground">{booking.price || "—"}</Cell>
                            <Cell>
                                <Badge tone={APPT_STATUS_TONE[BOOKING_STATUS_LABEL[booking.status]]}>
                                    {apptStatusText(BOOKING_STATUS_LABEL[booking.status])}
                                </Badge>
                            </Cell>
                            {canMarkDone && (
                                <Cell as="div">
                                    <button
                                        type="button"
                                        onClick={() => void markDone(booking)}
                                        disabled={booking.status === "completed" || booking.status === "cancelled"}
                                        aria-label={`Mark ${booking.customerName}'s ${booking.timeSlot} booking as done`}
                                        className="neu-btn w-full cursor-pointer rounded-xl px-2.5 py-[5px] text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:cursor-default disabled:opacity-40"
                                    >
                                        Mark done
                                    </button>
                                </Cell>
                            )}
                        </TableRow>
                    ))}
                </Table>
                {filtered.length === 0 && <EmptyState message="No bookings for today." />}
            </Card>

            {canCreate && branchId !== undefined && showModal && (
                <NewBookingModal
                    branchId={branchId}
                    onClose={() => setShowModal(false)}
                    onCreated={() => {
                        refreshBookings()
                        toast.success("Booking created")
                    }}
                />
            )}
        </div>
    )
}
