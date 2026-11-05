import { pool } from "../../config/db"
import { generateBranchSlots, nowInBlantyre } from "./bookings.slots"
import { bookingTimeError } from "../../lib/booking-date"

export type BookingStatus = "confirmed" | "in_progress" | "completed" | "no_show" | "cancelled"

export interface Booking {
    id: number
    branchId: string
    services: string[]
    /** Joined display string ("Haircut & Shave + Beard Trim") — legacy field, appointment views read it. */
    service: string
    barber: string
    customerName: string
    customerPhone: string
    bookingDate: string
    timeSlot: string
    price: string
    status: BookingStatus
    createdAt: string
    notes: string | null
}

interface BookingRow {
    id: number
    branch_id: string
    services: string[]
    barber: string
    customer_name: string
    customer_phone: string
    booking_date: string
    time_slot: string
    price: string
    status: BookingStatus
    created_at: string
    notes: string | null
}

function toBooking(row: BookingRow): Booking {
    return {
        id: row.id,
        branchId: row.branch_id,
        services: row.services,
        service: row.services.join(" + "),
        barber: row.barber,
        customerName: row.customer_name,
        customerPhone: row.customer_phone,
        bookingDate: row.booking_date,
        timeSlot: row.time_slot,
        price: row.price,
        status: row.status,
        createdAt: row.created_at,
        notes: row.notes,
    }
}

export interface CreateBookingInput {
    branchId: string
    services: string[]
    barber: string
    customerName: string
    customerPhone?: string
    bookingDate?: string
    timeSlot: string
    price?: string
    notes?: string
}

/**
 * The barber must actually work at the chosen branch (or be the "Any
 * Available" placeholder) — otherwise cross-branch bookings slip in and the
 * per-barber double-booking guard can't do its job.
 */
export async function assertBarberAtBranch(branchId: string, barber: string): Promise<void> {
    if (barber === "Any Available") return
    const result = await pool.query("SELECT 1 FROM barbers WHERE branch_id = $1 AND name = $2 AND active = true", [branchId, barber])
    if (result.rowCount === 0) {
        throw new BarberBranchMismatchError(`${barber} does not work at this branch`)
    }
}

export class BarberBranchMismatchError extends Error {}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
    await assertBarberAtBranch(input.branchId, input.barber)
    const result = await pool.query<BookingRow>(
        `INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price, notes)
         VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9)
         RETURNING *`,
        [
            input.branchId,
            input.services,
            input.barber,
            input.customerName,
            input.customerPhone ?? "",
            input.bookingDate ?? nowInBlantyre().date,
            input.timeSlot,
            input.price ?? "",
            input.notes ?? null,
        ],
    )
    return toBooking(result.rows[0])
}

export async function listBookings(filter: {
    branchId?: string
    date?: string
    from?: string
    to?: string
}): Promise<Booking[]> {
    const clauses: string[] = []
    const params: string[] = []
    if (filter.branchId) {
        params.push(filter.branchId)
        clauses.push(`branch_id = $${params.length}`)
    }
    if (filter.date) {
        params.push(filter.date)
        clauses.push(`booking_date = $${params.length}::date`)
    }
    if (filter.from) {
        params.push(filter.from)
        clauses.push(`booking_date >= $${params.length}::date`)
    }
    if (filter.to) {
        params.push(filter.to)
        clauses.push(`booking_date <= $${params.length}::date`)
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : ""
    const result = await pool.query<BookingRow>(
        `SELECT * FROM bookings ${where} ORDER BY booking_date DESC, time_slot ASC`,
        params,
    )
    return result.rows.map(toBooking)
}

export async function findBookingById(id: number): Promise<Booking | null> {
    const result = await pool.query<BookingRow>("SELECT * FROM bookings WHERE id = $1", [id])
    return result.rows[0] ? toBooking(result.rows[0]) : null
}

export async function updateBookingStatus(id: number, status: BookingStatus): Promise<Booking | null> {
    const result = await pool.query<BookingRow>(
        "UPDATE bookings SET status = $2 WHERE id = $1 RETURNING *",
        [id, status],
    )
    return result.rows[0] ? toBooking(result.rows[0]) : null
}

export async function getAvailableSlots(input: { branchId: string; barber: string; date: string }): Promise<string[]> {
    const allSlots = generateBranchSlots(input.branchId)
    if (allSlots.length === 0) return []

    const result = await pool.query<{ time_slot: string }>(
        `SELECT time_slot FROM bookings
         WHERE branch_id = $1 AND barber = $2 AND booking_date = $3::date AND status != 'cancelled'`,
        [input.branchId, input.barber, input.date],
    )
    const booked = new Set(result.rows.map((row) => row.time_slot))

    // Drop slots that are taken, already past, or more than 48 hours away (lib/booking-date.ts).
    const now = nowInBlantyre()
    return allSlots.filter((slot) => !booked.has(slot) && bookingTimeError(input.date, slot, now) === null)
}
