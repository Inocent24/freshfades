import { pool } from "../../config/db"

// Creates the gallery_photos table and seeds portfolio shots. Run via src/migrate.ts: npm run migrate
//
// The gallery is shared across all branches — photos are not branch-scoped. No thumbnail_url —
// there's no image-processing library in this stack, so it would always be null.

const SEED_PHOTOS: { url: string; category: string; caption: string }[] = [
    {
        url: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52.jpeg",
        category: "designs",
        caption: "Dreads Drop Fade",
    },
    {
        url: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.53.jpeg",
        category: "fades",
        caption: "Kid's Clean Fade",
    },
    {
        url: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.53%20%281%29.jpeg",
        category: "before-after",
        caption: "Before & After Taper",
    },
    {
        url: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.51.jpeg",
        category: "fades",
        caption: "Waves Fade + Design",
    },
    {
        url: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52%20%281%29.jpeg",
        category: "designs",
        caption: "Braided Crown Fade",
    },
    {
        url: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52%20%282%29.jpeg",
        category: "fades",
        caption: "Burst Fade Twists",
    },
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
    // use it, and the existing seed "before-after" row only has one image. Validation of
    // "before-after requires after_url" lives in the API layer, not a DB constraint.
    await pool.query("ALTER TABLE gallery_photos ADD COLUMN IF NOT EXISTS after_url TEXT")

    for (const photo of SEED_PHOTOS) {
        await pool.query(
            `INSERT INTO gallery_photos (url, category, caption)
             VALUES ($1, $2, $3)
             ON CONFLICT (url) DO NOTHING`,
            [photo.url, photo.category, photo.caption],
        )
    }
}
