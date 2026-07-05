import { pool } from "./config/db"
import { migrateAuth } from "./modules/auth/auth.migration"
import { migrateBookings } from "./modules/bookings/bookings.migration"

// Runs all module migrations in order: npm run migrate

async function migrate() {
    await migrateAuth()
    await migrateBookings()
    await pool.end()
}

migrate().catch((error) => {
    console.error("Migration failed:", error)
    process.exit(1)
})
