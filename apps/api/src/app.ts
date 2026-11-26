import express from "express"
import cors from "cors"
import helmet from "helmet"
import path from "path"
import { env } from "./config/env"
import { errorHandler } from "./middleware/errorHandler"
import { apiLimiter, authLimiter } from "./middleware/rateLimiters"
import { authRoutes } from "./modules/auth/auth.routes"
import { bookingRoutes } from "./modules/bookings/bookings.routes"
import { paymentRoutes } from "./modules/payments/payments.routes"
import { exportRoutes } from "./modules/exports/exports.routes"
import { inventoryRoutes } from "./modules/inventory/inventory.routes"
import { orderRoutes } from "./modules/orders/orders.routes"
import { expensesRoutes } from "./modules/expenses/expenses.routes"
import { restockRoutes } from "./modules/restock/restock.routes"
import { staffRoutes } from "./modules/staff/staff.routes"
import { queueRoutes } from "./modules/queue/queue.routes"
import { forecastRoutes } from "./modules/forecast/forecast.routes"
import { usersRoutes } from "./modules/users/users.routes"
import { settingsRoutes } from "./modules/settings/settings.routes"
import { galleryRoutes } from "./modules/gallery/gallery.routes"
import { servicePhotoRoutes } from "./modules/service-photos/service-photos.routes"
import { serviceRoutes } from "./modules/services/services.routes"
import { auditRoutes } from "./modules/audit/audit.routes"
import { analyticsRoutes } from "./modules/analytics/analytics.routes"
import { commissionPayoutRoutes } from "./modules/commission-payouts/commission-payouts.routes"
import { branchDaysRoutes } from "./modules/branch-days/branch-days.routes"

export const app = express()
app.set("trust proxy", env.TRUST_PROXY_HOPS)

app.use(helmet())
app.use(cors({ origin: env.WEB_URL }))
app.use(express.json())

app.use("/api", apiLimiter)

app.use(
    "/uploads/gallery",
    (_req, res, next) => {
        res.set("Cross-Origin-Resource-Policy", "cross-origin")
        next()
    },
    express.static(path.join(__dirname, "../uploads/gallery")),
)

app.use(
    "/uploads/products",
    (_req, res, next) => {
        res.set("Cross-Origin-Resource-Policy", "cross-origin")
        next()
    },
    express.static(path.join(__dirname, "../uploads/products")),
)

app.use(
    "/uploads/service-photos",
    (_req, res, next) => {
        res.set("Cross-Origin-Resource-Policy", "cross-origin")
        next()
    },
    express.static(path.join(__dirname, "../uploads/service-photos")),
)

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", version: "1.0.0" })
})

app.use("/api/auth", authLimiter, authRoutes)
app.use("/api/bookings", bookingRoutes)
app.use("/api/payments", paymentRoutes)
app.use("/api/commission-payouts", commissionPayoutRoutes)
app.use("/api/exports", exportRoutes)
app.use("/api/inventory", inventoryRoutes)
app.use("/api/expenses", expensesRoutes)
app.use("/api/orders", orderRoutes)
app.use("/api/staff", staffRoutes)
app.use("/api/queue", queueRoutes)
app.use("/api/forecast", forecastRoutes)
app.use("/api/users", usersRoutes)
app.use("/api/settings", settingsRoutes)
app.use("/api/restock", restockRoutes)
app.use("/api/gallery", galleryRoutes)
app.use("/api/service-photos", servicePhotoRoutes)
app.use("/api/services", serviceRoutes)
app.use("/api/audit", auditRoutes)
app.use("/api/analytics", analyticsRoutes)
app.use("/api/branch-days", branchDaysRoutes)

app.use(errorHandler)
