import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"
import { BARBER_NAMES } from "../../constants/directory"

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

/** Barber ids valid for clocking in/out — excludes the "Any Available" placeholder. */
export function isValidBarberId(barberId: string): boolean {
    return barberId !== "any" && barberId in BARBER_NAMES
}

/** One derived status per barber with clock events today at this branch. */
export async function clockStatuses(branchId: string): Promise<ClockStatus[]> {
    const latest = await pool.query<LatestEventRow>(
        `SELECT DISTINCT ON (barber_id) barber_id, action
         FROM staff_clock_events
         WHERE branch_id = $1 AND created_at >= CURRENT_DATE
         ORDER BY barber_id, created_at DESC`,
        [branchId],
    )
    const latestIn = await pool.query<LatestInRow>(
        `SELECT DISTINCT ON (barber_id) barber_id, created_at
         FROM staff_clock_events
         WHERE branch_id = $1 AND action = 'in' AND created_at >= CURRENT_DATE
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

async function statusFor(branchId: string, barberId: string): Promise<ClockStatus> {
    const statuses = await clockStatuses(branchId)
    return (
        statuses.find((status) => status.barberId === barberId) ?? {
            barberId,
            clockedIn: false,
            clockInTime: null,
        }
    )
}

/** Records a clock-in/out event; rejects a no-op transition (already in/out) as 409. */
export async function recordClock(branchId: string, barberId: string, action: ClockAction): Promise<ClockStatus> {
    if (!isValidBarberId(barberId)) throw new ApiError(400, "Unknown barber")

    const current = await statusFor(branchId, barberId)
    if (current.clockedIn === (action === "in")) {
        throw new ApiError(409, `Already clocked ${action}`)
    }

    await pool.query("INSERT INTO staff_clock_events (branch_id, barber_id, action) VALUES ($1, $2, $3)", [
        branchId,
        barberId,
        action,
    ])
    return statusFor(branchId, barberId)
}

export interface Barber {
    id: string
    branchId: string
    name: string
    commissionRate: number
}

interface BarberRow {
    id: string
    branch_id: string
    name: string
    commission_rate: number
}

function toBarber(row: BarberRow): Barber {
    return { id: row.id, branchId: row.branch_id, name: row.name, commissionRate: row.commission_rate }
}

export async function listBarbersByBranch(branchId: string): Promise<Barber[]> {
    const result = await pool.query<BarberRow>("SELECT * FROM barbers WHERE branch_id = $1 ORDER BY name", [branchId])
    return result.rows.map(toBarber)
}

export async function updateBarberCommission(id: string, commissionRate: number): Promise<Barber | null> {
    const result = await pool.query<BarberRow>(
        "UPDATE barbers SET commission_rate = $2, updated_at = now() WHERE id = $1 RETURNING *",
        [id, commissionRate],
    )
    return result.rows[0] ? toBarber(result.rows[0]) : null
}
