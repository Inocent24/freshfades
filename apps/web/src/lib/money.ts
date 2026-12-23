/** The one place prices are formatted: "MK20,000" — thousands separators, no space. */
export function formatMK(amount: number): string {
    return `MK${formatAmount(amount)}`
}

/** The number alone, for read-only amount fields (e.g. the record-payment total box). Display only — never parse it. */
export function formatAmount(amount: number): string {
    return Math.round(amount).toLocaleString("en-US")
}

/**
 * Cleans a price that was stored as text: "MK10000", "MK 10000" and "MK10,000" (also inside
 * ranges and "From " prefixes) all become "MK10,000".
 */
export function cleanPriceText(price: string): string {
    return price.replace(/MK\s*(\d+(?:,\d{3})*)/g, (_, digits: string) => formatMK(Number(digits.replace(/,/g, ""))))
}
