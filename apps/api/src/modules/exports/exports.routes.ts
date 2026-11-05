import { Router } from "express"
import { requireAuth } from "../../middleware/auth"
import { appointmentsCsv, commissionsCsv, inventoryCsv, revenueCsv, summary } from "./exports.controller"

export const exportRoutes = Router()

exportRoutes.use(requireAuth)
exportRoutes.get("/summary", summary)
exportRoutes.get("/revenue", revenueCsv)
exportRoutes.get("/appointments", appointmentsCsv)
exportRoutes.get("/inventory", inventoryCsv)
exportRoutes.get("/commissions", commissionsCsv)
