import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { create, list } from "./audit.controller"

// Only actions the web app posts itself. The server writes the rest (payment_deleted, booking_created,
// shift_opened/closed, shop_closed, commission_*) from its own handlers, so clients can't forge them.
export const AUDIT_ACTIONS = [
    "payment_recorded",
    "product_sale_recorded",
    "inventory_updated",
    "clock_in",
    "clock_out",
    "walkin_added",
    "walkin_seated",
    "walkin_removed",
    "inventory_low",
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
