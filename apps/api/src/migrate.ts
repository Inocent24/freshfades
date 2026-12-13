import { pool } from "./config/db"
import { runMigrations } from "./migrations"

// Runs all module migrations in order: npm run migrate

async function migrate() {
    await runMigrations()
    await pool.end()
}

migrate().catch((error) => {
    console.error("Migration failed:", error)
    process.exit(1)
})
