import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { create, voidOne } from "./commission-payouts.controller"

const createSchema = z.object({
    barberId: z.string().min(1).max(100),
    weekStart: z.string().min(1).max(20),
    branchId: z.string().min(1).max(100).optional(),
    // What the staff member saw on screen; the server refuses if the commission has since changed.
    expectedAmount: z.number().int().positive(),
})

export const commissionPayoutRoutes = Router()

commissionPayoutRoutes.use(requireAuth)
commissionPayoutRoutes.post("/", validate(createSchema), create)
commissionPayoutRoutes.post("/:id/void", voidOne)
