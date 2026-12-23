import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"
import { BRANCH_COMMISSION_RATES, barberName, branchName } from "../../constants/directory"
import { resolveCommissionPeriod } from "../../lib/commission-period"
import { createAuditEntry } from "../audit/audit.service"
import { auditLowStock } from "../inventory/inventory.service"
import { formatMK } from "../../lib/money"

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
    /** The barber's display name from the barbers table (falls back to the directory). */
    barberName: string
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
    barber_name?: string | null
    quantity: number | null
    unit_price: number | null
    total_amount: number
    payment_method: PaymentMethod
    reference_number: string | null
    notes: string | null
    created_at: string
    order_id: number | null
    inventory_item_id: number | null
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
        barberName: row.barber_name ?? barberName(row.barber_id),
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
    /** Ignored for product sales: the amounts come from the inventory item's price. */
    unitPrice?: number
    /** Service payments: names from the services table. Falls back to splitting serviceName on " + ". */
    services?: string[]
    /** Service payments: only used for ranged or quoted services. */
    servicePrice?: number
    /** Ignored: service payments are priced from the services table and product sales from inventory. */
    totalAmount?: number
    method: PaymentMethod
    referenceNumber?: string
    notes?: string
}

/**
 * Prices a service payment from the services table — the client never sets the amount.
 * Fixed services cost their list price; ranged (price_max) or quoted (price 0, no max) services
 * accept a client servicePrice within [min, max] (unbounded above for quoted ones).
 */
async function priceServicePayment(input: CreatePaymentInput): Promise<{ serviceName: string; total: number }> {
    const names = input.services ?? (input.serviceName ?? "").split(" + ").map((name) => name.trim()).filter(Boolean)
    if (names.length === 0) throw new ApiError(400, "At least one service is required")

    const result = await pool.query<{ name: string; price: number; price_max: number | null }>(
        "SELECT name, price, price_max FROM services WHERE active = true AND name = ANY($1::text[])",
        [names],
    )
    const byName = new Map(result.rows.map((row) => [row.name, row]))
    let min = 0
    let max = 0
    let unbounded = false
    for (const name of names) {
        const row = byName.get(name)
        if (!row) throw new ApiError(400, `Unknown service: ${name}`)
        min += row.price
        max += row.price_max ?? row.price
        if (row.price === 0 && row.price_max === null) unbounded = true
    }

    let servicePrice = min
    if (unbounded || min !== max) {
        const given = input.servicePrice
        const tooHigh = !unbounded && given !== undefined && given > max
        if (given === undefined || !Number.isInteger(given) || given < min || tooHigh) {
            throw new ApiError(
                400,
                unbounded ? `Service price must be at least ${formatMK(min)}` : `Service price must be between ${formatMK(min)} and ${formatMK(max)}`,
            )
        }
        servicePrice = given
    }
    return { serviceName: names.join(" + "), total: servicePrice }
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
    mpamba: "Mpamba",
    airtel: "Airtel Money",
    bank: "Bank Transfer",
    cash: "Cash",
}

/** Same wording the web app used to post itself: "MK10,000 · 2× Item · Barber · Mpamba — Customer". */
function describePayment(payment: Payment): string {
    const item = (payment.type === "service" ? payment.serviceName : payment.productName) ?? ""
    const barber = payment.type === "service" ? payment.barberName : ""
    return `${formatMK(payment.totalAmount)} · ${payment.quantity ? `${payment.quantity}× ` : ""}${item}${barber ? ` · ${barber}` : ""} · ${METHOD_LABELS[payment.method]}${payment.customerName ? ` — ${payment.customerName}` : ""}`
}

async function auditPayment(client: Pick<typeof pool, "query">, payment: Payment): Promise<void> {
    await createAuditEntry(
        {
            branchId: payment.branchId,
            actor: payment.cashier,
            action: payment.type === "product" ? "product_sale_recorded" : "payment_recorded",
            description: describePayment(payment),
        },
        client,
    )
}

