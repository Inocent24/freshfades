import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"
import { createAuditEntry } from "../audit/audit.service"
import { branchName } from "../../constants/directory"
import { nowInBlantyre } from "../bookings/bookings.slots"

type Db = Pick<typeof pool, "query">

/** Start of today on Blantyre's calendar, so "today" never depends on the database session time zone. */
const BLANTYRE_DAY_START = "(date_trunc('day', now() AT TIME ZONE 'Africa/Blantyre') AT TIME ZONE 'Africa/Blantyre')"

export type ClockAction = "in" | "out"

export interface ClockStatus {
    barberId: string
    clockedIn: boolean
    /** ISO datetime of today's latest 'in' event; null when clocked out or no events. */
    clockInTime: string | null
}

interface LatestEventRow {
    barber_id: string
    action: ClockAction
}

interface LatestInRow {
    barber_id: string
    created_at: string
}

/** One derived status per barber with clock events today at this branch. */
export async function clockStatuses(branchId: string, db: Db = pool): Promise<ClockStatus[]> {
    const latest = await db.query<LatestEventRow>(
        `SELECT DISTINCT ON (barber_id) barber_id, action
         FROM staff_clock_events
         WHERE branch_id = $1 AND created_at >= ${BLANTYRE_DAY_START}
         ORDER BY barber_id, created_at DESC`,
        [branchId],
    )
    const latestIn = await db.query<LatestInRow>(
        `SELECT DISTINCT ON (barber_id) barber_id, created_at
         FROM staff_clock_events
         WHERE branch_id = $1 AND action = 'in' AND created_at >= ${BLANTYRE_DAY_START}
         ORDER BY barber_id, created_at DESC`,
        [branchId],
    )
    const latestInTime = new Map(latestIn.rows.map((row) => [row.barber_id, row.created_at]))

    return latest.rows.map((row) => ({
        barberId: row.barber_id,
        clockedIn: row.action === "in",
        clockInTime: row.action === "in" ? (latestInTime.get(row.barber_id) ?? null) : null,
    }))
}

async function statusFor(branchId: string, barberId: string, db: Db = pool): Promise<ClockStatus> {
    const statuses = await clockStatuses(branchId, db)
    return (
        statuses.find((status) => status.barberId === barberId) ?? {
            barberId,
            clockedIn: false,
            clockInTime: null,
        }
    )
}

/** Records a clock-in/out event for an active barber of this branch; rejects a no-op transition (already in/out) as 409. */
export async function recordClock(
    branchId: string,
    barberId: string,
    action: ClockAction,
    actor: string,
): Promise<ClockStatus> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        // One clock event at a time per barber, so two quick taps can't both pass the check below.
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`clock:${barberId}`])

        const barber = await client.query<{ branch_id: string; active: boolean; name: string }>(
            "SELECT branch_id, active, name FROM barbers WHERE id = $1",
            [barberId],
        )
        if (!barber.rows[0]) throw new ApiError(400, "Unknown barber")
        if (barber.rows[0].branch_id !== branchId) throw new ApiError(403, "This barber belongs to another branch")
        if (!barber.rows[0].active) throw new ApiError(400, "This barber is no longer active")

        const current = await statusFor(branchId, barberId, client)
        if (current.clockedIn === (action === "in")) {
            throw new ApiError(409, `Already clocked ${action}`)
        }

        await client.query("INSERT INTO staff_clock_events (branch_id, barber_id, action) VALUES ($1, $2, $3)", [
            branchId,
            barberId,
            action,
        ])
        await createAuditEntry(
            {
                branchId,
                actor,
                action: action === "in" ? "clock_in" : "clock_out",
                description: `${barber.rows[0].name} clocked ${action}`,
            },
            client,
        )
        const status = await statusFor(branchId, barberId, client)
        await client.query("COMMIT")
        return status
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}

export interface Barber {
    id: string
    branchId: string
    name: string
    active: boolean
}

