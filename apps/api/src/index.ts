import { env } from "./config/env"
import { assertDbConnection } from "./config/db"
import { app } from "./app"
import { runMigrations } from "./migrations"

async function start() {
    try {
        await assertDbConnection()
    } catch (error) {
        console.error("✗ PostgreSQL connection failed:", error)
        process.exit(1)
    }
    if (env.RUN_MIGRATIONS_ON_START) {
        try {
            await runMigrations()
            console.log("✓ Migrations applied")
        } catch (error) {
            console.error("✗ Migrations failed:", error)
            process.exit(1)
        }
    }
    app.listen(env.PORT)
}

void start()
