import express from "express"
import cors from "cors"
import { env } from "./config/env"
import { assertDbConnection } from "./config/db"
import { errorHandler } from "./middleware/errorHandler"
import { authRoutes } from "./modules/auth/auth.routes"

const app = express()

app.use(cors())
app.use(express.json())

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", version: "1.0.0" })
})

app.use("/api/auth", authRoutes)

app.use(errorHandler)

async function start() {
    try {
        await assertDbConnection()
        console.log("✓ Connected to PostgreSQL")
    } catch (error) {
        console.error("✗ PostgreSQL connection failed:", error)
        process.exit(1)
    }
    app.listen(env.PORT, () => {
        console.log(`FreshFades API listening on http://localhost:${env.PORT}`)
    })
}

void start()
