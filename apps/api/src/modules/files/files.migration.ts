import { pool } from "../../config/db"

// Creates uploaded_files: image uploads live in the database so they survive hosts with an ephemeral disk.
// `path` is the public URL path (/uploads/<feature>/<name>), the same value the feature tables store.
export async function migrateFiles() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS uploaded_files (
            id SERIAL PRIMARY KEY,
            path TEXT NOT NULL UNIQUE,
            mime_type TEXT NOT NULL,
            size_bytes INTEGER NOT NULL,
            data BYTEA NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)
}
