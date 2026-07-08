import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { getSettings, updateSettings } from "./settings.controller"

const updateSchema = z.object({
    dailyRevenueTarget: z.number().int().positive().nullable(),
})

export const settingsRoutes = Router()

settingsRoutes.use(requireAuth)
settingsRoutes.get("/:branchId", getSettings)
settingsRoutes.patch("/:branchId", requireOwner, validate(updateSchema), updateSettings)
