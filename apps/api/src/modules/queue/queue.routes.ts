import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { create, list, publicSummary, remove, seat } from "./queue.controller"

const createSchema = z.object({
    customer: z.string().max(100).optional(),
    service: z.string().min(1, "service is required").max(100),
    barberId: z.string().min(1, "barberId is required").max(100),
    branchId: z.string().min(1).optional(),
})

export const queueRoutes = Router()

// Public waiting-count summary — must be registered before the auth gate below.
queueRoutes.get("/summary", publicSummary)

queueRoutes.use(requireAuth)
queueRoutes.get("/", list)
queueRoutes.post("/", validate(createSchema), create)
queueRoutes.post("/:id/seat", seat)
queueRoutes.delete("/:id", remove)
