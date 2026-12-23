/** "2026-12-05" -> "5 Dec 2026", for text people read (audit descriptions). */
export function formatDay(ymd: string): string {
    return new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-GB", {
        timeZone: "UTC",
        day: "numeric",
        month: "short",
        year: "numeric",
    })
}
