/**
 * The one place dates are written for people: en-GB, no leading zero on the day. A plain
 * YYYY-MM-DD is a calendar date (read as UTC, so it can't shift); anything else is an
 * instant, shown on the shop's clock (Africa/Blantyre).
 */
function format(value: string | Date, options: Intl.DateTimeFormatOptions): string {
    const plain = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    return new Date(value).toLocaleString("en-GB", { ...options, timeZone: plain ? "UTC" : "Africa/Blantyre" })
}

const time = (value: string | Date) => format(value, { hour: "2-digit", minute: "2-digit" })

/** "5 Dec" */
export const formatDayMonth = (value: string | Date) => format(value, { day: "numeric", month: "short" })

/** "5 Dec 2026" */
export const formatDate = (value: string | Date) => format(value, { day: "numeric", month: "short", year: "numeric" })

/** "Mon 5 Dec" */
export const formatWeekdayDayMonth = (value: string | Date) => `${format(value, { weekday: "short" })} ${formatDayMonth(value)}`

/** "Mon 5 Dec 2026" */
export const formatWeekdayDate = (value: string | Date) => `${format(value, { weekday: "short" })} ${formatDate(value)}`

/** "5 Dec, 14:30" */
export const formatDayMonthTime = (value: string | Date) => `${formatDayMonth(value)}, ${time(value)}`

/** "5 Dec 2026, 14:30" */
export const formatDateTime = (value: string | Date) => `${formatDate(value)}, ${time(value)}`
