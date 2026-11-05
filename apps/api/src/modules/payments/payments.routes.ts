import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { breakdown, commissions, commissionsReport, create, deletePreview, list, remove, summary } from "./payments.controller"

const baseFields = {
    branchId: z.string().min(1).optional(),
    customerName: z.string().min(1, "customerName is required"),
    method: z.enum(["mpamba", "airtel", "bank", "cash"]),
    referenceNumber: z.string().optional(),
    notes: z.string().optional(),
}

const createSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("service"),
        serviceName: z.string().min(1, "serviceName is required"),
        barberId: z.string().min(1, "barberId is required"),
        totalAmount: z.number().int().positive("totalAmount must be a positive integer"),
        ...baseFields,
    }),
    z.object({
        type: z.literal("product"),
        productName: z.string().min(1, "productName is required"),
        quantity: z.number().int().min(1, "quantity must be at least 1"),
        // Accepted for older clients but ignored: the server prices the sale from inventory.
        unitPrice: z.number().int().nonnegative().optional(),
        totalAmount: z.number().int().positive().optional(),
        ...baseFields,
    }),
])

export const paymentRoutes = Router()

paymentRoutes.use(requireAuth)
paymentRoutes.post("/", validate(createSchema), create)
paymentRoutes.get("/", list)
paymentRoutes.get("/summary", summary)
paymentRoutes.get("/commissions", commissions)
paymentRoutes.get("/commissions/report", commissionsReport)
paymentRoutes.get("/revenue-breakdown", breakdown)
paymentRoutes.get("/:id/delete-preview", deletePreview)
paymentRoutes.delete("/:id", remove)
