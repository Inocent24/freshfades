import { ApiError } from "../middleware/errorHandler"

// Pay-week and period maths for the commission report. Everything works on the
// Africa/Blantyre calendar date using UTC Date objects, so the host time zone
// never matters.

export const COMMISSION_PERIODS = ["today", "this_week", "last_week", "this_month", "custom"] as const
export type CommissionPeriod = (typeof COMMISSION_PERIODS)[number]

export interface ResolvedPeriod {
    period: CommissionPeriod
    /** Inclusive, YYYY-MM-DD (Blantyre calendar dates). */
    from: string
    to: string
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 24 * 60 * 60 * 1000

const blantyreFormat = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Blantyre",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
})

/** The Blantyre calendar date (YYYY-MM-DD) of an instant. */
export function blantyreDate(now: Date): string {
    return blantyreFormat.format(now)
}

function parseDate(value: string): Date {
    return new Date(`${value}T00:00:00Z`)
}

function formatDate(date: Date): string {
    return date.toISOString().slice(0, 10)
}

function addDays(date: Date, days: number): Date {
    return new Date(date.getTime() + days * DAY_MS)
}

function isRealDate(value: string): boolean {
    return DATE_RE.test(value) && formatDate(parseDate(value)) === value
}

/** Monday of the week containing the date (UTC day 0 = Sunday). */
function mondayOf(date: Date): Date {
    const offset = (date.getUTCDay() + 6) % 7
    return addDays(date, -offset)
}

/** A Blantyre Monday opens a new pay week; its first thing to look at is the week just closed. */
export function defaultCommissionPeriod(now: Date): CommissionPeriod {
    return parseDate(blantyreDate(now)).getUTCDay() === 1 ? "last_week" : "this_week"
}

export function resolveCommissionPeriod(
    query: { period?: unknown; from?: unknown; to?: unknown },
    now: Date = new Date(),
): ResolvedPeriod {
    const { period: rawPeriod, from, to } = query
    const hasRange = (from !== undefined && from !== "") || (to !== undefined && to !== "")

    let period: CommissionPeriod
    if (rawPeriod === undefined || rawPeriod === "") {
        period = defaultCommissionPeriod(now)
    } else if (typeof rawPeriod === "string" && (COMMISSION_PERIODS as readonly string[]).includes(rawPeriod)) {
        period = rawPeriod as CommissionPeriod
    } else {
        throw new ApiError(400, "Invalid period")
    }

    if (period === "custom") {
        if (typeof from !== "string" || typeof to !== "string" || !from || !to) {
            throw new ApiError(400, "from and to are required for a custom period")
        }
        if (!isRealDate(from) || !isRealDate(to)) throw new ApiError(400, "from/to must be valid YYYY-MM-DD dates")
        if (from > to) throw new ApiError(400, "from must not be after to")
        return { period, from, to }
    }
    if (hasRange) throw new ApiError(400, "from/to are only allowed with a custom period")

    const today = parseDate(blantyreDate(now))
    switch (period) {
        case "today":
            return { period, from: formatDate(today), to: formatDate(today) }
        case "this_week": {
            const monday = mondayOf(today)
            return { period, from: formatDate(monday), to: formatDate(addDays(monday, 6)) }
        }
        case "last_week": {
            const monday = addDays(mondayOf(today), -7)
            return { period, from: formatDate(monday), to: formatDate(addDays(monday, 6)) }
        }
        default: {
            const first = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
            const last = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0))
            return { period, from: formatDate(first), to: formatDate(last) }
        }
    }
}
