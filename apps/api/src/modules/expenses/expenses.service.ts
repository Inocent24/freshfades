import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"
import { createAuditEntry } from "../audit/audit.service"
import { formatDay } from "../../lib/dates"
import { formatMK } from "../../lib/money"

export const EXPENSE_CATEGORIES = [
    "Product Purchase",
    "Rent",
    "Electricity & Water",
    "Wages & Salaries",
    "Equipment",
    "Supplies",
    "Transport",
    "Other",
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

/** Same set the inventory admin offers (STOCK_CATEGORIES on the web). */
export const INVENTORY_CATEGORIES = ["Hair", "Beard", "Skin", "Styling", "Tools"] as const

export interface Expense {
    id: number
    branchId: string
    category: string
    description: string | null
    amount: number
    expenseDate: string
    inventoryItemId: number | null
    productName: string | null
    quantity: number | null
    unitCost: number | null
    createdBy: string | null
    createdAt: string
}

interface ExpenseRow {
    id: number
    branch_id: string
    category: string
    description: string | null
    amount: number
    expense_date: string
    inventory_item_id: number | null
    product_name: string | null
    quantity: number | null
    unit_cost: number | null
    created_by: string | null
    created_at: Date
}

// expense_date is selected as text (YYYY-MM-DD) so no timezone shifting happens.
const COLUMNS = `id, branch_id, category, description, amount, to_char(expense_date, 'YYYY-MM-DD') AS expense_date,
    inventory_item_id, product_name, quantity, unit_cost, created_by, created_at`

function toExpense(row: ExpenseRow): Expense {
    return {
        id: row.id,
        branchId: row.branch_id,
        category: row.category,
        description: row.description,
        amount: row.amount,
        expenseDate: row.expense_date,
        inventoryItemId: row.inventory_item_id,
        productName: row.product_name,
        quantity: row.quantity,
        unitCost: row.unit_cost,
        createdBy: row.created_by,
        createdAt: row.created_at.toISOString(),
    }
}

interface Filters {
    branchId?: string
    from?: string
    to?: string
}

function whereClause(filters: Filters): { sql: string; params: string[] } {
    const clauses: string[] = []
    const params: string[] = []
    if (filters.branchId) {
        params.push(filters.branchId)
        clauses.push(`branch_id = $${params.length}`)
    }
    if (filters.from) {
        params.push(filters.from)
        clauses.push(`expense_date >= $${params.length}`)
    }
    if (filters.to) {
        params.push(filters.to)
        clauses.push(`expense_date <= $${params.length}`)
    }
    return { sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params }
}

export async function listExpenses(filters: Filters): Promise<Expense[]> {
    const { sql, params } = whereClause(filters)
    const result = await pool.query<ExpenseRow>(
        `SELECT ${COLUMNS} FROM expenses ${sql} ORDER BY expense_date DESC, id DESC`,
        params,
    )
    return result.rows.map(toExpense)
}

export async function summarizeExpenses(
    filters: Filters,
): Promise<{ total: number; byCategory: { category: string; total: number }[] }> {
    const { sql, params } = whereClause(filters)
    const result = await pool.query<{ category: string; total: number }>(
        `SELECT category, SUM(amount)::int AS total FROM expenses ${sql} GROUP BY category ORDER BY total DESC`,
        params,
    )
    const byCategory = result.rows.map((row) => ({ category: row.category, total: row.total }))
    return { total: byCategory.reduce((sum, row) => sum + row.total, 0), byCategory }
}

export interface CreateExpenseInput {
    branchId: string
    category: ExpenseCategory
    expenseDate: string
    description?: string
    amount?: number
    purchase?: {
        inventoryItemId?: number
        newProduct?: { name: string; category: string; price: number }
        quantity: number
        unitCost: number
    }
    actor: string
}

export async function createExpense(input: CreateExpenseInput): Promise<Expense> {
    const description = input.description?.trim() || null
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        let amount: number
        let inventoryItemId: number | null = null
        let productName: string | null = null
        let quantity: number | null = null
        let unitCost: number | null = null

        if (input.category === "Product Purchase") {
            const purchase = input.purchase!
            quantity = purchase.quantity
            unitCost = purchase.unitCost
            amount = quantity * unitCost
            if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 2_000_000_000) {
                throw new ApiError(400, "Purchase total must be greater than zero")
            }

            if (purchase.inventoryItemId !== undefined) {
                const updated = await client.query<{ id: number; name: string }>(
                    `UPDATE inventory_items SET stock = stock + $3, updated_at = now()
                     WHERE id = $1 AND branch_id = $2 RETURNING id, name`,
                    [purchase.inventoryItemId, input.branchId, quantity],
                )
                const row = updated.rows[0]
                if (!row) throw new ApiError(400, "That product doesn't exist at this branch")
                inventoryItemId = row.id
                productName = row.name
            } else {
                const product = purchase.newProduct!
                const upserted = await client.query<{ id: number; name: string }>(
                    `INSERT INTO inventory_items (branch_id, name, category, stock, price)
                     VALUES ($1, $2, $3, $4, $5)
                     ON CONFLICT (branch_id, name)
                     DO UPDATE SET stock = inventory_items.stock + EXCLUDED.stock, updated_at = now()
                     RETURNING id, name`,
                    [input.branchId, product.name, product.category, quantity, product.price],
                )
                inventoryItemId = upserted.rows[0].id
                productName = upserted.rows[0].name
            }
        } else {
            amount = input.amount!
        }

        const inserted = await client.query<ExpenseRow>(
            `INSERT INTO expenses (branch_id, category, description, amount, expense_date,
                                   inventory_item_id, product_name, quantity, unit_cost, created_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING ${COLUMNS}`,
            [
                input.branchId,
                input.category,
                description,
                amount,
                input.expenseDate,
                inventoryItemId,
                productName,
                quantity,
                unitCost,
                input.actor,
            ],
        )
        const expense = toExpense(inserted.rows[0])

        await createAuditEntry(
            {
                branchId: expense.branchId,
                actor: input.actor,
                action: "expense_created",
                description:
                    input.category === "Product Purchase"
                        ? `Recorded purchase of ${quantity} × ${productName} (${formatMK(amount)}) on ${formatDay(expense.expenseDate)}`
                        : `Recorded ${input.category} expense of ${formatMK(amount)} on ${formatDay(expense.expenseDate)}`,
            },
            client,
        )

        await client.query("COMMIT")
        return expense
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}

