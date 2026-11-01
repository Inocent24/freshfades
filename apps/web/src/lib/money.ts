/** The one place prices are formatted: "MK20000" — no thousands separator, no space. */
export function formatMK(amount: number): string {
    return `MK${Math.round(amount)}`
}

/** Plain number for read-only amount fields (e.g. the record-payment total box). */
export function formatAmount(amount: number): string {
    return String(Math.round(amount))
}

/**
 * Cleans a price that was stored as text (older bookings keep thousands separators):
 * "MK10,000", "MK 12,000" and "From MK25,000" become "MK10000", "MK12000" and "From MK25000".
 */
export function cleanPriceText(price: string): string {
    return price.replace(/MK\s+(?=\d)/g, "MK").replace(/(\d),(?=\d{3}\b)/g, "$1")
}
