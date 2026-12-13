import path from "path"
import { pool } from "../config/db"
import { extensionForMime } from "./upload"

export interface StoredUpload {
    mimeType: string
    data: Buffer
}

/** Stored name: timestamp plus the sanitised original name, with the extension of the verified MIME type. */
function generateFilename(originalName: string, mime: string): string {
    const safeBase = path
        .basename(originalName, path.extname(originalName))
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 60)
    return `${Date.now()}-${safeBase}${extensionForMime(mime)}`
}

/** Saves an in-memory multer file in the database; returns its public path (e.g. /uploads/gallery/<name>.webp). */
export async function saveUpload(feature: string, file: Pick<Express.Multer.File, "originalname" | "mimetype" | "buffer">): Promise<string> {
    const publicPath = `/uploads/${feature}/${generateFilename(file.originalname, file.mimetype)}`
    await pool.query(
        `INSERT INTO uploaded_files (path, mime_type, size_bytes, data) VALUES ($1, $2, $3, $4)
         ON CONFLICT (path) DO UPDATE SET mime_type = EXCLUDED.mime_type, size_bytes = EXCLUDED.size_bytes, data = EXCLUDED.data`,
        [publicPath, file.mimetype, file.buffer.length, file.buffer],
    )
    return publicPath
}

/** Removes a stored upload; true when a row existed. Never throws for a missing path. */
export async function deleteUpload(publicPath: string): Promise<boolean> {
    const result = await pool.query("DELETE FROM uploaded_files WHERE path = $1", [publicPath])
    return (result.rowCount ?? 0) > 0
}

export async function getUpload(publicPath: string): Promise<StoredUpload | null> {
    const result = await pool.query<{ mime_type: string; data: Buffer }>(
        "SELECT mime_type, data FROM uploaded_files WHERE path = $1",
        [publicPath],
    )
    const row = result.rows[0]
    return row ? { mimeType: row.mime_type, data: row.data } : null
}
