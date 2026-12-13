import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { optionalAuth, requireAuth } from "../../middleware/auth"
import { publicWriteLimiter } from "../../middleware/rateLimiters"
import { MALAWI_PHONE_ERROR, normalizeMalawiPhone } from "../../lib/phone"
import { BRANCH_IDS } from "../../constants/directory"
import { bookingDateError, bookingTimeError } from "../../lib/booking-date"
import { generateBranchSlots, nowInBlantyre } from "./bookings.slots"
import { availableSlots, create, list, setStatus } from "./bookings.controller"

const createSchema = z
    .object({
        branchId: z.string().refine((id) => BRANCH_IDS.includes(id), "Unknown branch"),
        // Legacy single-service shape (still sent by NewBookingModal), and the new
        // multi-service array shape (sent by the customer booking wizard). At least
        // one must be present — see the refine() below.
        service: z.string().min(1).max(100).optional(),
        services: z.array(z.string().min(1).max(100)).min(1).max(10).optional(),
        barber: z.string().min(1, "barber is required").max(100),
        customerName: z.string().min(1, "customerName is required").max(100),
        customerPhone: z.string({ error: MALAWI_PHONE_ERROR }).transform((value, ctx) => {
            const normalised = normalizeMalawiPhone(value)
            if (!normalised) {
                ctx.addIssue({ code: "custom", message: MALAWI_PHONE_ERROR })
                return z.NEVER
            }
            return normalised
        }),
        // Real calendar date within 48 hours of booking (lib/booking-date.ts); checked in superRefine below.
        bookingDate: z.string().optional(),
        timeSlot: z.string().min(1, "timeSlot is required"),
        price: z.string().optional(),
        notes: z.string().max(500).optional(),
    })
    .refine((d) => (d.services && d.services.length > 0) || !!d.service, { message: "services is required" })
    .superRefine((d, ctx) => {
        // Real date, not in the past, and starting no more than 48 hours from now (lib/booking-date.ts).
        const now = nowInBlantyre()
        const date = d.bookingDate ?? now.date
        const dateError = bookingDateError(date, now.date)
        if (dateError) {
            ctx.addIssue({ code: "custom", path: ["bookingDate"], message: dateError })
            return
        }
        if (!generateBranchSlots(d.branchId).includes(d.timeSlot)) {
            ctx.addIssue({ code: "custom", path: ["timeSlot"], message: "Please choose one of the available times." })
            return
        }
        const timeError = bookingTimeError(date, d.timeSlot, now)
        if (timeError) ctx.addIssue({ code: "custom", path: ["timeSlot"], message: timeError })
    })

const statusSchema = z.object({
    status: z.enum(["confirmed", "in_progress", "completed", "no_show", "cancelled"]),
})

export const bookingRoutes = Router()

bookingRoutes.post("/", publicWriteLimiter, optionalAuth, validate(createSchema), create)
bookingRoutes.get("/", requireAuth, list)
bookingRoutes.get("/available-slots", availableSlots)
bookingRoutes.patch("/:id/status", requireAuth, validate(statusSchema), setStatus)
