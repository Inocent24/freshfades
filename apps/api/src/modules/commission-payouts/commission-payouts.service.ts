import { pool } from "../../config/db"
import { env } from "../../config/env"
import { ApiError } from "../../middleware/errorHandler"
import { addDays, isRealDate } from "../../lib/booking-date"
import { blantyreDate } from "../../lib/commission-period"
import { branchName } from "../../constants/directory"
import { createAuditEntry } from "../audit/audit.service"
import { commissionReport, type CommissionReport, type CommissionReportRow } from "../payments/payments.service"

export interface CommissionPayout {
    id: number
    branchId: string
    barberId: string
    barberName: string
    weekStart: string
    services: number
    revenue: number
    rate: number
    amount: number
    paidBy: string
    paidAt: string
    voidedBy: string | null
    voidedAt: string | null
}

interface PayoutRow {
    id: number
    branch_id: string
    barber_id: string
    barber_name: string
    week_start: string
    services: number
    revenue: number
    rate: number
    amount: number
    paid_by: string
    paid_at: Date
    voided_by: string | null
    voided_at: Date | null
}

// week_start is selected as text so the DATE never shifts through a JS Date/time zone.
const COLUMNS = `id, branch_id, barber_id, barber_name, to_char(week_start, 'YYYY-MM-DD') AS week_start,
    services, revenue, rate, amount, paid_by, paid_at, voided_by, voided_at`

function toPayout(row: PayoutRow): CommissionPayout {
    return {
        id: row.id,
        branchId: row.branch_id,
        barberId: row.barber_id,
        barberName: row.barber_name,
        weekStart: row.week_start,
        services: row.services,
        revenue: row.revenue,
        rate: row.rate,
        amount: row.amount,
        paidBy: row.paid_by,
        paidAt: row.paid_at.toISOString(),
        voidedBy: row.voided_by,
        voidedAt: row.voided_at ? row.voided_at.toISOString() : null,
    }
}

function isMonday(date: string): boolean {
    return new Date(`${date}T00:00:00Z`).getUTCDay() === 1
}

/** Why a week cannot be paid yet (or at all), or null when it can. */
function weekBlock(weekStart: string, now: Date): "before_tracking" | "not_finished" | null {
    if (weekStart < env.PAYOUT_TRACKING_START) return "before_tracking"
    if (blantyreDate(now) <= addDays(weekStart, 6)) return "not_finished"
    return null
}

export async function findPayout(id: number): Promise<CommissionPayout | null> {
    const result = await pool.query<PayoutRow>(`SELECT ${COLUMNS} FROM commission_payouts WHERE id = $1`, [id])
    return result.rows[0] ? toPayout(result.rows[0]) : null
}

export async function markPaid(
    input: { barberId: string; branchId: string; weekStart: string; actor: string },
    now = new Date(),
): Promise<CommissionPayout> {
    const { barberId, branchId, weekStart, actor } = input
    if (!isRealDate(weekStart)) throw new ApiError(400, "weekStart must be a valid YYYY-MM-DD date")
    if (!isMonday(weekStart)) throw new ApiError(400, "weekStart must be a Monday")
    const block = weekBlock(weekStart, now)
    if (block === "before_tracking") throw new ApiError(400, "This week is before tracking started")
    if (block === "not_finished") throw new ApiError(400, "This pay week hasn't finished yet")

    const sunday = addDays(weekStart, 6)
    const report = await commissionReport({ branchId, from: weekStart, to: sunday })
    const row = report.rows.find((r) => r.barberId === barberId && r.branchId === branchId)
    if (!row || row.commission <= 0) throw new ApiError(400, "Nothing to pay for this week")

    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const inserted = await client.query<PayoutRow>(
            `INSERT INTO commission_payouts
                (branch_id, barber_id, barber_name, week_start, services, revenue, rate, amount, paid_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING ${COLUMNS}`,
            [branchId, barberId, row.barberName, weekStart, row.services, row.revenue, row.rate, row.commission, actor],
        )
        await createAuditEntry(
            {
                branchId,
                actor,
                action: "commission_paid",
                description: `Marked ${row.barberName} paid MK${row.commission.toLocaleString("en-US")} commission for ${weekStart} to ${sunday} (${branchName(branchId)})`,
            },
            client,
        )
        await client.query("COMMIT")
        return toPayout(inserted.rows[0])
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {})
        if ((error as { code?: string }).code === "23505") {
            throw new ApiError(409, "This barber is already marked paid for this week")
        }
        throw error
    } finally {
        client.release()
    }
}

export async function voidPayout(id: number, actor: string): Promise<CommissionPayout> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const updated = await client.query<PayoutRow>(
            `UPDATE commission_payouts SET voided_at = now(), voided_by = $2
             WHERE id = $1 AND voided_at IS NULL RETURNING ${COLUMNS}`,
            [id, actor],
        )
        if (updated.rows.length === 0) {
            const exists = await client.query("SELECT 1 FROM commission_payouts WHERE id = $1", [id])
            throw new ApiError(exists.rows.length === 0 ? 404 : 409, exists.rows.length === 0 ? "Payout not found" : "This payout was already undone")
        }
        const payout = toPayout(updated.rows[0])
        await createAuditEntry(
            {
                branchId: payout.branchId,
                actor,
                action: "commission_payout_voided",
                description: `Undid ${payout.barberName}'s MK${payout.amount.toLocaleString("en-US")} commission payout for week of ${payout.weekStart} (${branchName(payout.branchId)})`,
            },
            client,
        )
        await client.query("COMMIT")
        return payout
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {})
        throw error
    } finally {
        client.release()
    }
}

export type PayoutStatus =
    | { status: "paid"; id: number; amount: number; paidBy: string; paidAt: string; difference: number }
    | { status: "before_tracking" | "not_finished" | "nothing_to_pay" | "unpaid" }

export type CommissionReportWithPayouts = Omit<CommissionReport, "rows"> & {
    payoutWeek: { weekStart: string; weekEnd: string } | null
    rows: Array<CommissionReportRow & { payout?: PayoutStatus }>
}

/** Adds the payout state to each row when the range is exactly one Monday-Sunday week. */
export async function attachPayouts(
    report: CommissionReport,
    from: string,
    to: string,
    now = new Date(),
): Promise<CommissionReportWithPayouts> {
    if (!isRealDate(from) || !isMonday(from) || addDays(from, 6) !== to) return { ...report, payoutWeek: null }

    const active = await pool.query<PayoutRow>(
        `SELECT ${COLUMNS} FROM commission_payouts WHERE week_start = $1 AND voided_at IS NULL`,
        [from],
    )
    const byKey = new Map(active.rows.map((row) => [`${row.branch_id}|${row.barber_id}`, toPayout(row)]))
    const block = weekBlock(from, now)

    const rows = report.rows.map((row): CommissionReportRow & { payout: PayoutStatus } => {
        const paid = byKey.get(`${row.branchId}|${row.barberId}`)
        let payout: PayoutStatus
        if (paid) {
            payout = {
                status: "paid",
                id: paid.id,
                amount: paid.amount,
                paidBy: paid.paidBy,
                paidAt: paid.paidAt,
                difference: row.commission - paid.amount,
            }
        } else if (block) payout = { status: block }
        else if (row.commission <= 0) payout = { status: "nothing_to_pay" }
        else payout = { status: "unpaid" }
        return { ...row, payout }
    })
    return { ...report, payoutWeek: { weekStart: from, weekEnd: to }, rows }
}
