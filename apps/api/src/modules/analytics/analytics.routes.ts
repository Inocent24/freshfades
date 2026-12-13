import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { analyticsLimiter } from "../../middleware/rateLimiters"
import { errorsHandler, funnelHandler, logEventHandler, summaryHandler } from "./analytics.controller"

// Exactly what the web app sends (apps/web/src/lib/use-analytics.ts); keep in step with the taxonomy in analytics.service.ts.
export const EVENT_TYPES = [
    "page_view",
    "booking_started",
    "booking_branch_completed",
    "booking_service_completed",
    "booking_barber_completed",
    "booking_time_completed",
    "booking_details_completed",
    "booking_completed",
    "feature_usage",
    "error",
] as const

const MAX_EVENT_DATA_BYTES = 4096

const logEventSchema = z.object({
    userId: z.string().min(1).max(100).nullable().optional(),
    eventType: z.enum(EVENT_TYPES),
    eventData: z
        .unknown()
        .optional()
        .refine((value) => value === undefined || Buffer.byteLength(JSON.stringify(value) ?? "") <= MAX_EVENT_DATA_BYTES, {
            message: "eventData is too large",
        }),
})

export const analyticsRoutes = Router()

analyticsRoutes.post("/log", analyticsLimiter, validate(logEventSchema), logEventHandler)
analyticsRoutes.get("/summary", requireAuth, requireOwner, summaryHandler)
analyticsRoutes.get("/funnel", requireAuth, requireOwner, funnelHandler)
analyticsRoutes.get("/errors", requireAuth, requireOwner, errorsHandler)
