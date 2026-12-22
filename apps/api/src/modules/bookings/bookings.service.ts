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

const ANY_BARBER = "Any Available"

type Db = Pick<typeof pool, "query">

export class SlotFullError extends Error {}

/** The shop was marked closed for the whole day (branch_days), so nothing can be booked on it. */
export class ShopClosedError extends Error {
    constructor() {
        super("The shop is closed on this day. Please choose another day.")
    }
}

export class NoBarbersError extends Error {
    constructor() {
        super("This branch has no barbers available right now. Please choose another branch or call the shop.")
    }
}

/** True when the branch has a 'closed' record for this date. An open day (even with an ended shift) or no record is not closed. */
async function isShopClosed(db: Db, branchId: string, date: string): Promise<boolean> {
    const result = await db.query("SELECT 1 FROM branch_days WHERE branch_id = $1 AND day = $2::date AND status = 'closed'", [
        branchId,
        date,
    ])
    return (result.rowCount ?? 0) > 0
}

/** One phone number may hold at most this many upcoming, non-cancelled bookings (public endpoint only). */
export const MAX_ACTIVE_BOOKINGS_PER_PHONE = 2

export class PhoneBookingLimitError extends Error {
    constructor() {
        super(
            `You already have ${MAX_ACTIVE_BOOKINGS_PER_PHONE} upcoming bookings. Please call the shop to change or cancel one.`,
        )
    }
}

export class PhoneDayBookingLimitError extends Error {
    constructor() {
        super("You already have a booking on this day. Please choose another day or call the shop.")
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
    notes?: string
    /** Apply the per-phone cap. Set for the public endpoint only; staff-created bookings skip it. */
    enforcePhoneLimit?: boolean
}

/**
 * The barber must actually work at the chosen branch (or be the "Any
 * Available" placeholder) — otherwise cross-branch bookings slip in and the
 * per-barber double-booking guard can't do its job. A barber who exists only at
 * another branch is a 403; an unknown or inactive one is a 400.
 */
export async function assertBarberAtBranch(branchId: string, barber: string, db: Db = pool): Promise<void> {
    if (barber === ANY_BARBER) return
    // Inside a transaction, lock the row so a barber being removed or moved is waited for and re-read.
    const lock = db === pool ? "" : " FOR SHARE"
    const result = await db.query<{ branch_id: string; active: boolean }>(
        `SELECT branch_id, active FROM barbers WHERE name = $1${lock}`,
        [barber],
    )
    const here = result.rows.filter((row) => row.branch_id === branchId)
    if (here.some((row) => row.active)) return
    if (here.length === 0 && result.rows.length > 0) throw new BarberForbiddenError("This barber belongs to another branch")
    throw new BarberBranchMismatchError(`${barber} does not work at this branch`)
}

export class BarberBranchMismatchError extends Error {}

/** The named barber exists, but at a different branch. */
export class BarberForbiddenError extends Error {}

export class UnknownServiceError extends Error {
    constructor(name: string) {
        super(`Unknown service: ${name}. Please choose from the price list.`)
    }
}

/**
 * The booking price, derived from the services table — never from the client.
 * Format matches the web's formatTotal: "MK10000", prefixed "From " when any
 * service is a range (price_max set) or has no fixed price (0).
 * Every name must be an active service — unknown names throw UnknownServiceError.
 */
export async function priceForServices(names: string[]): Promise<string> {
    const result = await pool.query<{ name: string; price: number; price_max: number | null }>(
        "SELECT name, price, price_max FROM services WHERE active = true AND name = ANY($1::text[])",
        [names],
    )
    const byName = new Map(result.rows.map((row) => [row.name, row]))
    let sum = 0
    let approximate = false
    for (const name of names) {
        const row = byName.get(name)
        if (!row) throw new UnknownServiceError(name)
        sum += row.price
        if (row.price === 0 || row.price_max !== null) approximate = true
    }
    return `${approximate ? "From " : ""}MK${sum}`
}

/** Serialises concurrent bookings for one branch+date+slot until the transaction ends. */
async function lockSlot(db: Db, branchId: string, date: string, timeSlot: string): Promise<void> {
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1 || ':' || $2::date::text || ':' || $3))", [branchId, date, timeSlot])
}

/** How many bookings a slot takes: one per active barber at the branch. */
async function slotCapacity(db: Db, branchId: string): Promise<number> {
    const result = await db.query<{ count: string }>("SELECT count(*) AS count FROM barbers WHERE branch_id = $1 AND active = true", [branchId])
    return Number(result.rows[0].count)
}

/**
 * Rejects a booking when the phone already holds the maximum number of upcoming bookings
 * that still count (anything not cancelled, no-show or completed), across all branches.
 * The phone lock serialises parallel requests for the same number until the transaction ends.
 */
