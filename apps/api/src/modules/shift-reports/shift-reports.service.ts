import { pool } from "../../config/db"
import { createAuditEntry } from "../audit/audit.service"
import { formatMK } from "../../lib/money"

export interface ShiftReport {
    id: number
    branchId: string
    submittedBy: string
    /** YYYY-MM-DD (Blantyre) */
    day: string
    revenue: number
    paymentsCount: number
    noShows: number
    issues: string | null
    inventoryRequests: string | null
    notes: string | null
    createdAt: string
}

interface ShiftReportRow {
    id: number
    branch_id: string
    submitted_by: string
    day: string
    revenue: number
    payments_count: number
    no_shows: number
    issues: string | null
    inventory_requests: string | null
    notes: string | null
    created_at: Date
}

// The day is a to_char'd string so node-postgres doesn't turn the DATE into a JS Date.
const COLUMNS = `id, branch_id, submitted_by, to_char(day, 'YYYY-MM-DD') AS day, revenue, payments_count,
    no_shows, issues, inventory_requests, notes, created_at`

function toReport(row: ShiftReportRow): ShiftReport {
    return {
        id: row.id,
        branchId: row.branch_id,
        submittedBy: row.submitted_by,
        day: row.day,
        revenue: row.revenue,
        paymentsCount: row.payments_count,
        noShows: row.no_shows,
        issues: row.issues,
        inventoryRequests: row.inventory_requests,
        notes: row.notes,
        createdAt: row.created_at.toISOString(),
    }
}

export interface CreateShiftReportInput {
    branchId: string
    submittedBy: string
    issues: string | null
    inventoryRequests: string | null
    notes: string | null
}

/**
 * Stores the manager's report. Today's (Blantyre) revenue, payment count and no-shows are worked out
 * here from the branch's own records; totals sent by the client are never used.
 */
export async function createShiftReport(input: CreateShiftReportInput): Promise<ShiftReport> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const totals = await client.query<{ day: string; revenue: number; payments_count: number; no_shows: number }>(
            `WITH today AS (SELECT (now() AT TIME ZONE 'Africa/Blantyre')::date AS day)
             SELECT to_char(today.day, 'YYYY-MM-DD') AS day,
                (SELECT COALESCE(SUM(total_amount), 0)::int FROM payments
                  WHERE branch_id = $1 AND created_at >= today.day::timestamp AT TIME ZONE 'Africa/Blantyre'
                    AND created_at < (today.day + 1)::timestamp AT TIME ZONE 'Africa/Blantyre') AS revenue,
                (SELECT COUNT(*)::int FROM payments
                  WHERE branch_id = $1 AND created_at >= today.day::timestamp AT TIME ZONE 'Africa/Blantyre'
                    AND created_at < (today.day + 1)::timestamp AT TIME ZONE 'Africa/Blantyre') AS payments_count,
                (SELECT COUNT(*)::int FROM bookings
                  WHERE branch_id = $1 AND booking_date = today.day AND status = 'no_show') AS no_shows
             FROM today`,
            [input.branchId],
        )
        const t = totals.rows[0]
        const inserted = await client.query<ShiftReportRow>(
            `INSERT INTO shift_reports
                (branch_id, submitted_by, day, revenue, payments_count, no_shows, issues, inventory_requests, notes)
             VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9)
             RETURNING ${COLUMNS}`,
            [
                input.branchId,
                input.submittedBy,
                t.day,
                t.revenue,
                t.payments_count,
                t.no_shows,
                input.issues,
                input.inventoryRequests,
                input.notes,
            ],
        )
        await createAuditEntry(
            {
                branchId: input.branchId,
                actor: input.submittedBy,
                action: "shift_report_sent",
                description: `Shift report sent: ${formatMK(t.revenue)} from ${t.payments_count} payments`,
            },
            client,
        )
        await client.query("COMMIT")
        return toReport(inserted.rows[0])
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}

/** Newest first, capped at 100. */
export async function listShiftReports(branchId?: string, limit = 100): Promise<ShiftReport[]> {
    const result = await pool.query<ShiftReportRow>(
        `SELECT ${COLUMNS} FROM shift_reports
         WHERE ($1::text IS NULL OR branch_id = $1)
         ORDER BY created_at DESC, id DESC LIMIT $2`,
        [branchId ?? null, limit],
    )
    return result.rows.map(toReport)
}
