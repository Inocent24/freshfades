import { pool } from "../../config/db"

export interface GalleryPhoto {
    id: number
    url: string
    category: string
    caption: string | null
    branchId: string | null
    uploadedBy: number | null
    createdAt: string
}

interface GalleryPhotoRow {
    id: number
    url: string
    category: string
    caption: string | null
    branch_id: string | null
    uploaded_by: number | null
    created_at: string
}

function toGalleryPhoto(row: GalleryPhotoRow): GalleryPhoto {
    return {
        id: row.id,
        url: row.url,
        category: row.category,
        caption: row.caption,
        branchId: row.branch_id,
        uploadedBy: row.uploaded_by,
        createdAt: row.created_at,
    }
}

export interface ListPhotosFilters {
    category?: string
    branchId?: string
}

export async function listPhotos(filters: ListPhotosFilters): Promise<GalleryPhoto[]> {
    const conditions: string[] = []
    const params: string[] = []

    if (filters.category) {
        params.push(filters.category)
        conditions.push(`category = $${params.length}`)
    }
    if (filters.branchId) {
        params.push(filters.branchId)
        conditions.push(`branch_id = $${params.length}`)
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""
    const result = await pool.query<GalleryPhotoRow>(
        `SELECT * FROM gallery_photos ${where} ORDER BY created_at DESC`,
        params,
    )
    return result.rows.map(toGalleryPhoto)
}

export interface CreatePhotoInput {
    url: string
    category: string
    caption: string | null
    branchId: string | null
    uploadedBy: number
}

export async function createPhoto(input: CreatePhotoInput): Promise<GalleryPhoto> {
    const result = await pool.query<GalleryPhotoRow>(
        `INSERT INTO gallery_photos (url, category, caption, branch_id, uploaded_by)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [input.url, input.category, input.caption, input.branchId, input.uploadedBy],
    )
    return toGalleryPhoto(result.rows[0])
}

export async function findPhotoById(id: number): Promise<GalleryPhoto | null> {
    const result = await pool.query<GalleryPhotoRow>("SELECT * FROM gallery_photos WHERE id = $1", [id])
    return result.rows[0] ? toGalleryPhoto(result.rows[0]) : null
}

export async function deletePhoto(id: number): Promise<void> {
    await pool.query("DELETE FROM gallery_photos WHERE id = $1", [id])
}
