import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { publicWriteLimiter } from "../../middleware/rateLimiters"
import { BRANCH_IDS } from "../../constants/directory"
import { create, list, setStatus } from "./orders.controller"

const createSchema = z.object({
    branchId: z.string().refine((id) => BRANCH_IDS.includes(id), "Unknown branch"),
    customerName: z.string().min(1, "customerName is required"),
    customerPhone: z.string().min(1, "customerPhone is required"),
    items: z
        .array(
            z.object({
                name: z.string().min(1),
                quantity: z.number().int().min(1),
            }),
        )
        .min(1, "At least one item is required"),
    collectionTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "collectionTime must be a valid datetime"),
    notes: z.string().optional(),
})

const statusSchema = z.object({
    status: z.enum(["pending", "ready", "collected", "cancelled"]),
})

export const orderRoutes = Router()

orderRoutes.post("/", publicWriteLimiter, validate(createSchema), create)
orderRoutes.get("/", requireAuth, list)
orderRoutes.patch("/:id/status", requireAuth, validate(statusSchema), setStatus)
