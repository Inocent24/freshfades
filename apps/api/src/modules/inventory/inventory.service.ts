import { pool } from "../../config/db"

export interface InventoryItem {
    id: number
    branchId: string
    name: string
    category: string
    stock: number
    price: number
    imageUrl: string | null
}

interface InventoryItemRow {
    id: number
    branch_id: string
    name: string
    category: string
    stock: number
    price: number
    image_url: string | null
}

function toInventoryItem(row: InventoryItemRow): InventoryItem {
    return {
        id: row.id,
        branchId: row.branch_id,
        name: row.name,
        category: row.category,
        stock: row.stock,
        price: row.price,
        imageUrl: row.image_url,
    }
}

export async function listItems(branchId?: string): Promise<InventoryItem[]> {
    const where = branchId ? "WHERE branch_id = $1" : ""
    const result = await pool.query<InventoryItemRow>(
        `SELECT * FROM inventory_items ${where} ORDER BY branch_id, name`,
        branchId ? [branchId] : [],
    )
    return result.rows.map(toInventoryItem)
}

export interface CreateInventoryItemInput {
    branchId: string
    name: string
    category: string
    stock: number
    price: number
    imageUrl?: string
}

export async function createItem(input: CreateInventoryItemInput): Promise<InventoryItem> {
    const result = await pool.query<InventoryItemRow>(
        `INSERT INTO inventory_items (branch_id, name, category, stock, price, image_url)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [input.branchId, input.name, input.category, input.stock, input.price, input.imageUrl ?? null],
    )
    return toInventoryItem(result.rows[0])
}

export async function findItemById(id: number): Promise<InventoryItem | null> {
    const result = await pool.query<InventoryItemRow>("SELECT * FROM inventory_items WHERE id = $1", [id])
    return result.rows[0] ? toInventoryItem(result.rows[0]) : null
}

export interface UpdateInventoryItemInput {
    name?: string
    category?: string
    stock?: number
    price?: number
    imageUrl?: string
}

export async function updateItem(id: number, input: UpdateInventoryItemInput): Promise<InventoryItem | null> {
    const fields: string[] = []
    const params: (string | number)[] = []

    if (input.name !== undefined) {
        params.push(input.name)
        fields.push(`name = $${params.length}`)
    }
    if (input.category !== undefined) {
        params.push(input.category)
        fields.push(`category = $${params.length}`)
    }
    if (input.stock !== undefined) {
        params.push(input.stock)
        fields.push(`stock = $${params.length}`)
    }
    if (input.price !== undefined) {
        params.push(input.price)
        fields.push(`price = $${params.length}`)
    }
    if (input.imageUrl !== undefined) {
        params.push(input.imageUrl)
        fields.push(`image_url = $${params.length}`)
    }
    fields.push("updated_at = now()")

    params.push(id)
    const result = await pool.query<InventoryItemRow>(
        `UPDATE inventory_items SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING *`,
        params,
    )
    return result.rows[0] ? toInventoryItem(result.rows[0]) : null
}

export async function adjustStock(id: number, delta: number): Promise<InventoryItem | null> {
    const result = await pool.query<InventoryItemRow>(
        `UPDATE inventory_items SET stock = GREATEST(0, stock + $2), updated_at = now() WHERE id = $1 RETURNING *`,
        [id, delta],
    )
    return result.rows[0] ? toInventoryItem(result.rows[0]) : null
}

export async function deleteItem(id: number): Promise<void> {
    await pool.query("DELETE FROM inventory_items WHERE id = $1", [id])
}
