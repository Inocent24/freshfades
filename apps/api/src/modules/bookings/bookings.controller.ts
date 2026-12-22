import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { resolveStrictListBranch } from "../../lib/scope"
import { bookingDateError, isRealDate } from "../../lib/booking-date"
import { nowInBlantyre } from "./bookings.slots"
import { createAuditEntry } from "../audit/audit.service"
import {
    BarberBranchMismatchError,
    BarberForbiddenError,
    NoBarbersError,
    PhoneBookingLimitError,
    PhoneDayBookingLimitError,
    ShopClosedError,
    SlotFullError,
    UnknownServiceError,
    createBooking,
    findBookingById,
    getAvailableSlots,
    listBookings,
    updateBookingStatus,
    type BookingStatus,
    type CreateBookingInput,
} from "./bookings.service"

/** True when the error is a Postgres unique-violation (duplicate branch/barber/date/time). */
function isUniqueViolation(error: unknown): boolean {
    return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505"
}

/**
 * Public — the customer booking wizard posts here. A signed-in manager (optionalAuth)
 * may only book their own branch; owners and anonymous customers may book anywhere.
 */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        // Accepts both the new `services: string[]` shape and the legacy single
        // `service: string` shape (still sent by NewBookingModal) — normalize to an array.
        const body = req.body as Omit<CreateBookingInput, "services"> & { services?: string[]; service?: string }
        if (req.user?.role === "manager" && body.branchId !== req.user.branchId) {
            throw new ApiError(403, "Cannot access another branch")
        }
        const services = body.services ?? [body.service!]
        const booking = await createBooking({ ...body, services, enforcePhoneLimit: !req.user })
        // Bookings arrive unauthenticated, so the audit entry is written
        // server-side rather than trusting a client POST to /api/audit.
        void createAuditEntry({
            branchId: booking.branchId,
            actor: "public",
            action: "booking_created",
            description: `${booking.customerName} · ${booking.service} · ${booking.barber} · ${booking.timeSlot}`,
        }).catch(() => {})
        res.status(201).json({ booking })
    } catch (error) {
        if (error instanceof BarberForbiddenError) {
            next(new ApiError(403, error.message))
            return
        }
        if (
            error instanceof PhoneBookingLimitError ||
            error instanceof PhoneDayBookingLimitError ||
            error instanceof ShopClosedError ||
            error instanceof NoBarbersError
        ) {
            next(new ApiError(409, error.message))
            return
        }
        if (error instanceof BarberBranchMismatchError || error instanceof UnknownServiceError) {
            next(new ApiError(400, error.message))
            return
        }
        next(
            error instanceof SlotFullError || isUniqueViolation(error)
                ? new ApiError(409, "This time slot is no longer available — please choose another.")
                : error,
        )
    }
}

/** Staff — managers see their branch only; owners see all (optional ?branchId= and ?date=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = resolveStrictListBranch(req, req.query.branchId)
        const date = typeof req.query.date === "string" ? req.query.date : undefined
        if (date && !isRealDate(date)) throw new ApiError(400, "date must be YYYY-MM-DD")
        res.json({ bookings: await listBookings({ branchId, date }) })
    } catch (error) {
        next(error)
    }
}

/** Staff — managers may only update bookings at their own branch. */
export async function setStatus(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid booking id")

        const existing = await findBookingById(id)
        if (!existing) throw new ApiError(404, "Booking not found")

        const user = req.user!
        if (user.role === "manager" && existing.branchId !== user.branchId) {
            throw new ApiError(403, "Cannot update bookings for another branch")
        }

        const { status } = req.body as { status: BookingStatus }
        res.json({ booking: await updateBookingStatus(id, status) })
    } catch (error) {
        if (error instanceof NoBarbersError) {
            next(new ApiError(409, error.message))
            return
        }
        next(
            error instanceof SlotFullError || isUniqueViolation(error)
                ? new ApiError(409, "This time slot has been taken by another booking.")
                : error,
        )
    }
}

/** Public — the booking wizard calls this live as the customer picks branch/barber/date. */
export async function availableSlots(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = typeof req.query.branchId === "string" ? req.query.branchId : ""
        const barber = typeof req.query.barber === "string" ? req.query.barber : ""
        const date = typeof req.query.date === "string" ? req.query.date : ""
        if (!branchId || !barber || !date) {
            throw new ApiError(400, "branchId, barber, and date are required")
        }
        // Same rules as creating a booking: a real date, today or up to 90 days ahead.
        const dateError = bookingDateError(date, nowInBlantyre().date)
        if (dateError) throw new ApiError(400, dateError)
        res.json({ slots: await getAvailableSlots({ branchId, barber, date }) })
    } catch (error) {
        next(error)
    }
}
