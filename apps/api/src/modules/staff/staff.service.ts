import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"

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

/** Records a clock-in/out event for an active barber of this branch; rejects a no-op transition (already in/out) as 409. */
export async function recordClock(branchId: string, barberId: string, action: ClockAction): Promise<ClockStatus> {
    const barber = await pool.query<{ branch_id: string; active: boolean }>(
        "SELECT branch_id, active FROM barbers WHERE id = $1",
        [barberId],
    )
    if (!barber.rows[0]) throw new ApiError(400, "Unknown barber")
    if (barber.rows[0].branch_id !== branchId) throw new ApiError(403, "This barber belongs to another branch")
    if (!barber.rows[0].active) throw new ApiError(400, "This barber is no longer active")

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

export async function updateBarber(id: string, patch: UpdateBarberInput): Promise<Barber | null> {
    const fields: string[] = []
    const params: string[] = []

    if (patch.name !== undefined) {
        params.push(patch.name)
        fields.push(`name = $${params.length}`)
    }
    if (patch.branchId !== undefined) {
        params.push(patch.branchId)
        fields.push(`branch_id = $${params.length}`)
    }
    if (fields.length === 0) return findBarberById(id)

    fields.push("updated_at = now()")
    params.push(id)
    const result = await pool.query<BarberRow>(
        `UPDATE barbers SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING *`,
        params,
    )
    return result.rows[0] ? toBarber(result.rows[0]) : null
}

export async function deactivateBarber(id: string): Promise<string | null> {
    const result = await pool.query<{ id: string }>(
        "UPDATE barbers SET active = false, updated_at = now() WHERE id = $1 RETURNING id",
        [id],
    )
    return result.rows[0]?.id ?? null
}
