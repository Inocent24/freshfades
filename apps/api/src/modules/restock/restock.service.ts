import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"

export type RestockStatus = "pending" | "approved" | "rejected"

export interface RestockRequest {
    id: number
    branchId: string
    requestedBy: string
    productName: string
    currentStock: number
    requestedQuantity: number
    reason: string | null
    status: RestockStatus
    reviewedBy: string | null
    reviewedAt: string | null
    reviewNote: string | null
    createdAt: string
}

interface RestockRow {
    id: number
    branch_id: string
    requested_by: string
    product_name: string
    current_stock: number
    requested_quantity: number
    reason: string | null
    status: RestockStatus
    reviewed_by: string | null
    reviewed_at: string | null
    review_note: string | null
    created_at: string
}

function toRestockRequest(row: RestockRow): RestockRequest {
    return {
        id: row.id,
        branchId: row.branch_id,
        requestedBy: row.requested_by,
        productName: row.product_name,
        currentStock: row.current_stock,
        requestedQuantity: row.requested_quantity,
        reason: row.reason,
        status: row.status,
        reviewedBy: row.reviewed_by,
        reviewedAt: row.reviewed_at,
        reviewNote: row.review_note,
        createdAt: row.created_at,
    }
}

export interface CreateRestockRequestInput {
    branchId: string
    requestedBy: string
    productName: string
    requestedQuantity: number
    reason?: string
}

/** Snapshots the branch's current stock for this product at request time (never trusts a
 *  client-supplied stock number) — mirrors how orders.service resolves authoritative data
 *  server-side rather than trusting the client. */
export async function createRestockRequest(input: CreateRestockRequestInput): Promise<RestockRequest> {
    const itemResult = await pool.query<{ stock: number }>(
        "SELECT stock FROM inventory_items WHERE branch_id = $1 AND name = $2",
        [input.branchId, input.productName],
    )
    const row = itemResult.rows[0]
    if (!row) throw new ApiError(400, `"${input.productName}" is not available at this branch`)

    const result = await pool.query<RestockRow>(
        `INSERT INTO restock_requests (branch_id, requested_by, product_name, current_stock, requested_quantity, reason)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [input.branchId, input.requestedBy, input.productName, row.stock, input.requestedQuantity, input.reason ?? null],
    )
    return toRestockRequest(result.rows[0])
}

export async function listRestockRequests(filter: { branchId?: string; status?: RestockStatus }): Promise<RestockRequest[]> {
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
    const result = await pool.query<RestockRow>(
        `SELECT * FROM restock_requests ${where} ORDER BY created_at DESC`,
        params,
    )
    return result.rows.map(toRestockRequest)
}

export async function findRestockRequestById(id: number): Promise<RestockRequest | null> {
    const result = await pool.query<RestockRow>("SELECT * FROM restock_requests WHERE id = $1", [id])
    return result.rows[0] ? toRestockRequest(result.rows[0]) : null
}

/**
 * Approving increases the branch's live inventory stock by the requested quantity and marks
 * the request approved, all inside one transaction (so a missing/renamed product rolls back
 * cleanly instead of approving a request with no matching stock change). Rejecting is a plain
 * status update with an optional note — no inventory side effect. Only a "pending" request can
 * be reviewed; already-reviewed requests are terminal (prevents double-approval double-crediting
 * stock if the owner clicks twice or two review requests race).
 */
export async function reviewRestockRequest(
    id: number,
    status: "approved" | "rejected",
    reviewedBy: string,
    reviewNote?: string,
): Promise<RestockRequest> {
    const existing = await findRestockRequestById(id)
    if (!existing) throw new ApiError(404, "Restock request not found")
    if (existing.status !== "pending") {
        throw new ApiError(400, "This restock request has already been reviewed")
    }

    if (status === "rejected") {
        const result = await pool.query<RestockRow>(
            `UPDATE restock_requests SET status = 'rejected', reviewed_by = $2, reviewed_at = now(), review_note = $3
             WHERE id = $1 RETURNING *`,
            [id, reviewedBy, reviewNote ?? null],
        )
        return toRestockRequest(result.rows[0])
    }

    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const stockResult = await client.query(
            `UPDATE inventory_items SET stock = stock + $3, updated_at = now()
             WHERE branch_id = $1 AND name = $2 RETURNING id`,
            [existing.branchId, existing.productName, existing.requestedQuantity],
        )
        if (stockResult.rowCount === 0) {
            await client.query("ROLLBACK")
            throw new ApiError(400, `"${existing.productName}" no longer exists in this branch's inventory`)
        }

        const result = await client.query<RestockRow>(
            `UPDATE restock_requests SET status = 'approved', reviewed_by = $2, reviewed_at = now(), review_note = $3
             WHERE id = $1 RETURNING *`,
            [id, reviewedBy, reviewNote ?? null],
        )

        await client.query("COMMIT")
        return toRestockRequest(result.rows[0])
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}