interface BarberRow {
    id: string
    branch_id: string
    name: string
    active: boolean
}

function toBarber(row: BarberRow): Barber {
    return { id: row.id, branchId: row.branch_id, name: row.name, active: row.active }
}

function slugify(name: string): string {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
}

/** Slugifies the name and appends -2, -3, … until the id is free (barbers.id is a plain TEXT PK, not auto-generated). */
async function generateBarberId(name: string): Promise<string> {
    const base = slugify(name) || "barber"
    let candidate = base
    let suffix = 2
    while (true) {
        const existing = await pool.query("SELECT 1 FROM barbers WHERE id = $1", [candidate])
        if (existing.rowCount === 0) return candidate
        candidate = `${base}-${suffix}`
        suffix += 1
    }
}

export async function listBarbersByBranch(branchId: string, opts: { activeOnly?: boolean } = {}): Promise<Barber[]> {
    const activeClause = opts.activeOnly ? "AND active = true" : ""
    const result = await pool.query<BarberRow>(
        `SELECT * FROM barbers WHERE branch_id = $1 ${activeClause} ORDER BY name`,
        [branchId],
    )
    return result.rows.map(toBarber)
}

export async function findBarberById(id: string): Promise<Barber | null> {
    const result = await pool.query<BarberRow>("SELECT * FROM barbers WHERE id = $1", [id])
    return result.rows[0] ? toBarber(result.rows[0]) : null
}

export interface CreateBarberInput {
    name: string
    branchId: string
}

export async function createBarber(input: CreateBarberInput): Promise<Barber> {
    const id = await generateBarberId(input.name)
    const result = await pool.query<BarberRow>(
        `INSERT INTO barbers (id, branch_id, name) VALUES ($1, $2, $3) RETURNING *`,
        [id, input.branchId, input.name],
    )
    return toBarber(result.rows[0])
}

export interface UpdateBarberInput {
    name?: string
    branchId?: string
}

export interface CustomerToCall {
    id: number
    customerName: string
    customerPhone: string
    bookingDate: string
    timeSlot: string
}

export interface ReleasedBookings {
    /** Confirmed bookings changed to "Any Available". */
    moved: number
    /** Those of them in a slot that now has more bookings than the branch has barbers. */
    toCall: CustomerToCall[]
}

/**
 * Changes a departed barber's upcoming bookings to "Any Available" (bookings store the barber by name).
 * Run inside the transaction, after the barber row has been deactivated or moved. Cancelled ones change
 * too, so reconfirming one later doesn't bring the barber back.
 */
async function releaseUpcomingBookings(client: Db, branchId: string, barberName: string): Promise<ReleasedBookings> {
    const namesake = await client.query("SELECT 1 FROM barbers WHERE branch_id = $1 AND name = $2 AND active = true", [
        branchId,
        barberName,
    ])
    if (namesake.rows.length > 0) return { moved: 0, toCall: [] }

    const now = nowInBlantyre()
    const changed = await client.query<{ id: number; status: string }>(
        `UPDATE bookings SET barber = 'Any Available'
         WHERE branch_id = $1 AND barber = $2 AND status IN ('confirmed', 'cancelled')
           AND (booking_date > $3::date OR (booking_date = $3::date AND time_slot >= $4))
         RETURNING id, status`,
        [branchId, barberName, now.date, now.time],
    )
    const confirmed = changed.rows.filter((row) => row.status === "confirmed").map((row) => row.id)

    const overFull = await client.query<CustomerToCall>(
        `SELECT b.id, b.customer_name AS "customerName", b.customer_phone AS "customerPhone",
                b.booking_date::text AS "bookingDate", b.time_slot AS "timeSlot"
         FROM bookings b
         WHERE b.id = ANY($1::int[])
           AND (SELECT count(*) FROM bookings o
                WHERE o.branch_id = b.branch_id AND o.booking_date = b.booking_date
                  AND o.time_slot = b.time_slot AND o.status != 'cancelled')
             > (SELECT count(*) FROM barbers WHERE branch_id = b.branch_id AND active = true)
         ORDER BY b.booking_date, b.time_slot, b.id`,
        [confirmed],
    )
    return { moved: confirmed.length, toCall: overFull.rows }
}