async function assertPhoneUnderLimit(db: Db, phone: string): Promise<void> {
    await db.query("SELECT pg_advisory_xact_lock(hashtext('phone:' || $1))", [phone])
    const now = nowInBlantyre()
    const result = await db.query<{ count: string }>(
        `SELECT count(*) AS count FROM bookings
         WHERE customer_phone = $1
           AND status NOT IN ('cancelled', 'no_show', 'completed')
           AND (booking_date > $2::date OR (booking_date = $2::date AND time_slot >= $3))`,
        [phone, now.date, now.time],
    )
    if (Number(result.rows[0].count) >= MAX_ACTIVE_BOOKINGS_PER_PHONE) throw new PhoneBookingLimitError()
}

/**
 * Rejects a booking when the phone already has one on the same calendar day (any branch).
 * Cancelled and no-show bookings do not count; completed ones do. Must run after
 * assertPhoneUnderLimit, whose phone lock serialises parallel requests. excludeId is for edits.
 */
async function assertPhoneFreeOnDay(db: Db, phone: string, date: string, excludeId?: number): Promise<void> {
    const result = await db.query<{ count: string }>(
        `SELECT count(*) AS count FROM bookings
         WHERE customer_phone = $1 AND booking_date = $2::date
           AND status NOT IN ('cancelled', 'no_show')
           AND ($3::int IS NULL OR id <> $3)`,
        [phone, date, excludeId ?? null],
    )
    if (Number(result.rows[0].count) > 0) throw new PhoneDayBookingLimitError()
}

async function assertSlotHasRoom(db: Db, branchId: string, date: string, timeSlot: string): Promise<void> {
    const booked = await db.query<{ count: string }>(
        `SELECT count(*) AS count FROM bookings
         WHERE branch_id = $1 AND booking_date = $2::date AND time_slot = $3 AND status != 'cancelled'`,
        [branchId, date, timeSlot],
    )
    const capacity = await slotCapacity(db, branchId)
    if (capacity === 0) throw new NoBarbersError()
    if (Number(booked.rows[0].count) >= capacity) throw new SlotFullError()
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
    await assertBarberAtBranch(input.branchId, input.barber)
    const price = await priceForServices(input.services)
    const bookingDate = input.bookingDate ?? nowInBlantyre().date
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        await lockSlot(client, input.branchId, bookingDate, input.timeSlot)
        if (await isShopClosed(client, input.branchId, bookingDate)) throw new ShopClosedError()
        if (input.enforcePhoneLimit && input.customerPhone) {
            await assertPhoneUnderLimit(client, input.customerPhone)
            await assertPhoneFreeOnDay(client, input.customerPhone, bookingDate)
        }
        await assertSlotHasRoom(client, input.branchId, bookingDate, input.timeSlot)
        // Checked again under a row lock, so a barber removed since the check above can't get this booking.
        await assertBarberAtBranch(input.branchId, input.barber, client)
        const result = await client.query<BookingRow>(
            `INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price, notes)
             VALUES ($1, $2, $3, $4, $5, $6::date, $7, $8, $9)
             RETURNING *`,
            [
                input.branchId,
                input.services,
                input.barber,
                input.customerName,
                input.customerPhone ?? "",
                bookingDate,
                input.timeSlot,
                price,
                input.notes ?? null,
            ],
        )
        await client.query("COMMIT")
        return toBooking(result.rows[0])
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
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
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const existing = await client.query<BookingRow & { date_key: string }>(
            "SELECT *, booking_date::text AS date_key FROM bookings WHERE id = $1",
            [id],
        )
        const row = existing.rows[0]
        if (!row) {
            await client.query("ROLLBACK")
            return null
        }
        // Reconfirming a cancelled booking takes a place in the slot again, so it needs room.
        if (row.status === "cancelled" && status !== "cancelled") {
            await lockSlot(client, row.branch_id, row.date_key, row.time_slot)
            await assertSlotHasRoom(client, row.branch_id, row.date_key, row.time_slot)
        }
        const result = await client.query<BookingRow>("UPDATE bookings SET status = $2 WHERE id = $1 RETURNING *", [id, status])
        await client.query("COMMIT")
        return toBooking(result.rows[0])
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

export async function getAvailableSlots(input: { branchId: string; barber: string; date: string }): Promise<string[]> {
    const allSlots = generateBranchSlots(input.branchId)
    if (allSlots.length === 0) return []
    if (await isShopClosed(pool, input.branchId, input.date)) return []

    const result = await pool.query<{ time_slot: string; barber: string }>(
        `SELECT time_slot, barber FROM bookings
         WHERE branch_id = $1 AND booking_date = $2::date AND status != 'cancelled'`,
        [input.branchId, input.date],
    )
    const totals = new Map<string, number>()
    const barberBooked = new Set<string>()
    for (const row of result.rows) {
        totals.set(row.time_slot, (totals.get(row.time_slot) ?? 0) + 1)
        if (row.barber === input.barber) barberBooked.add(row.time_slot)
    }
    const capacity = await slotCapacity(pool, input.branchId)

    // Drop slots that are full, already past, or more than 48 hours away (lib/booking-date.ts).
    const now = nowInBlantyre()
    return allSlots.filter(
        (slot) =>
            (totals.get(slot) ?? 0) < capacity &&
            (input.barber === ANY_BARBER || !barberBooked.has(slot)) &&
            bookingTimeError(input.date, slot, now) === null,
    )
}
