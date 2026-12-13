import type { ApptStatus } from "@/components/dashboard/dashboard-data"
import { cleanPriceText } from "@/lib/money"
import { api } from "@/lib/api"

/** "Today" in Africa/Blantyre (YYYY-MM-DD) — this app only serves Malawi branches, so the date picker's default/min should reflect Malawi's date regardless of the visitor's own device timezone. */
export function todayInBlantyre(): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Blantyre",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date())
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00"
    return `${get("year")}-${get("month")}-${get("day")}`
}

export async function fetchAvailableSlots(input: { branchId: string; barber: string; date: string }): Promise<string[]> {
    const params = new URLSearchParams({ branchId: input.branchId, barber: input.barber, date: input.date })
    const { slots } = await api<{ slots: string[] }>(`/bookings/available-slots?${params.toString()}`)
    return slots
}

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
    // Older bookings stored their price with thousands separators; show them like every other price.
    return bookings.map((b) => ({ ...b, price: cleanPriceText(b.price ?? "") }))
}

export async function setBookingStatusApi(id: number, status: BookingStatus): Promise<Booking> {
    const { booking } = await api<{ booking: Booking }>(`/bookings/${id}/status`, {
        method: "PATCH",
        body: { status },
    })
    return { ...booking, price: cleanPriceText(booking.price ?? "") }
}

export interface CreateBookingInput {
    branchId: string
    service: string
    barber: string
    customerName: string
    customerPhone: string
    timeSlot: string
    notes?: string
}

export async function createBookingApi(input: CreateBookingInput): Promise<Booking> {
    const { booking } = await api<{ booking: Booking }>("/bookings", { method: "POST", body: input })
    return booking
}
