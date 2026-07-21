import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { analyticsLimiter } from "../../middleware/rateLimiters"
import { errorsHandler, funnelHandler, logEventHandler, summaryHandler } from "./analytics.controller"

const logEventSchema = z.object({
    userId: z.string().min(1).max(100).nullable().optional(),
    eventType: z.string().min(1).max(50),
    eventData: z.unknown().optional(),
})

export const analyticsRoutes = Router()

analyticsRoutes.post("/log", analyticsLimiter, validate(logEventSchema), logEventHandler)
analyticsRoutes.get("/summary", requireAuth, requireOwner, summaryHandler)
analyticsRoutes.get("/funnel", requireAuth, requireOwner, funnelHandler)
analyticsRoutes.get("/errors", requireAuth, requireOwner, errorsHandler)