export async function deleteExpense(id: number, actor: string): Promise<Expense> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const found = await client.query<ExpenseRow>(`SELECT ${COLUMNS} FROM expenses WHERE id = $1 FOR UPDATE`, [id])
        if (!found.rows[0]) throw new ApiError(404, "Expense not found")
        const expense = toExpense(found.rows[0])

        if (expense.inventoryItemId !== null && expense.quantity !== null) {
            const item = await client.query<{ stock: number }>(
                "SELECT stock FROM inventory_items WHERE id = $1 FOR UPDATE",
                [expense.inventoryItemId],
            )
            if (item.rows[0]) {
                if (item.rows[0].stock - expense.quantity < 0) {
                    throw new ApiError(409, "Some of this stock has already been sold, so the purchase can't be removed.")
                }
                await client.query("UPDATE inventory_items SET stock = stock - $2, updated_at = now() WHERE id = $1", [
                    expense.inventoryItemId,
                    expense.quantity,
                ])
            }
        }

        await client.query("DELETE FROM expenses WHERE id = $1", [id])
        await createAuditEntry(
            {
                branchId: expense.branchId,
                actor,
                action: "expense_deleted",
                description:
                    expense.category === "Product Purchase"
                        ? `Removed purchase of ${expense.quantity} × ${expense.productName} (${formatMK(expense.amount)}) dated ${formatDay(expense.expenseDate)}`
                        : `Removed ${expense.category} expense of ${formatMK(expense.amount)} dated ${formatDay(expense.expenseDate)}`,
            },
            client,
        )
        await client.query("COMMIT")
        return expense
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}
