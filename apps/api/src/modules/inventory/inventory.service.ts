import type { PoolClient } from "pg"
import { pool } from "../../config/db"
import { createAuditEntry } from "../audit/audit.service"
import { formatMK } from "../../lib/money"

type Db = Pick<typeof pool, "query">

/** Stock at or below this counts as low. */
export const LOW_STOCK_THRESHOLD = 3

/** Writes the "low on stock" entry when stock just fell from above the threshold to at or below it. */
export async function auditLowStock(
    db: Db,
    input: { branchId: string; actor: string; name: string; before: number | null; after: number },
): Promise<void> {
    if (input.after > LOW_STOCK_THRESHOLD) return
    if (input.before !== null && input.before <= LOW_STOCK_THRESHOLD) return
    await createAuditEntry(
        {
            branchId: input.branchId,
            actor: input.actor,
            action: "inventory_low",
            description: `${input.name} is low on stock (${input.after} left)`,
        },
        db,
    )
}

async function inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const result = await work(client)
        await client.query("COMMIT")
        return result
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}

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

export async function createItem(input: CreateInventoryItemInput, actor: string): Promise<InventoryItem> {
    return inTransaction(async (client) => {
        const result = await client.query<InventoryItemRow>(
            `INSERT INTO inventory_items (branch_id, name, category, stock, price, image_url)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [input.branchId, input.name, input.category, input.stock, input.price, input.imageUrl ?? null],
        )
        const item = toInventoryItem(result.rows[0])
        await createAuditEntry(
            {
                branchId: item.branchId,
                actor,
                action: "inventory_updated",
                description: `Item added: ${item.name} (${item.stock} in stock @ ${formatMK(item.price)})`,
            },
            client,
        )
        await auditLowStock(client, { branchId: item.branchId, actor, name: item.name, before: null, after: item.stock })
        return item
    })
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

async function lockItem(client: Db, id: number): Promise<InventoryItemRow | undefined> {
    const result = await client.query<InventoryItemRow>("SELECT * FROM inventory_items WHERE id = $1 FOR UPDATE", [id])
    return result.rows[0]
}

/** "stock 5 → 8; price MK100 → MK120; ..." for whatever differs between the old and new row, or null. */
function describeChanges(before: InventoryItem, after: InventoryItem): string | null {
    const parts: string[] = []
    if (before.name !== after.name) parts.push(`name ${before.name} → ${after.name}`)
    if (before.category !== after.category) parts.push(`category ${before.category} → ${after.category}`)
    if (before.stock !== after.stock) parts.push(`stock ${before.stock} → ${after.stock}`)
    if (before.price !== after.price) parts.push(`price ${formatMK(before.price)} → ${formatMK(after.price)}`)
    if (before.imageUrl !== after.imageUrl) parts.push("image changed")
    return parts.length > 0 ? `${after.name}: ${parts.join("; ")}` : null
}

/** Writes the item's change audit entries (nothing when nothing changed) in the caller's transaction. */
async function auditItemChange(client: Db, actor: string, before: InventoryItem, after: InventoryItem): Promise<void> {
    const description = describeChanges(before, after)
    if (description) {
        await createAuditEntry({ branchId: after.branchId, actor, action: "inventory_updated", description }, client)
    }
    await auditLowStock(client, {
        branchId: after.branchId,
        actor,
        name: after.name,
        before: before.stock,
        after: after.stock,
    })
}

export async function updateItem(id: number, input: UpdateInventoryItemInput, actor: string): Promise<InventoryItem | null> {
    return inTransaction(async (client) => {
        const oldRow = await lockItem(client, id)
        if (!oldRow) return null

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
        const result = await client.query<InventoryItemRow>(
            `UPDATE inventory_items SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING *`,
            params,
        )
        const item = toInventoryItem(result.rows[0])
        await auditItemChange(client, actor, toInventoryItem(oldRow), item)
        return item
    })
}

export async function adjustStock(id: number, delta: number, actor: string): Promise<InventoryItem | null> {
    return inTransaction(async (client) => {
        const oldRow = await lockItem(client, id)
        if (!oldRow) return null
        const result = await client.query<InventoryItemRow>(
            `UPDATE inventory_items SET stock = GREATEST(0, stock + $2), updated_at = now() WHERE id = $1 RETURNING *`,
            [id, delta],
        )
        const item = toInventoryItem(result.rows[0])
        await auditItemChange(client, actor, toInventoryItem(oldRow), item)
        return item
    })
}

export async function deleteItem(id: number, actor: string): Promise<void> {
    await inTransaction(async (client) => {
        const oldRow = await lockItem(client, id)
        if (!oldRow) return
        await client.query("DELETE FROM inventory_items WHERE id = $1", [id])
        await createAuditEntry(
            {
                branchId: oldRow.branch_id,
                actor,
                action: "inventory_updated",
                description: `Item removed: ${oldRow.name} (${oldRow.stock} in stock)`,
            },
            client,
        )
    })
}
