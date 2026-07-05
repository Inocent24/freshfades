import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import {
    createBooking,
    findBookingById,
    listBookings,
    updateBookingStatus,
    type BookingStatus,
    type CreateBookingInput,
} from "./bookings.service"

/** Public — the customer booking wizard posts here. */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const booking = await createBooking(req.body as CreateBookingInput)
        res.status(201).json({ booking })
    } catch (error) {
        next(error)
    }
}

/** Staff — managers see their branch only; owners see all (optional ?branchId= and ?date=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        const date = typeof req.query.date === "string" ? req.query.date : undefined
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
        next(error)
    }
}
