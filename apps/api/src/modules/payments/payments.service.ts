import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"

export type PaymentType = "service" | "product"
export type PaymentMethod = "mpamba" | "airtel" | "bank" | "cash"

export const PAYMENT_METHODS: PaymentMethod[] = ["mpamba", "airtel", "bank", "cash"]

export interface Payment {
    id: number
    branchId: string
    cashier: string
    customerName: string
    type: PaymentType
    serviceName: string | null
    productName: string | null
    barberId: string | null
    quantity: number | null
    unitPrice: number | null
    totalAmount: number
    method: PaymentMethod
    referenceNumber: string | null
    notes: string | null
    createdAt: string
}

interface PaymentRow {
    id: number
    branch_id: string
    cashier: string
    customer_name: string
    type: PaymentType
    service_name: string | null
    product_name: string | null
    barber_id: string | null
    quantity: number | null
    unit_price: number | null
    total_amount: number
    payment_method: PaymentMethod
    reference_number: string | null
    notes: string | null
    created_at: string
}

function toPayment(row: PaymentRow): Payment {
    return {
        id: row.id,
        branchId: row.branch_id,
        cashier: row.cashier,
        customerName: row.customer_name,
        type: row.type,
        serviceName: row.service_name,
        productName: row.product_name,
        barberId: row.barber_id,
        quantity: row.quantity,
        unitPrice: row.unit_price,
        totalAmount: row.total_amount,
        method: row.payment_method,
        referenceNumber: row.reference_number,
        notes: row.notes,
        createdAt: row.created_at,
    }
}

export interface CreatePaymentInput {
    branchId: string
    cashier: string
    customerName: string
    type: PaymentType
    serviceName?: string
    productName?: string
    barberId?: string
    quantity?: number
    unitPrice?: number
    totalAmount: number
    method: PaymentMethod
    referenceNumber?: string
    notes?: string
}

