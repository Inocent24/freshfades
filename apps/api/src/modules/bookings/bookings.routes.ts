import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { publicWriteLimiter } from "../../middleware/rateLimiters"
import { MALAWI_PHONE_ERROR, normalizeMalawiPhone } from "../../lib/phone"
import { BRANCH_IDS } from "../../constants/directory"
import { bookingDateError } from "../../lib/booking-date"
import { nowInBlantyre } from "./bookings.slots"
import { availableSlots, create, list, setStatus } from "./bookings.controller"

const createSchema = z
    .object({
        branchId: z.string().refine((id) => BRANCH_IDS.includes(id), "Unknown branch"),
        // Legacy single-service shape (still sent by NewBookingModal), and the new
        // multi-service array shape (sent by the customer booking wizard). At least
        // one must be present — see the refine() below.
        service: z.string().min(1).optional(),
        services: z.array(z.string().min(1)).min(1).optional(),
        barber: z.string().min(1, "barber is required"),
        customerName: z.string().min(1, "customerName is required"),
        customerPhone: z.string({ error: MALAWI_PHONE_ERROR }).transform((value, ctx) => {
            const normalised = normalizeMalawiPhone(value)
            if (!normalised) {
                ctx.addIssue({ code: "custom", message: MALAWI_PHONE_ERROR })
                return z.NEVER
            }
            return normalised
        }),
        // Real calendar date, today or up to 90 days ahead (lib/booking-date.ts); checked in superRefine below.
        bookingDate: z.string().optional(),
        timeSlot: z.string().min(1, "timeSlot is required"),
        price: z.string().optional(),
        notes: z.string().optional(),
    })
    .refine((d) => (d.services && d.services.length > 0) || !!d.service, { message: "services is required" })
    .superRefine((d, ctx) => {
        const { date: today, time: nowTime } = nowInBlantyre()
        const date = d.bookingDate ?? today
        const dateError = bookingDateError(date, today)
        if (dateError) {
            ctx.addIssue({ code: "custom", path: ["bookingDate"], message: dateError })
            return
        }
        // Slots are "HH:MM", so string order is time order: a time that has passed today can't be booked.
        if (date === today && d.timeSlot <= nowTime) {
            ctx.addIssue({ code: "custom", path: ["timeSlot"], message: "That time has already passed. Please choose a later time." })
        }
    })

const statusSchema = z.object({
    status: z.enum(["confirmed", "in_progress", "completed", "no_show", "cancelled"]),
})

export const bookingRoutes = Router()

bookingRoutes.post("/", publicWriteLimiter, validate(createSchema), create)
bookingRoutes.get("/", requireAuth, list)
bookingRoutes.get("/available-slots", availableSlots)
bookingRoutes.patch("/:id/status", requireAuth, validate(statusSchema), setStatus)
