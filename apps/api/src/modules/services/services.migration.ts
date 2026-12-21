import { pool } from "../../config/db"
import { seedOnce } from "../../lib/seed-once"

// Creates the services table — the single source of truth for the public price list,
// the booking wizard, the payment form, and the owner's Services & Pricing panel.
// Run via src/migrate.ts: npm run migrate

export async function migrateServices() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS services (
            id SERIAL PRIMARY KEY,
            name TEXT NOT NULL UNIQUE,
            price INTEGER NOT NULL,
            price_max INTEGER,
            description TEXT,
            category TEXT NOT NULL DEFAULT 'in-shop' CHECK (category IN ('in-shop', 'outdoor')),
            active BOOLEAN NOT NULL DEFAULT true,
            display_order INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    // Seed the current price list once (lib/seed-once.ts). ON CONFLICT alone would re-insert
    // any default the owner has renamed or deleted, on every start.
    await seedOnce("services", "services", async (client) => {
        await client.query(`
            INSERT INTO services (name, price, price_max, description, category, display_order) VALUES
                ('Haircut & Shave', 10000, NULL, NULL, 'in-shop', 10),
                ('Kid''s Haircut (14 years and under)', 6000, NULL, NULL, 'in-shop', 20),
                ('Beard Trim', 5000, NULL, NULL, 'in-shop', 30),
                ('Grey Hair Coverage / Colour Touch-Up', 10000, 20000, NULL, 'in-shop', 40),
                ('Facial Scrub', 10000, NULL, NULL, 'in-shop', 50),
                ('Magic Powder Shave', 12000, NULL, NULL, 'in-shop', 60),
                ('Black Mask', 10000, NULL, NULL, 'in-shop', 70),
                ('Beard Oil Application (Add-On)', 5000, NULL, NULL, 'in-shop', 80),
                ('Beard Growth Oil Application (Add-On)', 5000, NULL, NULL, 'in-shop', 90),
                ('Hair Chemical', 10000, NULL, NULL, 'in-shop', 100),
                ('Facial Steaming', 15000, NULL, NULL, 'in-shop', 110),
                ('Hair Wash & Blow-Dry', 5000, NULL, NULL, 'in-shop', 120),
                ('Eyebrow Tweezing (Add-On)', 5000, NULL, NULL, 'in-shop', 130),
                ('Hair Designs', 10000, NULL, 'From MK10000', 'in-shop', 140),
                ('Haircut & Shave (Mobile)', 25000, NULL, NULL, 'outdoor', 10),
                ('Kid''s Haircut (Mobile)', 12000, NULL, NULL, 'outdoor', 20),
                ('Beard Trim (Mobile)', 10000, NULL, NULL, 'outdoor', 30),
                ('Travel Fees', 0, NULL, 'Quoted based on distance', 'outdoor', 40)
            ON CONFLICT (name) DO NOTHING
        `)
    })
}
