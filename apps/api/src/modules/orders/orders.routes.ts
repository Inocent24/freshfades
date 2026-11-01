import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { list, setStatus } from "./orders.controller"

const statusSchema = z.object({
    status: z.enum(["pending", "ready", "collected", "cancelled"]),
})

export const orderRoutes = Router()

// No public POST: the shop is showcase-only (2026-11-01). Staff can still list and update past orders.
orderRoutes.get("/", requireAuth, list)
orderRoutes.patch("/:id/status", requireAuth, validate(statusSchema), setStatus)
