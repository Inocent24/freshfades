import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { publicWriteLimiter } from "../../middleware/rateLimiters"
import { availableSlots, create, list, setStatus } from "./bookings.controller"

const createSchema = z.object({
    branchId: z.string().min(1, "branchId is required"),
    service: z.string().min(1, "service is required"),
    barber: z.string().min(1, "barber is required"),
    customerName: z.string().min(1, "customerName is required"),
    customerPhone: z.string().optional(),
    bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "bookingDate must be YYYY-MM-DD").optional(),
    timeSlot: z.string().min(1, "timeSlot is required"),
    price: z.string().optional(),
    notes: z.string().optional(),
})

const statusSchema = z.object({
    status: z.enum(["confirmed", "in_progress", "completed", "no_show", "cancelled"]),
})

export const bookingRoutes = Router()

bookingRoutes.post("/", publicWriteLimiter, validate(createSchema), create)
bookingRoutes.get("/", requireAuth, list)
bookingRoutes.get("/available-slots", availableSlots)
bookingRoutes.patch("/:id/status", requireAuth, validate(statusSchema), setStatus)
