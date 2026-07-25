/**
 * Parses a branch's `hours` entries (e.g. "Mon – Sun: 08:00 – 20:00") and
 * checks whether the current local time falls inside the open window.
 * All current branches are open every day, so this only compares
 * time-of-day; it does not yet parse day-of-week ranges.
 */
export function isOpenNow(hours: string[], now: Date = new Date()): boolean {
    const entry = hours[hours.length - 1]
    if (!entry) return false

    const match = entry.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/)
    if (!match) return false

    const [, openH, openM, closeH, closeM] = match
    const openMinutes = Number(openH) * 60 + Number(openM)
    const closeMinutes = Number(closeH) * 60 + Number(closeM)
    const nowMinutes = now.getHours() * 60 + now.getMinutes()

    if (closeMinutes > openMinutes) {
        return nowMinutes >= openMinutes && nowMinutes < closeMinutes
    }
    // Overnight window (close time is after midnight, e.g. 09:00–01:00).
    return nowMinutes >= openMinutes || nowMinutes < closeMinutes
}
