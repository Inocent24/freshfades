import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { create, list } from "./shift-reports.controller"

const text = z.string().trim().max(2000).optional()

const createSchema = z.object({
    issues: text,
    inventoryRequests: text,
    notes: text,
})

export const shiftReportRoutes = Router()

shiftReportRoutes.use(requireAuth)
shiftReportRoutes.post("/", validate(createSchema), create)
shiftReportRoutes.get("/", list)
