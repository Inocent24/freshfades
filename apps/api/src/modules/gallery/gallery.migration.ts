import { pool } from "../../config/db"

// Creates the gallery_photos table. Run via src/migrate.ts: npm run migrate
//
// The gallery is shared across all branches — photos are not branch-scoped. No thumbnail_url —
// there's no image-processing library in this stack, so it would always be null.

// Old demo photos that were once seeded but whose image files never existed. Removed on every run
// (idempotent); matched by exact URL and uploaded_by IS NULL so real uploads are never touched.
const MISSING_SEED_PHOTOS = [
    "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52.jpeg",
    "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.53.jpeg",
    "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.53%20%281%29.jpeg",
    "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.51.jpeg",
    "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52%20%281%29.jpeg",
    "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52%20%282%29.jpeg",
]

export async function migrateGallery() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS gallery_photos (
            id SERIAL PRIMARY KEY,
            url TEXT NOT NULL UNIQUE,
            category TEXT NOT NULL CHECK (category IN ('fades', 'designs', 'before-after')),
            caption TEXT,
            uploaded_by INTEGER REFERENCES users(id),
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query("CREATE INDEX IF NOT EXISTS gallery_photos_category_idx ON gallery_photos (category)")

    // Gallery used to be branch-scoped; drop the leftovers on existing databases.
    await pool.query("DROP INDEX IF EXISTS gallery_photos_branch_idx")
    await pool.query("ALTER TABLE gallery_photos DROP COLUMN IF EXISTS branch_id")

    // Before & After photos store a second image alongside `url`. Nullable — not all categories
    // use it, and older "before-after" rows only have one image. Validation of
    // "before-after requires after_url" lives in the API layer, not a DB constraint.
    await pool.query("ALTER TABLE gallery_photos ADD COLUMN IF NOT EXISTS after_url TEXT")

    await pool.query("DELETE FROM gallery_photos WHERE uploaded_by IS NULL AND url = ANY($1)", [MISSING_SEED_PHOTOS])
}