export async function createPayment(input: CreatePaymentInput): Promise<Payment> {
    if (input.type === "product") {
        const client = await pool.connect()
        try {
            await client.query("BEGIN")

            const stockResult = await client.query(
                `UPDATE inventory_items SET stock = stock - $3, updated_at = now()
                 WHERE branch_id = $1 AND name = $2 AND stock >= $3
                 RETURNING id`,
                [input.branchId, input.productName, input.quantity ?? 0],
            )
            if (stockResult.rowCount === 0) {
                await client.query("ROLLBACK")
                throw new ApiError(400, "Insufficient stock at this branch")
            }

            const result = await client.query<PaymentRow>(
                `INSERT INTO payments
                    (branch_id, cashier, customer_name, type, service_name, product_name, barber_id,
                     quantity, unit_price, total_amount, payment_method, reference_number, notes)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
                 RETURNING *`,
                [
                    input.branchId,
                    input.cashier,
                    input.customerName,
                    input.type,
                    input.serviceName ?? null,
                    input.productName ?? null,
                    input.barberId ?? null,
                    input.quantity ?? null,
                    input.unitPrice ?? null,
                    input.totalAmount,
                    input.method,
                    input.referenceNumber ?? null,
                    input.notes ?? null,
                ],
            )

            await client.query("COMMIT")
            return toPayment(result.rows[0])
        } catch (error) {
            await client.query("ROLLBACK").catch(() => undefined)
            throw error
        } finally {
            client.release()
        }
    }

    const result = await pool.query<PaymentRow>(
        `INSERT INTO payments
            (branch_id, cashier, customer_name, type, service_name, product_name, barber_id,
             quantity, unit_price, total_amount, payment_method, reference_number, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
            input.branchId,
            input.cashier,
            input.customerName,
            input.type,
            input.serviceName ?? null,
            input.productName ?? null,
            input.barberId ?? null,
            input.quantity ?? null,
            input.unitPrice ?? null,
            input.totalAmount,
            input.method,
            input.referenceNumber ?? null,
            input.notes ?? null,
        ],
    )
    return toPayment(result.rows[0])
}

export async function listPayments(filter: {
    branchId?: string
    from?: string
    to?: string
}): Promise<Payment[]> {
    const clauses: string[] = []
    const params: string[] = []
    if (filter.branchId) {
        params.push(filter.branchId)
        clauses.push(`branch_id = $${params.length}`)
    }
    if (filter.from) {
        params.push(filter.from)
        clauses.push(`created_at >= $${params.length}::date`)
    }
    if (filter.to) {
        params.push(filter.to)
        clauses.push(`created_at < $${params.length}::date + interval '1 day'`)
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : ""
    const result = await pool.query<PaymentRow>(
        `SELECT * FROM payments ${where} ORDER BY created_at DESC`,
        params,
    )
    return result.rows.map(toPayment)
}

export async function findPaymentById(id: number): Promise<Payment | null> {
    const result = await pool.query<PaymentRow>("SELECT * FROM payments WHERE id = $1", [id])
    return result.rows[0] ? toPayment(result.rows[0]) : null
}

/** Deletes the payment; a deleted product sale restores the sold quantity to branch stock. */
export async function deletePayment(id: number): Promise<void> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const result = await client.query<PaymentRow>("DELETE FROM payments WHERE id = $1 RETURNING *", [id])
        const deleted = result.rows[0]
        if (deleted && deleted.type === "product" && deleted.product_name && deleted.quantity) {
            await client.query(
                `UPDATE inventory_items SET stock = stock + $3, updated_at = now()
                 WHERE branch_id = $1 AND name = $2`,
                [deleted.branch_id, deleted.product_name, deleted.quantity],
            )
        }

        await client.query("COMMIT")
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}

// Barber wages: 30% commission on every recorded service payment.
export const COMMISSION_RATE = 0.3

export interface BarberCommission {
    barberId: string
    services: number
    revenue: number
    commission: number
}

export interface WeeklyCommissions {
    weekStart: string
    rate: number
    commissions: BarberCommission[]
}

interface CommissionRow {
    barber_id: string
    services: number
    revenue: number
    commission: number
}

/** Per-barber commission on this week's service payments (product sales carry no commission). */
export async function weeklyCommissions(branchId?: string): Promise<WeeklyCommissions> {
    const branchClause = branchId ? "AND branch_id = $1" : ""
    const result = await pool.query<CommissionRow>(
        `SELECT barber_id,
            COUNT(*)::int AS services,
            SUM(total_amount)::int AS revenue,
            ROUND(SUM(total_amount) * ${COMMISSION_RATE})::int AS commission
         FROM payments
         WHERE type = 'service' AND barber_id IS NOT NULL
            AND created_at >= date_trunc('week', now())
            ${branchClause}
         GROUP BY barber_id
         ORDER BY commission DESC`,
        branchId ? [branchId] : [],
    )
    const weekStart = await pool.query<{ week_start: string }>(
        "SELECT to_char(date_trunc('week', now()), 'YYYY-MM-DD') AS week_start",
    )
    return {
        weekStart: weekStart.rows[0].week_start,
        rate: COMMISSION_RATE,
        commissions: result.rows.map((row) => ({
            barberId: row.barber_id,
            services: row.services,
            revenue: row.revenue,
            commission: row.commission,
        })),
    }
}

export interface MethodSummary {
    amount: number
    count: number
}

export interface BranchSummary {
    branchId: string
    today: number
    week: number
    month: number
    countMonth: number
    product: { today: number; week: number; month: number }
    methods: Record<PaymentMethod, MethodSummary>
}

interface SummaryRow {
    branch_id: string
    today: number
    week: number
    month: number
    count_month: number
    product_today: number
    product_week: number
    product_month: number
    mpamba_amount: number
    mpamba_count: number
    airtel_amount: number
    airtel_count: number
    bank_amount: number
    bank_count: number
    cash_amount: number
    cash_count: number
}

/** Daily/weekly/monthly totals and this month's payment-method breakdown, grouped by branch. */
export async function summarizePayments(branchId?: string): Promise<BranchSummary[]> {
    const methodColumns = PAYMENT_METHODS.map(
        (method) => `
            COALESCE(SUM(total_amount) FILTER (WHERE payment_method = '${method}' AND created_at >= date_trunc('month', now())), 0)::int AS ${method}_amount,
            COUNT(*) FILTER (WHERE payment_method = '${method}' AND created_at >= date_trunc('month', now()))::int AS ${method}_count`,
    ).join(",")

    const where = branchId ? "WHERE branch_id = $1" : ""
    const result = await pool.query<SummaryRow>(
        `SELECT branch_id,
            COALESCE(SUM(total_amount) FILTER (WHERE created_at >= CURRENT_DATE), 0)::int AS today,
            COALESCE(SUM(total_amount) FILTER (WHERE created_at >= date_trunc('week', now())), 0)::int AS week,
            COALESCE(SUM(total_amount) FILTER (WHERE created_at >= date_trunc('month', now())), 0)::int AS month,
            COUNT(*) FILTER (WHERE created_at >= date_trunc('month', now()))::int AS count_month,
            COALESCE(SUM(total_amount) FILTER (WHERE type = 'product' AND created_at >= CURRENT_DATE), 0)::int AS product_today,
            COALESCE(SUM(total_amount) FILTER (WHERE type = 'product' AND created_at >= date_trunc('week', now())), 0)::int AS product_week,
            COALESCE(SUM(total_amount) FILTER (WHERE type = 'product' AND created_at >= date_trunc('month', now())), 0)::int AS product_month,
            ${methodColumns}
         FROM payments
         ${where}
         GROUP BY branch_id
         ORDER BY month DESC`,
        branchId ? [branchId] : [],
    )

    return result.rows.map((row) => ({
        branchId: row.branch_id,
        today: row.today,
        week: row.week,
        month: row.month,
        countMonth: row.count_month,
        product: { today: row.product_today, week: row.product_week, month: row.product_month },
        methods: {
            mpamba: { amount: row.mpamba_amount, count: row.mpamba_count },
            airtel: { amount: row.airtel_amount, count: row.airtel_count },
            bank: { amount: row.bank_amount, count: row.bank_count },
            cash: { amount: row.cash_amount, count: row.cash_count },
        },
    }))
}
