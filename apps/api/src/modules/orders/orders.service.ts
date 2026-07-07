import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"

export type OrderStatus = "pending" | "ready" | "collected" | "cancelled"

export interface OrderLineItem {
    productId: number | null
    name: string
    quantity: number
    unitPrice: number
}

export interface ProductOrder {
    id: number
    branchId: string
    customerName: string
    customerPhone: string
    items: OrderLineItem[]
    totalAmount: number
    collectionTime: string
    status: OrderStatus
    notes: string | null
    createdAt: string
}

interface OrderRow {
    id: number
    branch_id: string
    customer_name: string
    customer_phone: string
    items: OrderLineItem[]
    total_amount: number
    collection_time: string
    status: OrderStatus
    notes: string | null
    created_at: string
}

function toOrder(row: OrderRow): ProductOrder {
    return {
        id: row.id,
        branchId: row.branch_id,
        customerName: row.customer_name,
        customerPhone: row.customer_phone,
        items: row.items,
        totalAmount: row.total_amount,
        collectionTime: row.collection_time,
        status: row.status,
        notes: row.notes,
        createdAt: row.created_at,
    }
}

export interface CreateOrderInput {
    branchId: string
    customerName: string
    customerPhone: string
    items: { name: string; quantity: number }[]
    collectionTime: string
    notes?: string
}

/**
 * Resolves each requested product's authoritative price from that branch's live
 * inventory_items row — never trusts client-supplied prices (mirrors how
 * payments.service.ts prices product sales). Does NOT reserve/decrement stock;
 * that only happens when the order is later marked "collected".
 */
export async function createOrder(input: CreateOrderInput): Promise<ProductOrder> {
    const resolvedItems: OrderLineItem[] = []
    let totalAmount = 0

    for (const requested of input.items) {
        const itemResult = await pool.query<{ id: number; price: number }>(
            "SELECT id, price FROM inventory_items WHERE branch_id = $1 AND name = $2",
            [input.branchId, requested.name],
        )
        const row = itemResult.rows[0]
        if (!row) throw new ApiError(400, `"${requested.name}" is not available at this branch`)
        resolvedItems.push({
            productId: row.id,
            name: requested.name,
            quantity: requested.quantity,
            unitPrice: row.price,
        })
        totalAmount += row.price * requested.quantity
    }

    const result = await pool.query<OrderRow>(
        `INSERT INTO product_orders (branch_id, customer_name, customer_phone, items, total_amount, collection_time, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
            input.branchId,
            input.customerName,
            input.customerPhone,
            JSON.stringify(resolvedItems),
            totalAmount,
            input.collectionTime,
            input.notes ?? null,
        ],
    )
    return toOrder(result.rows[0])
}

export async function listOrders(filter: { branchId?: string; status?: OrderStatus }): Promise<ProductOrder[]> {
    const clauses: string[] = []
    const params: string[] = []
    if (filter.branchId) {
        params.push(filter.branchId)
        clauses.push(`branch_id = $${params.length}`)
    }
    if (filter.status) {
        params.push(filter.status)
        clauses.push(`status = $${params.length}`)
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : ""
    const result = await pool.query<OrderRow>(
        `SELECT * FROM product_orders ${where} ORDER BY collection_time ASC`,
        params,
    )
    return result.rows.map(toOrder)
}

export async function findOrderById(id: number): Promise<ProductOrder | null> {
    const result = await pool.query<OrderRow>("SELECT * FROM product_orders WHERE id = $1", [id])
    return result.rows[0] ? toOrder(result.rows[0]) : null
}

async function setStatusOnly(id: number, status: OrderStatus): Promise<ProductOrder> {
    const result = await pool.query<OrderRow>(
        "UPDATE product_orders SET status = $2 WHERE id = $1 RETURNING *",
        [id, status],
    )
    return toOrder(result.rows[0])
}

/**
 * Updates order status. `collected` and `cancelled` are terminal — once set, further
 * status changes are rejected (this prevents a manager bouncing an order back out of
 * "collected" and re-triggering the payment/stock side effects below, which would
 * double-charge and double-decrement stock).
 *
 * Marking "collected" records one payment per line item (the payments table is one
 * row per product, so a multi-item order needs one row per item) and decrements branch
 * stock for each — all inside a single transaction together with the status flip, so a
 * mid-order stock shortfall rolls back the whole thing instead of partially charging.
 */
export async function updateOrderStatus(id: number, status: OrderStatus, cashier: string): Promise<ProductOrder> {
    const existing = await findOrderById(id)
    if (!existing) throw new ApiError(404, "Order not found")

    if (existing.status === "collected" || existing.status === "cancelled") {
        throw new ApiError(400, "This order is already finalized and cannot be changed")
    }

    if (status !== "collected") {
        return setStatusOnly(id, status)
    }

    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        for (const item of existing.items) {
            const stockResult = await client.query(
                `UPDATE inventory_items SET stock = stock - $3, updated_at = now()
                 WHERE branch_id = $1 AND name = $2 AND stock >= $3
                 RETURNING id`,
                [existing.branchId, item.name, item.quantity],
            )
            if (stockResult.rowCount === 0) {
                await client.query("ROLLBACK")
                throw new ApiError(400, `Insufficient stock for "${item.name}" — cannot mark this order collected`)
            }

            await client.query(
                `INSERT INTO payments
                    (branch_id, cashier, customer_name, type, product_name, quantity, unit_price, total_amount, payment_method, notes)
                 VALUES ($1, $2, $3, 'product', $4, $5, $6, $7, 'cash', $8)`,
                [
                    existing.branchId,
                    cashier,
                    existing.customerName,
                    item.name,
                    item.quantity,
                    item.unitPrice,
                    item.unitPrice * item.quantity,
                    `Order #${existing.id} — reserved for collection`,
                ],
            )
        }

        const result = await client.query<OrderRow>(
            "UPDATE product_orders SET status = 'collected' WHERE id = $1 RETURNING *",
            [id],
        )

        await client.query("COMMIT")
        return toOrder(result.rows[0])
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}
