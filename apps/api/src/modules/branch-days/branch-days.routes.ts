import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { getTodayStatus, setTodayStatus } from "./branch-days.controller"

const updateSchema = z.object({
    status: z.enum(["open", "closed"]),
    shiftEnded: z.boolean().optional(),
})

export const branchDaysRoutes = Router()

branchDaysRoutes.use(requireAuth)
branchDaysRoutes.get("/:branchId/today", getTodayStatus)
branchDaysRoutes.post("/:branchId/today", validate(updateSchema), setTodayStatus)
