import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { create, list, review } from "./restock.controller"

const createSchema = z.object({
    productName: z.string().min(1, "productName is required"),
    requestedQuantity: z.number().int().min(1, "requestedQuantity must be at least 1"),
    reason: z.string().optional(),
})

const reviewSchema = z.object({
    status: z.enum(["approved", "rejected"]),
    reviewNote: z.string().optional(),
})

export const restockRoutes = Router()

restockRoutes.use(requireAuth)
restockRoutes.post("/", validate(createSchema), create)
restockRoutes.get("/", list)
restockRoutes.patch("/:id", requireOwner, validate(reviewSchema), review)
