import { pool } from "../../config/db"

export interface GalleryPhoto {
    id: number
    url: string
    afterUrl: string | null
    category: string
    caption: string | null
    uploadedBy: number | null
    /** Branch of the uploading user (null for owner uploads, deleted uploaders, legacy rows). Staff-only. */
    uploaderBranchId: string | null
    createdAt: string
}

interface GalleryPhotoRow {
    id: number
    url: string
    after_url: string | null
    category: string
    caption: string | null
    uploaded_by: number | null
    uploader_branch_id?: string | null
    created_at: string
}

function toGalleryPhoto(row: GalleryPhotoRow): GalleryPhoto {
    return {
        id: row.id,
        url: row.url,
        afterUrl: row.after_url,
        category: row.category,
        caption: row.caption,
        uploadedBy: row.uploaded_by,
        uploaderBranchId: row.uploader_branch_id ?? null,
        createdAt: row.created_at,
    }
}

export interface ListPhotosFilters {
    category?: string
}

export async function listPhotos(filters: ListPhotosFilters): Promise<GalleryPhoto[]> {
    const params: string[] = []
    let where = ""

    if (filters.category) {
        params.push(filters.category)
        where = "WHERE g.category = $1"
    }

    const result = await pool.query<GalleryPhotoRow>(
        `SELECT g.*, u.branch_id AS uploader_branch_id
         FROM gallery_photos g
         LEFT JOIN users u ON u.id = g.uploaded_by
         ${where} ORDER BY g.created_at DESC`,
        params,
    )
    return result.rows.map(toGalleryPhoto)
}

export interface CreatePhotoInput {
    url: string
    afterUrl: string | null
    category: string
    caption: string | null
    uploadedBy: number
}

export async function createPhoto(input: CreatePhotoInput): Promise<GalleryPhoto> {
    const result = await pool.query<GalleryPhotoRow>(
        `INSERT INTO gallery_photos (url, category, caption, uploaded_by, after_url)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [input.url, input.category, input.caption, input.uploadedBy, input.afterUrl],
    )
    return toGalleryPhoto(result.rows[0])
}

export async function findPhotoById(id: number): Promise<GalleryPhoto | null> {
    const result = await pool.query<GalleryPhotoRow>(`SELECT g.*, u.branch_id AS uploader_branch_id
         FROM gallery_photos g
         LEFT JOIN users u ON u.id = g.uploaded_by
         WHERE g.id = $1`, [id])
    return result.rows[0] ? toGalleryPhoto(result.rows[0]) : null
}

export async function deletePhoto(id: number): Promise<void> {
    await pool.query("DELETE FROM gallery_photos WHERE id = $1", [id])
}
