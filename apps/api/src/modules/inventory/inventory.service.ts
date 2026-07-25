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

export interface CatalogProduct {
    name: string
    category: string
    /** Lowest branch price — branches can price independently. */
    price: number
    priceMax: number
    imageUrl: string | null
    /** Branches that stock this product (any stock level, including zero). */
    branchIds: string[]
    /** True when at least one branch has stock right now. */
    inStock: boolean
}

/**
 * Maps each admin/inventory category to the public shop's fixed category set.
 * Admin inventory keeps its own categories (Hair, Beard, Skin, Styling, Tools, ...)
 * for internal stock tracking; this only controls how the storefront groups and
 * labels products. Categories with no entry here (e.g. "Tools") aren't sold on
 * the public shop.
 */
const SHOP_CATEGORY_MAP: Record<string, string> = {
    Hair: "Hair Product",
    Styling: "Hair Product",
    Beard: "Haircare",
    Skin: "Body Care",
    Fragrance: "Fragrance",
}

/** Public shop catalog: products deduped across branches, regrouped into the shop's fixed categories. */
export async function listCatalog(): Promise<CatalogProduct[]> {
    const result = await pool.query<{
        name: string
        category: string
        price: number
        price_max: number
        image_url: string | null
        branch_ids: string[]
        in_stock: boolean
    }>(
        `SELECT name, category,
                MIN(price)::int AS price,
                MAX(price)::int AS price_max,
                (array_agg(image_url) FILTER (WHERE image_url IS NOT NULL))[1] AS image_url,
                array_agg(DISTINCT branch_id) AS branch_ids,
                bool_or(stock > 0) AS in_stock
         FROM inventory_items
         GROUP BY name, category
         ORDER BY category, name`,
    )
    return result.rows.flatMap((row) => {
        const shopCategory = SHOP_CATEGORY_MAP[row.category]
        if (!shopCategory) return []
        return [
            {
                name: row.name,
                category: shopCategory,
                price: row.price,
                priceMax: row.price_max,
                imageUrl: row.image_url,
                branchIds: row.branch_ids,
                inStock: row.in_stock,
            },
        ]
    })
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
