import { pool } from "../../config/db"

// Creates the service_photos table (product photos shown on the public shop page).
// Run via src/migrate.ts: npm run migrate
//
// Branch-scoped (unlike the gallery): managers upload/delete/list only their own branch,
// owners see and manage everything. No FK on branch_id — no branches table exists.

export async function migrateServicePhotos() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS service_photos (
            id SERIAL PRIMARY KEY,
            url TEXT NOT NULL UNIQUE,
            service_name TEXT NOT NULL,
            branch_id TEXT,
            uploaded_by INTEGER REFERENCES users(id),
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query("CREATE INDEX IF NOT EXISTS service_photos_service_idx ON service_photos (service_name)")
    await pool.query("CREATE INDEX IF NOT EXISTS service_photos_branch_idx ON service_photos (branch_id)")
}
