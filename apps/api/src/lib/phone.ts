export const MALAWI_PHONE_ERROR = "Please enter a valid Malawi number starting with +265 or 00265 (e.g. +265 999 123 456)."

/** "+265 999-123 456" / "00265999123456" -> "+265999123456"; null when not a valid Malawi number. */
export function normalizeMalawiPhone(raw: string): string | null {
    const compact = raw.trim().replace(/[\s\-().]/g, "")
    const match = /^(?:\+265|00265)(\d{7,9})$/.exec(compact)
    return match ? `+265${match[1]}` : null
}
