import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"

export type QueueStatus = "waiting" | "seated" | "removed"

export interface QueueEntry {
    id: number
    branchId: string
    customer: string
    service: string
    barber: string
    /** Null for older entries that only recorded the barber's name. */
    barberId: string | null
    status: QueueStatus
    addedAt: string
}

interface QueueEntryRow {
    id: number
    branch_id: string
    customer_name: string
    service: string
    barber: string
    barber_id: string | null
    status: QueueStatus
    added_at: string
}

function toQueueEntry(row: QueueEntryRow): QueueEntry {
    return {
        id: row.id,
        branchId: row.branch_id,
        customer: row.customer_name,
        service: row.service,
        barber: row.barber,
        barberId: row.barber_id,
        status: row.status,
        addedAt: row.added_at,
    }
}

/** Waiting entries only, FIFO order; branchId filter is optional (owners may omit it). */
export async function listQueue(branchId?: string): Promise<QueueEntry[]> {
    const where = branchId ? "WHERE branch_id = $1 AND status = 'waiting'" : "WHERE status = 'waiting'"
    const result = await pool.query<QueueEntryRow>(
        `SELECT * FROM walkin_queue ${where} ORDER BY added_at ASC`,
        branchId ? [branchId] : [],
    )
    return result.rows.map(toQueueEntry)
}

/** Public: waiting-count per branch for the landing page's live queue card. */
export async function summarizeQueue(): Promise<Record<string, number>> {
    const result = await pool.query<{ branch_id: string; waiting: string }>(
        "SELECT branch_id, COUNT(*) AS waiting FROM walkin_queue WHERE status = 'waiting' GROUP BY branch_id",
    )
    return Object.fromEntries(result.rows.map((row) => [row.branch_id, Number(row.waiting)]))
}

export interface AddToQueueInput {
    branchId: string
    customer?: string
    service: string
    barberId: string
}

/** Adds a walk-in for one of the branch's active barbers; their current name is stored alongside the id. */
export async function addToQueue(input: AddToQueueInput): Promise<QueueEntry> {
    const barber = await pool.query<{ name: string; branch_id: string; active: boolean }>(
        "SELECT name, branch_id, active FROM barbers WHERE id = $1",
        [input.barberId],
    )
    if (!barber.rows[0]) throw new ApiError(400, "Unknown barber")
    if (barber.rows[0].branch_id !== input.branchId) throw new ApiError(403, "This barber belongs to another branch")
    if (!barber.rows[0].active) throw new ApiError(400, "This barber is no longer active")

    const result = await pool.query<QueueEntryRow>(
        `INSERT INTO walkin_queue (branch_id, customer_name, service, barber, barber_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [input.branchId, input.customer?.trim() || "Walk-in", input.service, barber.rows[0].name, input.barberId],
    )
    return toQueueEntry(result.rows[0])
}

export async function findEntryById(id: number): Promise<QueueEntry | null> {
    const result = await pool.query<QueueEntryRow>("SELECT * FROM walkin_queue WHERE id = $1", [id])
    return result.rows[0] ? toQueueEntry(result.rows[0]) : null
}

/** Resolves a waiting entry to 'seated' or 'removed'; null when not found or already resolved. */
export async function resolveEntry(id: number, status: "seated" | "removed"): Promise<QueueEntry | null> {
    const result = await pool.query<QueueEntryRow>(
        `UPDATE walkin_queue SET status = $2, resolved_at = now() WHERE id = $1 AND status = 'waiting' RETURNING *`,
        [id, status],
    )
    return result.rows[0] ? toQueueEntry(result.rows[0]) : null
}
