import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { clock, getBarbers, recordClockEvent } from "./staff.controller"

const clockSchema = z.object({
    barberId: z.string().min(1, "barberId is required"),
    action: z.enum(["in", "out"]),
    branchId: z.string().min(1).optional(),
})

export const staffRoutes = Router()

staffRoutes.use(requireAuth)
staffRoutes.get("/clock", clock)
staffRoutes.post("/clock", validate(clockSchema), recordClockEvent)
staffRoutes.get("/:branchId", getBarbers)