/** Audit text for a barber leaving. Times only: customer names and phones stay out of the log. */
function departureDescription(headline: string, { moved, toCall }: ReleasedBookings): string {
    const parts = [headline]
    if (moved > 0) parts.push(`${moved} upcoming ${moved === 1 ? "booking" : "bookings"} changed to Any Available.`)
    if (toCall.length > 0) {
        const times = toCall.map((call) => `${call.bookingDate} ${call.timeSlot}`).join(", ")
        parts.push(`${toCall.length} ${toCall.length === 1 ? "customer" : "customers"} to call: ${times}.`)
    }
    return parts.join(" ")
}

export async function updateBarber(
    id: string,
    patch: UpdateBarberInput,
    actor: string,
): Promise<{ barber: Barber; bookings: ReleasedBookings } | null> {
    const newName = patch.name?.trim()
    if (patch.name !== undefined && !newName) throw new ApiError(400, "name is required")

    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const current = await client.query<BarberRow>("SELECT * FROM barbers WHERE id = $1 FOR UPDATE", [id])
        const old = current.rows[0]
        if (!old) {
            await client.query("ROLLBACK")
            return null
        }

        const fields: string[] = []
        const params: string[] = []
        const renamed = newName !== undefined && newName !== old.name
        if (renamed) {
            params.push(newName)
            fields.push(`name = $${params.length}`)
        }
        const movedTo = patch.branchId !== undefined && patch.branchId !== old.branch_id ? patch.branchId : null
        let bookings: ReleasedBookings = { moved: 0, toCall: [] }
        if (movedTo) {
            params.push(movedTo)
            fields.push(`branch_id = $${params.length}`)
        }
        if (fields.length === 0) {
            await client.query("COMMIT")
            return { barber: toBarber(old), bookings }
        }

        fields.push("updated_at = now()")
        params.push(id)
        const result = await client.query<BarberRow>(
            `UPDATE barbers SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING *`,
            params,
        )
        // Bookings store the barber by name. A move frees the old branch's bookings; a rename alone carries
        // today's and future bookings over to the new name, otherwise their slots would look free again.
        if (movedTo) {
            bookings = await releaseUpcomingBookings(client, old.branch_id, old.name)
            await createAuditEntry(
                {
                    branchId: old.branch_id,
                    actor,
                    action: "barber_moved",
                    description: departureDescription(`${old.name} moved to ${branchName(movedTo)}.`, bookings),
                },
                client,
            )
        } else if (renamed) {
            await client.query(
                `UPDATE bookings SET barber = $1
                 WHERE barber = $2 AND branch_id = $3
                   AND booking_date >= (now() AT TIME ZONE 'Africa/Blantyre')::date`,
                [newName, old.name, old.branch_id],
            )
        }
        await client.query("COMMIT")
        return { barber: toBarber(result.rows[0]), bookings }
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}

export async function deactivateBarber(id: string, actor: string): Promise<ReleasedBookings | null> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const current = await client.query<BarberRow>("SELECT * FROM barbers WHERE id = $1 FOR UPDATE", [id])
        const barber = current.rows[0]
        if (!barber) {
            await client.query("ROLLBACK")
            return null
        }
        await client.query("UPDATE barbers SET active = false, updated_at = now() WHERE id = $1", [id])
        const bookings = await releaseUpcomingBookings(client, barber.branch_id, barber.name)
        if (barber.active || bookings.moved > 0) {
            await createAuditEntry(
                {
                    branchId: barber.branch_id,
                    actor,
                    action: "barber_removed",
                    description: departureDescription(`${barber.name} removed.`, bookings),
                },
                client,
            )
        }
        await client.query("COMMIT")
        return bookings
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}
