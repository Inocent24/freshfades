import type { ApptStatus } from "@/components/dashboard/dashboard-data"
import { api } from "@/lib/api"

// Appointments are created by the public booking wizard and managed by staff.
// Source of truth is the API's bookings table.

export type BookingStatus = "confirmed" | "in_progress" | "completed" | "no_show" | "cancelled"

export interface Booking {
    id: number
    branchId: string
    service: string
    barber: string
    customerName: string
    customerPhone: string
    bookingDate: string
    timeSlot: string
    price: string
    status: BookingStatus
    createdAt: string
    notes: string | null
}

/** Status display mapping shared by the manager and owner appointments views. */
export const BOOKING_STATUS_LABEL: Record<BookingStatus, ApptStatus> = {
    confirmed: "CONFIRMED",
    in_progress: "IN PROGRESS",
    completed: "COMPLETED",
    no_show: "NO-SHOW",
    cancelled: "CANCELLED",
}

/** Bookings for the signed-in user (manager scoped server-side; owner gets all branches). */
export async function fetchBookings(date?: string): Promise<Booking[]> {
    const query = date ? `?date=${date}` : ""
    const { bookings } = await api<{ bookings: Booking[] }>(`/bookings${query}`)
    return bookings
}

export async function setBookingStatusApi(id: number, status: BookingStatus): Promise<Booking> {
    const { booking } = await api<{ booking: Booking }>(`/bookings/${id}/status`, {
        method: "PATCH",
        body: { status },
    })
    return booking
}

export interface CreateBookingInput {
    branchId: string
    service: string
    barber: string
    customerName: string
    customerPhone?: string
    timeSlot: string
    notes?: string
}

export async function createBookingApi(input: CreateBookingInput): Promise<Booking> {
    const { booking } = await api<{ booking: Booking }>("/bookings", { method: "POST", body: input })
    return booking
}
