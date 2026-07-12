import { pool } from "../../config/db"

// Creates the gallery_photos table and seeds portfolio shots. Run via src/migrate.ts: npm run migrate
//
// No FK on branch_id — there is no branches DB table in this codebase (branches are the
// BRANCH_IDS TS constant only); every other branch-scoped table (inventory_items,
// restock_requests, staff_clock_events) does the same. branch_id is nullable because some
// photos aren't tied to a specific branch. No thumbnail_url — there's no image-processing
// library in this stack, so it would always be null.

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
            branch_id TEXT,
            uploaded_by INTEGER REFERENCES users(id),
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query("CREATE INDEX IF NOT EXISTS gallery_photos_category_idx ON gallery_photos (category)")
    await pool.query("CREATE INDEX IF NOT EXISTS gallery_photos_branch_idx ON gallery_photos (branch_id)")

    for (const photo of SEED_PHOTOS) {
        await pool.query(
            `INSERT INTO gallery_photos (url, category, caption, branch_id)
             VALUES ($1, $2, $3, NULL)
             ON CONFLICT (url) DO NOTHING`,
            [photo.url, photo.category, photo.caption],
        )
    }
}
