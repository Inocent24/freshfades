import { env } from "./config/env"
import { assertDbConnection } from "./config/db"
import { app } from "./app"

async function start() {
    try {
        await assertDbConnection()
    } catch (error) {
        console.error("✗ PostgreSQL connection failed:", error)
        process.exit(1)
    }
    app.listen(env.PORT)
}

void start()
