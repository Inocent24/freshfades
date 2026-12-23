/** How MK amounts are written into text: "MK20,000" (same style as the web app). */
export function formatMK(amount: number): string {
    return `MK${Math.round(amount).toLocaleString("en-US")}`
}

/** Older bookings stored the price as "MK10000" or "MK 10,000"; show every one as "MK10,000". */
export function cleanPriceText(price: string): string {
    return price.replace(/MK\s*(\d+(?:,\d{3})*)/g, (_, digits: string) => formatMK(Number(digits.replace(/,/g, ""))))
}
