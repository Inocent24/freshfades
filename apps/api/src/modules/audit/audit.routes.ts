import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { create, list } from "./audit.controller"

export const AUDIT_ACTIONS = [
    "payment_recorded",
    "product_sale_recorded",
    "payment_deleted",
    "inventory_updated",
    "clock_in",
    "clock_out",
    "walkin_added",
    "walkin_seated",
    "walkin_removed",
    "booking_created",
    "inventory_low",
    "shift_opened",
    "shift_closed",
    "shop_closed",
] as const

const createSchema = z.object({
    branchId: z.string().min(1).optional(),
    action: z.enum(AUDIT_ACTIONS),
    description: z.string().min(1).max(500),
})

export const auditRoutes = Router()

auditRoutes.use(requireAuth)
auditRoutes.get("/", list)
auditRoutes.post("/", validate(createSchema), create)
