import { pool } from "../../config/db"

// NOTE: despite the module name, this powers the *product photo* showcase on
// the shop page (the feature was rebranded after launch). The table, route
// path (/api/service-photos), and upload dir keep the original name because
// renaming them would break stored URLs for a working feature; `serviceName`
// holds a product name.

export interface ServicePhoto {
    id: number
    url: string
    serviceName: string
    branchId: string | null
    uploadedBy: number | null
    createdAt: string
}

interface ServicePhotoRow {
    id: number
    url: string
    service_name: string
    branch_id: string | null
    uploaded_by: number | null
    created_at: string
}

function toServicePhoto(row: ServicePhotoRow): ServicePhoto {
    return {
        id: row.id,
        url: row.url,
        serviceName: row.service_name,
        branchId: row.branch_id,
        uploadedBy: row.uploaded_by,
        createdAt: row.created_at,
    }
}

export interface ListPhotosFilters {
    serviceName?: string
    branchId?: string
}

export async function listPhotos(filters: ListPhotosFilters): Promise<ServicePhoto[]> {
    const conditions: string[] = []
    const params: string[] = []

    if (filters.serviceName) {
        params.push(filters.serviceName)
        conditions.push(`service_name = $${params.length}`)
    }
    if (filters.branchId) {
        params.push(filters.branchId)
        conditions.push(`branch_id = $${params.length}`)
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""
    const result = await pool.query<ServicePhotoRow>(
        `SELECT * FROM service_photos ${where} ORDER BY created_at DESC`,
        params,
    )
    return result.rows.map(toServicePhoto)
}

export interface CreatePhotoInput {
    url: string
    serviceName: string
    branchId: string | null
    uploadedBy: number
}

export async function createPhoto(input: CreatePhotoInput): Promise<ServicePhoto> {
    const result = await pool.query<ServicePhotoRow>(
        `INSERT INTO service_photos (url, service_name, branch_id, uploaded_by)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [input.url, input.serviceName, input.branchId, input.uploadedBy],
    )
    return toServicePhoto(result.rows[0])
}

export async function findPhotoById(id: number): Promise<ServicePhoto | null> {
    const result = await pool.query<ServicePhotoRow>("SELECT * FROM service_photos WHERE id = $1", [id])
    return result.rows[0] ? toServicePhoto(result.rows[0]) : null
}

export async function deletePhoto(id: number): Promise<void> {
    await pool.query("DELETE FROM service_photos WHERE id = $1", [id])
}