export async function createPayment(input: CreatePaymentInput): Promise<Payment> {
    if (input.type === "service") {
        // Deactivated barbers keep valid history, so only existence and branch are checked.
        // The web app sends a barber's name for barbers added after launch; store their real id instead.
        const barber = await pool.query<{ id: string; branch_id: string }>(
            `SELECT id, branch_id FROM barbers WHERE id = $1 OR lower(name) = lower($1)
             ORDER BY (id = $1) DESC, (branch_id = $2) DESC, active DESC LIMIT 1`,
            [input.barberId ?? null, input.branchId],
        )
        if (!barber.rows[0]) throw new ApiError(400, "Unknown barber")
        if (barber.rows[0].branch_id !== input.branchId) throw new ApiError(403, "This barber belongs to another branch")
        input = { ...input, barberId: barber.rows[0].id }
        const priced = await priceServicePayment(input)
        input = { ...input, serviceName: priced.serviceName, totalAmount: priced.total }
    }
    if (input.type === "product") {
        const client = await pool.connect()
        try {
            await client.query("BEGIN")

            // Look the item up once by name, then work by id from here on.
            const item = await client.query<{ id: number; price: number }>(
                "SELECT id, price FROM inventory_items WHERE branch_id = $1 AND name = $2",
                [input.branchId, input.productName],
            )
            if (!item.rows[0]) {
                await client.query("ROLLBACK")
                throw new ApiError(400, "Unknown product at this branch")
            }
            const inventoryItemId = item.rows[0].id
            // The client never sets the amount: it is quantity × the branch's inventory price.
            const unitPrice = item.rows[0].price
            const totalAmount = (input.quantity ?? 0) * unitPrice
            const stockResult =
                inventoryItemId === null
                    ? null
                    : await client.query<{ id: number; stock: number }>(
                          `UPDATE inventory_items SET stock = stock - $2, updated_at = now()
                           WHERE id = $1 AND stock >= $2
                           RETURNING id, stock`,
                          [inventoryItemId, input.quantity ?? 0],
                      )
            if (!stockResult || stockResult.rowCount === 0) {
                await client.query("ROLLBACK")
                throw new ApiError(400, "Insufficient stock at this branch")
            }

            const result = await client.query<PaymentRow>(
                `INSERT INTO payments
                    (branch_id, cashier, customer_name, type, service_name, product_name, barber_id,
                     quantity, unit_price, total_amount, payment_method, reference_number, notes, inventory_item_id)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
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
                    unitPrice,
                    totalAmount,
                    input.method,
                    input.referenceNumber ?? null,
                    input.notes ?? null,
                    inventoryItemId,
                ],
            )

            const payment = toPayment(result.rows[0])
            await auditPayment(client, payment)
            const after = stockResult.rows[0].stock
            await auditLowStock(client, {
                branchId: input.branchId,
                actor: input.cashier,
                name: input.productName ?? "",
                before: after + (input.quantity ?? 0),
                after,
            })

            await client.query("COMMIT")
            return payment
        } catch (error) {
            await client.query("ROLLBACK").catch(() => undefined)
            throw error
        } finally {
            client.release()
        }
    }

    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const result = await client.query<PaymentRow>(
            `INSERT INTO payments
                (branch_id, cashier, customer_name, type, service_name, product_name, barber_id,
                 quantity, unit_price, total_amount, payment_method, reference_number, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
             RETURNING *, (SELECT name FROM barbers WHERE barbers.id = payments.barber_id) AS barber_name`,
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
                input.totalAmount!,
                input.method,
                input.referenceNumber ?? null,
                input.notes ?? null,
            ],
        )
        const payment = toPayment(result.rows[0])
        await auditPayment(client, payment)
        await client.query("COMMIT")
        return payment
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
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
        clauses.push(`p.branch_id = $${params.length}`)
    }
    if (filter.from) {
        params.push(filter.from)
        clauses.push(`p.created_at >= ($${params.length}::date)::timestamp AT TIME ZONE 'Africa/Blantyre'`)
    }
    if (filter.to) {
        params.push(filter.to)
        clauses.push(`p.created_at < ($${params.length}::date + 1)::timestamp AT TIME ZONE 'Africa/Blantyre'`)
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : ""
    const result = await pool.query<PaymentRow>(
        `SELECT p.*, b.name AS barber_name FROM payments p LEFT JOIN barbers b ON b.id = p.barber_id ${where} ORDER BY p.created_at DESC`,
        params,
    )
    return result.rows.map(toPayment)
}

export async function findPaymentById(id: number): Promise<Payment | null> {
    const result = await pool.query<PaymentRow>("SELECT * FROM payments WHERE id = $1", [id])
    return result.rows[0] ? toPayment(result.rows[0]) : null
}

export interface DeletePreview {
    payment: Payment
    /** Set when the payment belongs to a collected order: deleting it reverses the whole order. */
    orderId: number | null
    /** Every payment the delete will remove (the payment itself, plus its order's other payments). */
    payments: { id: number; productName: string | null; serviceName: string | null; quantity: number | null; totalAmount: number }[]
    stock: { inventoryItemId: number | null; name: string; quantity: number; restored: boolean }[]
}

type Db = Pick<typeof pool, "query">

/**
 * Builds what deleting `id` would do. Pass a transaction client to lock the order row first
 * or, for a plain sale with no order, the payment row itself.
 */
async function planPaymentDeletion(db: Db, id: number, lock: boolean): Promise<{ plan: DeletePreview; rows: PaymentRow[] }> {
    const found = await db.query<PaymentRow>("SELECT * FROM payments WHERE id = $1", [id])
    const first = found.rows[0]
    if (!first) throw new ApiError(404, "Payment not found")

    let rows: PaymentRow[] = [first]
    const orderId = first.order_id
    if (orderId === null && lock) {
        // Serialises concurrent deletes of one sale: the loser finds the row gone and restores nothing.
        const locked = await db.query("SELECT 1 FROM payments WHERE id = $1 FOR UPDATE", [id])
        if (locked.rowCount === 0) throw new ApiError(404, "Payment not found")
    }
    if (orderId !== null) {
        // Locking the order serialises concurrent deletes of sibling payments.
        if (lock) await db.query("SELECT 1 FROM product_orders WHERE id = $1 FOR UPDATE", [orderId])
        const siblings = await db.query<PaymentRow>("SELECT * FROM payments WHERE order_id = $1 ORDER BY id", [orderId])
        rows = siblings.rows
        if (!rows.some((row) => row.id === id)) throw new ApiError(404, "Payment not found")
    }

    // Aggregate the stock each product line puts back, one entry per inventory item. Only the stored
    // inventory_item_id counts: a sale without one (legacy, or its item was deleted) restores nothing.
    const stock = new Map<string, DeletePreview["stock"][number]>()
    for (const row of rows) {
        if (row.type !== "product" || !row.product_name || !row.quantity) continue
        const inventoryItemId = row.inventory_item_id
        const key = inventoryItemId === null ? `name:${row.branch_id}:${row.product_name}` : `id:${inventoryItemId}`
        const entry = stock.get(key)
        if (entry) entry.quantity += row.quantity
        else stock.set(key, { inventoryItemId, name: row.product_name, quantity: row.quantity, restored: inventoryItemId !== null })
    }

    return {
        rows,
        plan: {
            payment: toPayment(first),
            orderId,
            payments: rows.map((row) => ({
                id: row.id,
                productName: row.product_name,
                serviceName: row.service_name,
                quantity: row.quantity,
                totalAmount: row.total_amount,
            })),
            stock: [...stock.values()],
        },
    }
}

/** Read-only description of exactly what deletePayment(id) will do. */
export async function previewPaymentDeletion(id: number): Promise<DeletePreview> {
    return (await planPaymentDeletion(pool, id, false)).plan
}

function describeDeletion(plan: DeletePreview): string {
    const parts = [`Payment #${plan.payment.id} deleted`]
    if (plan.orderId !== null) {
        parts.push(`order #${plan.orderId} set back to pending`)
        parts.push(`reversed payments ${plan.payments.map((p) => `#${p.id}`).join(", ")}`)
    } else if (plan.payment.type === "service") {
        parts.push(`${plan.payment.serviceName ?? "service"}, ${formatMK(plan.payment.totalAmount)}`)
    }
    const restored = plan.stock.filter((line) => line.restored)
    if (restored.length > 0) parts.push(`stock restored: ${restored.map((l) => `${l.quantity}× ${l.name}`).join(", ")}`)
    const unrestored = plan.stock.filter((line) => !line.restored)
    if (unrestored.length > 0) {
        parts.push(
            `stock NOT restored (no linked inventory item): ${unrestored.map((l) => `${l.quantity}× ${l.name}`).join(", ")} — adjust manually`,
        )
    }
    return parts.join("; ")
}

/**
 * Deletes the payment and everything that depends on it, in one transaction.
 * A payment that belongs to a collected order reverses the WHOLE order: every payment
 * of that order is deleted, all their stock is restored and the order goes back to
 * 'pending' (leaving siblings behind would double-charge on the next collection).
 * Exactly one audit entry describes what was reversed.
 */
export async function deletePayment(id: number, actor: string): Promise<DeletePreview> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const { plan, rows } = await planPaymentDeletion(client, id, true)
        await client.query("DELETE FROM payments WHERE id = ANY($1::int[])", [rows.map((row) => row.id)])
        for (const line of plan.stock) {
            if (line.inventoryItemId === null) continue
            await client.query("UPDATE inventory_items SET stock = stock + $2, updated_at = now() WHERE id = $1", [
                line.inventoryItemId,
                line.quantity,
            ])
        }
        if (plan.orderId !== null) {
            await client.query("UPDATE product_orders SET status = 'pending' WHERE id = $1", [plan.orderId])
        }
        await createAuditEntry(
            {
                branchId: plan.payment.branchId,
                actor,
                action: plan.orderId !== null ? "order_reverted" : "payment_deleted",
                description: describeDeletion(plan),
            },
            client,
        )

        await client.query("COMMIT")
        return plan
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}

export interface BarberCommission {
    barberId: string
    barberName: string
    branchId: string
    services: number
    revenue: number
    /** The commission rate (0-100) of the branch this row's payments were recorded against. */
    rate: number
    commission: number
}

export interface WeeklyCommissions {
    weekStart: string
    commissions: BarberCommission[]
}

interface CommissionRow {
    barber_id: string
    branch_id: string
    services: number
    revenue: number
    rate: number
    commission: number
}

/** Per-barber, per-branch commission on service payments. Commission rate is a branch policy
 *  (BRANCH_COMMISSION_RATES) applied to wherever the payment was recorded — a barber working
 *  shifts at more than one branch earns each branch's own rate, not a personal rate that follows
 *  them. `from`/`to` are inclusive Blantyre calendar dates; the bounds are explicit so the result
 *  never depends on the database session time zone. */
async function aggregateCommissions(filter: { branchId?: string; from?: string; to?: string }): Promise<CommissionRow[]> {
    const params: (string | number)[] = []
    const clauses: string[] = []
    if (filter.branchId) {
        params.push(filter.branchId)
        clauses.push(`AND p.branch_id = $${params.length}`)
    }
    if (filter.from) {
        params.push(filter.from)
        clauses.push(`AND p.created_at >= ($${params.length}::date)::timestamp AT TIME ZONE 'Africa/Blantyre'`)
    }
    if (filter.to) {
        params.push(filter.to)
        clauses.push(`AND p.created_at < ($${params.length}::date + 1)::timestamp AT TIME ZONE 'Africa/Blantyre'`)
    }
    const rateValuesSql = Object.entries(BRANCH_COMMISSION_RATES)
        .map(([id, rate]) => {
            params.push(id, rate)
            return `($${params.length - 1}::text, $${params.length}::int)`
        })
        .join(", ")

    const result = await pool.query<CommissionRow>(
        `SELECT p.barber_id, p.branch_id,
            COUNT(*)::int AS services,
            SUM(p.total_amount)::int AS revenue,
            rates.rate AS rate,
            ROUND(SUM(p.total_amount) * rates.rate / 100.0)::int AS commission
         FROM payments p
         JOIN (VALUES ${rateValuesSql}) AS rates(branch_id, rate) ON rates.branch_id = p.branch_id
         WHERE p.type = 'service' AND p.barber_id IS NOT NULL
            ${clauses.join(" ")}
         GROUP BY p.barber_id, p.branch_id, rates.rate
         ORDER BY commission DESC`,
        params,
    )
    return result.rows
}

/** This pay week's (Monday, Blantyre) per-barber commissions. */
export async function weeklyCommissions(branchId?: string): Promise<WeeklyCommissions> {
    const weekStart = resolveCommissionPeriod({ period: "this_week" }).from
    const [rows, barbers] = await Promise.all([
        aggregateCommissions({ branchId, from: weekStart }),
        pool.query<{ id: string; name: string }>("SELECT id, name FROM barbers"),
    ])
    const names = new Map(barbers.rows.map((row) => [row.id, row.name]))
    return {
        weekStart,
        commissions: rows.map((row) => ({
            barberId: row.barber_id,
            barberName: names.get(row.barber_id) ?? barberName(row.barber_id),
            branchId: row.branch_id,
            services: row.services,
            revenue: row.revenue,
            rate: row.rate,
            commission: row.commission,
        })),
    }
}

export interface CommissionReportRow {
    barberId: string
    barberName: string
    branchId: string
    branchName: string
    services: number
    revenue: number
    rate: number
    commission: number
}

export interface CommissionTotals {
    services: number
    revenue: number
    commission: number
}

export interface CommissionBranchSubtotal extends CommissionTotals {
    branchId: string
    branchName: string
}

export interface CommissionReport {
    rows: CommissionReportRow[]
    branches: CommissionBranchSubtotal[]
    totals: CommissionTotals
}

/** Commission for an inclusive Blantyre date range. Active barbers with no payments still get a
 *  zero row at their home branch; barbers with payments always appear, active or not. Subtotals
 *  and totals are summed from the rows so they always match what is shown. */
export async function commissionReport(filter: { branchId?: string; from: string; to: string }): Promise<CommissionReport> {
    const aggregated = await aggregateCommissions(filter)

    const barberParams: string[] = filter.branchId ? [filter.branchId] : []
    const barberScope = filter.branchId ? "AND branch_id = $1" : ""
    const [active, all] = await Promise.all([
        pool.query<{ id: string; branch_id: string; name: string }>(
            `SELECT id, branch_id, name FROM barbers WHERE active = true ${barberScope}`,
            barberParams,
        ),
        pool.query<{ id: string; name: string }>("SELECT id, name FROM barbers"),
    ])
    const names = new Map(all.rows.map((row) => [row.id, row.name]))
    const displayName = (id: string) => names.get(id) ?? barberName(id)

    const rows: CommissionReportRow[] = aggregated.map((row) => ({
        barberId: row.barber_id,
        barberName: displayName(row.barber_id),
        branchId: row.branch_id,
        branchName: branchName(row.branch_id),
        services: row.services,
        revenue: row.revenue,
        rate: row.rate,
        commission: row.commission,
    }))

    const seen = new Set(rows.map((row) => `${row.barberId}|${row.branchId}`))
    for (const barber of active.rows) {
        const rate = BRANCH_COMMISSION_RATES[barber.branch_id]
        if (rate === undefined || seen.has(`${barber.id}|${barber.branch_id}`)) continue
        rows.push({
            barberId: barber.id,
            barberName: displayName(barber.id),
            branchId: barber.branch_id,
            branchName: branchName(barber.branch_id),
            services: 0,
            revenue: 0,
            rate,
            commission: 0,
        })
    }

    rows.sort(
        (a, b) =>
            a.branchName.localeCompare(b.branchName) ||
            b.commission - a.commission ||
            a.barberName.localeCompare(b.barberName),
    )

    const totals: CommissionTotals = { services: 0, revenue: 0, commission: 0 }
    const subtotals = new Map<string, CommissionBranchSubtotal>()
    for (const row of rows) {
        let subtotal = subtotals.get(row.branchId)
        if (!subtotal) {
            subtotal = { branchId: row.branchId, branchName: row.branchName, services: 0, revenue: 0, commission: 0 }
            subtotals.set(row.branchId, subtotal)
        }
        for (const target of [subtotal, totals]) {
            target.services += row.services
            target.revenue += row.revenue
            target.commission += row.commission
        }
    }
    return { rows, branches: [...subtotals.values()], totals }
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

/** Start of the current day/week/month on Blantyre's calendar, so totals never depend on the database session time zone. */
const blantyreStartOf = (unit: "day" | "week" | "month") =>
    `(date_trunc('${unit}', now() AT TIME ZONE 'Africa/Blantyre') AT TIME ZONE 'Africa/Blantyre')`
const TODAY_START = blantyreStartOf("day")
const WEEK_START = blantyreStartOf("week")
const MONTH_START = blantyreStartOf("month")

/** Daily/weekly/monthly totals and this month's payment-method breakdown, grouped by branch. */
export async function summarizePayments(branchId?: string): Promise<BranchSummary[]> {
    // $1 is reserved for branchId — method placeholders start at $2. The column
    // aliases (${method}_amount/_count) still have to be interpolated (SQL
    // aliases can't be parameterized), but that's driven by the fixed
    // PAYMENT_METHODS constant, never by request input.
    const methodColumns = PAYMENT_METHODS.map(
        (method, i) => `
            COALESCE(SUM(total_amount) FILTER (WHERE payment_method = $${i + 2} AND created_at >= ${MONTH_START}), 0)::int AS ${method}_amount,
            COUNT(*) FILTER (WHERE payment_method = $${i + 2} AND created_at >= ${MONTH_START})::int AS ${method}_count`,
    ).join(",")

    const result = await pool.query<SummaryRow>(
        `SELECT branch_id,
            COALESCE(SUM(total_amount) FILTER (WHERE created_at >= ${TODAY_START}), 0)::int AS today,
            COALESCE(SUM(total_amount) FILTER (WHERE created_at >= ${WEEK_START}), 0)::int AS week,
            COALESCE(SUM(total_amount) FILTER (WHERE created_at >= ${MONTH_START}), 0)::int AS month,
            COUNT(*) FILTER (WHERE created_at >= ${MONTH_START})::int AS count_month,
            COALESCE(SUM(total_amount) FILTER (WHERE type = 'product' AND created_at >= ${TODAY_START}), 0)::int AS product_today,
            COALESCE(SUM(total_amount) FILTER (WHERE type = 'product' AND created_at >= ${WEEK_START}), 0)::int AS product_week,
            COALESCE(SUM(total_amount) FILTER (WHERE type = 'product' AND created_at >= ${MONTH_START}), 0)::int AS product_month,
            ${methodColumns}
         FROM payments
         WHERE ($1::text IS NULL OR branch_id = $1)
         GROUP BY branch_id
         ORDER BY month DESC`,
        [branchId ?? null, ...PAYMENT_METHODS],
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

export interface TopItem {
    name: string
    /** Services: number of payments. Products: units sold (SUM(quantity)). */
    count: number
    revenue: number
    /** Percentage of this type's total revenue in the period, 0–100 rounded. */
    pct: number
}

export interface TopItemsByPeriod {
    today: TopItem[]
    week: TopItem[]
    month: TopItem[]
}

type TopItemPeriod = "today" | "week" | "month"

const TOP_ITEM_PERIOD_CONDITION: Record<TopItemPeriod, string> = {
    today: `created_at >= ${TODAY_START}`,
    week: `created_at >= ${WEEK_START}`,
    month: `created_at >= ${MONTH_START}`,
}

interface TopItemRow {
    name: string
    count_today: number
    revenue_today: number
    count_week: number
    revenue_week: number
    count_month: number
    revenue_month: number
}

export interface RevenueBreakdownItem {
    name: string
    /** Services: number of payments. Products: units sold (SUM(quantity)). */
    count: number
    revenue: number
    /** Percentage of this type's total revenue since the cutoff, one decimal. */
    percentage: number
}

export interface RevenueBreakdown {
    since: string
    services: RevenueBreakdownItem[]
    products: RevenueBreakdownItem[]
}

interface RevenueBreakdownRow {
    name: string
    count: number
    revenue: number
    percentage: string
}

async function topByRevenue(
    type: PaymentType,
    since: string,
    branchId?: string,
): Promise<RevenueBreakdownItem[]> {
    const nameColumn = type === "service" ? "service_name" : "product_name"
    const countExpr = type === "service" ? "COUNT(*)::int" : "COALESCE(SUM(quantity), 0)::int"
    const result = await pool.query<RevenueBreakdownRow>(
        `SELECT ${nameColumn} AS name,
            ${countExpr} AS count,
            SUM(total_amount)::int AS revenue,
            ROUND(SUM(total_amount) * 100.0 / SUM(SUM(total_amount)) OVER (), 1) AS percentage
         FROM payments
         WHERE type = $1 AND ${nameColumn} IS NOT NULL
            AND ($2::text IS NULL OR branch_id = $2)
            AND created_at >= ($3::date)::timestamp AT TIME ZONE 'Africa/Blantyre'
         GROUP BY ${nameColumn}
         ORDER BY revenue DESC
         LIMIT 5`,
        [type, branchId ?? null, since],
    )
    return result.rows.map((row) => ({ ...row, percentage: Number(row.percentage) }))
}

/** Top 5 services and products by revenue since a cutoff date (defaults to start of this month). */
export async function revenueBreakdown(branchId?: string, since?: string): Promise<RevenueBreakdown> {
    const cutoff =
        since ??
        (await pool.query<{ since: string }>(
            "SELECT to_char(date_trunc('month', now() AT TIME ZONE 'Africa/Blantyre'), 'YYYY-MM-DD') AS since",
        )).rows[0].since
    const [services, products] = await Promise.all([
        topByRevenue("service", cutoff, branchId),
        topByRevenue("product", cutoff, branchId),
    ])
    return { since: cutoff, services, products }
}

/** Top 5 services/products per period (today/week/month), ranked by count then revenue. */
export async function topItemsByPeriod(type: PaymentType, branchId?: string): Promise<TopItemsByPeriod> {
    const nameColumn = type === "service" ? "service_name" : "product_name"
    const countExpr = (period: TopItemPeriod) =>
        type === "service"
            ? `COUNT(*) FILTER (WHERE ${TOP_ITEM_PERIOD_CONDITION[period]})::int`
            : `COALESCE(SUM(quantity) FILTER (WHERE ${TOP_ITEM_PERIOD_CONDITION[period]}), 0)::int`
    const revenueExpr = (period: TopItemPeriod) =>
        `COALESCE(SUM(total_amount) FILTER (WHERE ${TOP_ITEM_PERIOD_CONDITION[period]}), 0)::int`

    const result = await pool.query<TopItemRow>(
        `SELECT ${nameColumn} AS name,
            ${countExpr("today")} AS count_today, ${revenueExpr("today")} AS revenue_today,
            ${countExpr("week")} AS count_week, ${revenueExpr("week")} AS revenue_week,
            ${countExpr("month")} AS count_month, ${revenueExpr("month")} AS revenue_month
         FROM payments
         WHERE type = $1 AND ${nameColumn} IS NOT NULL
            AND created_at >= LEAST(${WEEK_START}, ${MONTH_START})
            AND ($2::text IS NULL OR branch_id = $2)
         GROUP BY ${nameColumn}`,
        [type, branchId ?? null],
    )

    function buildPeriod(period: TopItemPeriod): TopItem[] {
        const countKey = `count_${period}` as const
        const revenueKey = `revenue_${period}` as const
        const rows = result.rows
            .map((row) => ({ name: row.name, count: row[countKey], revenue: row[revenueKey] }))
            .filter((row) => row.count > 0)
        const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0)
        return rows
            .sort((a, b) => b.count - a.count || b.revenue - a.revenue)
            .slice(0, 5)
            .map((row) => ({
                ...row,
                pct: totalRevenue > 0 ? Math.round((row.revenue / totalRevenue) * 100) : 0,
            }))
    }

    return {
        today: buildPeriod("today"),
        week: buildPeriod("week"),
        month: buildPeriod("month"),
    }
}
