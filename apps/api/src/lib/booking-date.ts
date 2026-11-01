/** Booking-date rules, shared word for word by the API and the web app (keep both copies identical). */

export const MAX_BOOKING_DAYS_AHEAD = 90

/** True only for a real calendar date written YYYY-MM-DD ("2026-02-30" and "20255-01-01" are false). */
export function isRealDate(value: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    if (!match) return false
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
    const date = new Date(Date.UTC(year, month - 1, day))
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** "2026-11-01" + 90 days -> "2027-01-30" (calendar arithmetic, no time zones involved). */
export function addDays(ymd: string, days: number): string {
    const [year, month, day] = ymd.split("-").map(Number)
    return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

/** Why a booking date can't be used, or null when it's fine. `today` is today's date in Blantyre. */
export function bookingDateError(date: string, today: string): string | null {
    if (!isRealDate(date)) return "Please choose a real date."
    if (date < today) return "That date has already passed. Please choose today or a later date."
    if (date > addDays(today, MAX_BOOKING_DAYS_AHEAD)) {
        return `Bookings open up to ${MAX_BOOKING_DAYS_AHEAD} days ahead. Please choose an earlier date.`
    }
    return null
}
