export const MALAWI_PHONE_ERROR = "Please enter a valid Malawi number: +265 followed by 9 digits (e.g. +265 999 123 456)."

/**
 * Exactly 9 digits once spaces, dashes, dots, brackets and a leading +265 / 00265 / 0 are removed.
 * "+265 999-123 456", "00265999123456", "0999 123 456" and "999123456" all -> "+265999123456";
 * anything else -> null.
 */
export function normalizeMalawiPhone(raw: string): string | null {
    const compact = raw.trim().replace(/[\s\-().]/g, "")
    const match = /^(?:\+265|00265|0)?([1-9]\d{8})$/.exec(compact)
    return match ? `+265${match[1]}` : null
}
