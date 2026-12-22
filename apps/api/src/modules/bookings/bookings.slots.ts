import { BRANCH_HOURS } from "../../constants/branch-hours"

export const SESSION_MINUTES = 30

function toMinutes(time: string): number {
    const [h, m] = time.split(":").map(Number)
    return h * 60 + m
}

function toHHMM(minutes: number): string {
    const h = Math.floor(minutes / 60).toString().padStart(2, "0")
    const m = (minutes % 60).toString().padStart(2, "0")
    return `${h}:${m}`
}

/** All 30-min "HH:MM" slots for a branch, from open to (close - 30min) inclusive. Empty array for an unknown branch id. */
export function generateBranchSlots(branchId: string): string[] {
    const hours = BRANCH_HOURS[branchId]
    if (!hours) return []

    const openMin = toMinutes(hours.open)
    const closeMin = toMinutes(hours.close)
    const slots: string[] = []
    for (let t = openMin; t + SESSION_MINUTES <= closeMin; t += SESSION_MINUTES) {
        slots.push(toHHMM(t))
    }
    return slots
}

/**
 * Current date/time in Africa/Blantyre (Malawi, UTC+2, no DST) — computed
 * explicitly via Intl so this is correct regardless of the server machine's
 * own system timezone. Never use `new Date().getHours()` etc. for this app's
 * "is this slot in the past" logic.
 */
export function nowInBlantyre(): { date: string; time: string } {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Blantyre",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(new Date())
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00"
    return {
        date: `${get("year")}-${get("month")}-${get("day")}`,
        time: `${get("hour")}:${get("minute")}`,
    }
}
