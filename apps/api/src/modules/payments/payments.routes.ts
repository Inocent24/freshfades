import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { breakdown, commissions, commissionsReport, create, deletePreview, list, remove, summary } from "./payments.controller"

/** Upper bound for a staff-entered price on a ranged or quoted service, in MK. */
export const MAX_SERVICE_PRICE = 1_000_000

const baseFields = {
    branchId: z.string().min(1).optional(),
    // Optional: staff may record a payment without asking the customer's name.
    customerName: z.string().trim().max(100).default(""),
    method: z.enum(["mpamba", "airtel", "bank", "cash"]),
    referenceNumber: z.string().max(100).optional(),
    notes: z.string().max(500).optional(),
}

const createSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("service"),
        services: z.array(z.string().min(1)).min(1, "At least one service is required").optional(),
        // Legacy: names joined with " + ". Used only when `services` is absent.
        serviceName: z.string().min(1, "serviceName is required").optional(),
        barberId: z.string().min(1, "barberId is required"),
        // Only used for ranged or quoted services; fixed services are priced from the list.
        servicePrice: z.number().int().positive().max(MAX_SERVICE_PRICE).optional(),
        // Ignored: the server prices service payments from the services table.
        totalAmount: z.number().optional(),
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
