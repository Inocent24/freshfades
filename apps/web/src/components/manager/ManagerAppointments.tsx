import { useEffect, useState } from "react"
import { navigate } from "@/lib/router"
import { Badge, Card } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE } from "@/components/dashboard/dashboard-data"
import { BOOKING_STATUS_LABEL, fetchBookings, setBookingStatusApi, type Booking } from "@/lib/bookings"
import { ApiRequestError } from "@/lib/api"
import { BARBERS } from "@/constants/barbers"
import { NewBookingModal } from "@/components/manager/NewBookingModal"

const GRID = "grid grid-cols-[80px_1fr_1.2fr_1fr_0.8fr_0.8fr_100px] items-center gap-2"

const STATUS_OPTIONS = ["All Statuses", "Confirmed", "In Progress", "Completed", "No-show", "Cancelled"]

const selectClass =
    "cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"

function todayIso(): string {
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function ManagerAppointments({ branchId }: { branchId: string }) {
    const [bookings, setBookings] = useState<Booking[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [statusFilter, setStatusFilter] = useState("All Statuses")
    const [barberFilter, setBarberFilter] = useState("All Barbers")
    const [showModal, setShowModal] = useState(false)
    const [toast, setToast] = useState(false)

    const refreshBookings = () => {
        fetchBookings(todayIso())
            .then(setBookings)
            .catch((err: unknown) => {
                if (err instanceof ApiRequestError && err.status === 401) {
                    navigate("login")
                    return
                }
                setError(err instanceof ApiRequestError ? err.message : "Could not load today's bookings.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refreshBookings()
    }, [])

    const filtered = bookings.filter(
        (booking) =>
            (statusFilter === "All Statuses" || BOOKING_STATUS_LABEL[booking.status] === statusFilter.toUpperCase()) &&
            (barberFilter === "All Barbers" || booking.barber === barberFilter),
    )

    const markDone = async (booking: Booking) => {
        try {
            const updated = await setBookingStatusApi(booking.id, "completed")
            setBookings((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Could not update the booking.")
        }
    }

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p className="text-[13px] font-medium text-red-600">{error}</p>
            </Card>
        )
    }
    if (loading) {
        return (
            <Card className="px-5 py-8 text-center">
                <p className="text-[13px] text-muted-foreground">Loading today's bookings…</p>
            </Card>
        )
    }

    return (
        <div>
            <Card className="mb-[18px] flex flex-wrap items-center gap-2.5 px-5 py-4">
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={selectClass}>
                    {STATUS_OPTIONS.map((option) => (
                        <option key={option}>{option}</option>
                    ))}
                </select>
                <select value={barberFilter} onChange={(event) => setBarberFilter(event.target.value)} className={selectClass}>
                    <option>All Barbers</option>
                    {BARBERS.filter((barber) => barber.id !== "any").map((barber) => (
                        <option key={barber.id}>{barber.name}</option>
                    ))}
                </select>
                <div className="flex-1" />
                <button
                    onClick={() => setShowModal(true)}
                    className="cursor-pointer rounded-md border-none bg-primary px-5 py-2 text-xs font-bold tracking-[1px] text-primary-foreground"
                >
                    + NEW BOOKING
                </button>
            </Card>

            <Card className="overflow-hidden">
                <div className={`${GRID} border-b border-border bg-muted px-5 py-3`}>
                    {["TIME", "CLIENT", "SERVICE", "BARBER", "PRICE", "STATUS", "ACTION"].map((header) => (
                        <span key={header} className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {filtered.map((booking) => (
                    <div key={booking.id} className={`${GRID} border-b border-muted px-5 py-3.5 last:border-b-0`}>
                        <span className="text-[13px] font-semibold text-foreground">{booking.timeSlot}</span>
                        <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">{booking.customerName}</p>
                            <p className="truncate text-[11px] text-muted-foreground">{booking.customerPhone || "—"}</p>
                        </div>
                        <span className="truncate text-xs text-muted-foreground">{booking.service}</span>
                        <span className="truncate text-xs text-muted-foreground">{booking.barber}</span>
                        <span className="text-[13px] font-semibold tabular-nums text-foreground">{booking.price || "—"}</span>
                        <span>
                            <Badge tone={APPT_STATUS_TONE[BOOKING_STATUS_LABEL[booking.status]]}>
                                {BOOKING_STATUS_LABEL[booking.status]}
                            </Badge>
                        </span>
                        <button
                            onClick={() => void markDone(booking)}
                            disabled={booking.status === "completed" || booking.status === "cancelled"}
                            className="cursor-pointer rounded-[5px] border border-border bg-transparent px-2.5 py-[5px] text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:cursor-default disabled:opacity-40"
                        >
                            Mark done
                        </button>
                    </div>
                ))}
                {filtered.length === 0 && (
                    <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No bookings for today.</p>
                )}
            </Card>

            {showModal && (
                <NewBookingModal
                    branchId={branchId}
                    onClose={() => setShowModal(false)}
                    onCreated={() => {
                        refreshBookings()
                        setToast(true)
                        setTimeout(() => setToast(false), 3000)
                    }}
                />
            )}
            {toast && (
                <div className="fixed bottom-6 right-6 z-[60] rounded-lg border border-green-500/30 bg-green-500/10 px-5 py-3 text-[13px] font-semibold text-green-600 shadow-lg">
                    Booking created ✓
                </div>
            )}
        </div>
    )
}
