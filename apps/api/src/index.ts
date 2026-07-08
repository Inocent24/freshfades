import express from "express"
import cors from "cors"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import { env } from "./config/env"
import { assertDbConnection } from "./config/db"
import { errorHandler } from "./middleware/errorHandler"
import { authRoutes } from "./modules/auth/auth.routes"
import { bookingRoutes } from "./modules/bookings/bookings.routes"
import { paymentRoutes } from "./modules/payments/payments.routes"
import { exportRoutes } from "./modules/exports/exports.routes"
import { inventoryRoutes } from "./modules/inventory/inventory.routes"
import { orderRoutes } from "./modules/orders/orders.routes"
import { restockRoutes } from "./modules/restock/restock.routes"
import { staffRoutes } from "./modules/staff/staff.routes"
import { queueRoutes } from "./modules/queue/queue.routes"
import { forecastRoutes } from "./modules/forecast/forecast.routes"
import { usersRoutes } from "./modules/users/users.routes"
import { settingsRoutes } from "./modules/settings/settings.routes"

const app = express()

app.use(helmet())
app.use(cors())
app.use(express.json())

// General API limit, plus a much stricter one on auth to slow credential guessing.
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
})
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many login attempts — try again later" },
})

app.use("/api", apiLimiter)

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", version: "1.0.0" })
})

app.use("/api/auth", authLimiter, authRoutes)
app.use("/api/bookings", bookingRoutes)
app.use("/api/payments", paymentRoutes)
app.use("/api/exports", exportRoutes)
app.use("/api/inventory", inventoryRoutes)
app.use("/api/orders", orderRoutes)
app.use("/api/staff", staffRoutes)
app.use("/api/queue", queueRoutes)
app.use("/api/forecast", forecastRoutes)
app.use("/api/users", usersRoutes)
app.use("/api/settings", settingsRoutes)
app.use("/api/restock", restockRoutes)

app.use(errorHandler)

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
