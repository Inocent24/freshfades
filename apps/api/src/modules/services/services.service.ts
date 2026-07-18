import { pool } from "../../config/db"

export interface ServiceRecord {
    id: number
    name: string
    price: number
    priceMax: number | null
    description: string | null
    category: string
    active: boolean
    displayOrder: number
    createdAt: string
}

interface ServiceRow {
    id: number
    name: string
    price: number
    price_max: number | null
    description: string | null
    category: string
    active: boolean
    display_order: number
    created_at: string
}

function toServiceRecord(row: ServiceRow): ServiceRecord {
    return {
        id: row.id,
        name: row.name,
        price: row.price,
        priceMax: row.price_max,
        description: row.description,
        category: row.category,
        active: row.active,
        displayOrder: row.display_order,
        createdAt: row.created_at,
    }
}

export interface ListServicesFilters {
    category?: string
    includeInactive?: boolean
}

export async function listServices(filters: ListServicesFilters): Promise<ServiceRecord[]> {
    const conditions: string[] = []
    const params: string[] = []

    if (!filters.includeInactive) {
        conditions.push("active = true")
    }
    if (filters.category) {
        params.push(filters.category)
        conditions.push(`category = $${params.length}`)
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""
    const result = await pool.query<ServiceRow>(
        `SELECT * FROM services ${where} ORDER BY category, display_order, name`,
        params,
    )
    return result.rows.map(toServiceRecord)
}

export interface CreateServiceInput {
    name: string
    price: number
    priceMax?: number
    description?: string
    category: string
    displayOrder?: number
}

export async function createService(input: CreateServiceInput): Promise<ServiceRecord> {
    const result = await pool.query<ServiceRow>(
        `INSERT INTO services (name, price, price_max, description, category, display_order)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
            input.name,
            input.price,
            input.priceMax ?? null,
            input.description ?? null,
            input.category,
            input.displayOrder ?? 0,
        ],
    )
    return toServiceRecord(result.rows[0])
}

export async function findServiceById(id: number): Promise<ServiceRecord | null> {
    const result = await pool.query<ServiceRow>("SELECT * FROM services WHERE id = $1", [id])
    return result.rows[0] ? toServiceRecord(result.rows[0]) : null
}

export interface UpdateServiceInput {
    name?: string
    price?: number
    priceMax?: number | null
    description?: string | null
    category?: string
    active?: boolean
    displayOrder?: number
}

export async function updateService(id: number, patch: UpdateServiceInput): Promise<ServiceRecord | null> {
    const fields: string[] = []
    const params: (string | number | boolean | null)[] = []

    if (patch.name !== undefined) {
        params.push(patch.name)
        fields.push(`name = $${params.length}`)
    }
    if (patch.price !== undefined) {
        params.push(patch.price)
        fields.push(`price = $${params.length}`)
    }
    if (patch.priceMax !== undefined) {
        params.push(patch.priceMax)
        fields.push(`price_max = $${params.length}`)
    }
    if (patch.description !== undefined) {
        params.push(patch.description)
        fields.push(`description = $${params.length}`)
    }
    if (patch.category !== undefined) {
        params.push(patch.category)
        fields.push(`category = $${params.length}`)
    }
    if (patch.active !== undefined) {
        params.push(patch.active)
        fields.push(`active = $${params.length}`)
    }
    if (patch.displayOrder !== undefined) {
        params.push(patch.displayOrder)
        fields.push(`display_order = $${params.length}`)
    }

    if (fields.length === 0) return findServiceById(id)

    params.push(id)
    const result = await pool.query<ServiceRow>(
        `UPDATE services SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING *`,
        params,
    )
    return result.rows[0] ? toServiceRecord(result.rows[0]) : null
}

export async function deactivateService(id: number): Promise<number | null> {
    const result = await pool.query<{ id: number }>(
        "UPDATE services SET active = false WHERE id = $1 RETURNING id",
        [id],
    )
    return result.rows[0]?.id ?? null
}
