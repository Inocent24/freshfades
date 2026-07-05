import { BRANCHES } from "@/constants/branches"

// Payments are recorded by branch staff after service is rendered (customers pay
// via Mpamba, Airtel Money, bank transfer, or cash to the owner's account).
// Stored in localStorage per branch until a real backend exists.

export const PAYMENT_METHODS = ["Mpamba", "Airtel Money", "Bank Transfer", "Cash"] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

/** Reference-number field label per method; null = no reference (cash). */
export const METHOD_REF_LABEL: Record<PaymentMethod, string | null> = {
    Mpamba: "Mpamba Ref",
    "Airtel Money": "Airtel Ref",
    "Bank Transfer": "Bank Ref",
    Cash: null,
}

export type PaymentType = "service" | "product"

export interface Payment {
    id: string
    branchId: string
    type: PaymentType
    customer: string
    /** Service rendered, or product name for product sales. */
    service: string
    /** Empty for product sales. */
    barber: string
    amount: number
    /** Product sales only. */
    quantity?: number
    unitPrice?: number
    method: PaymentMethod
    reference: string
    notes: string
    /** ISO datetime, captured at submission. */
    timestamp: string
}

const storageKey = (branchId: string) => `ff_payments_${branchId}`

export function loadPayments(branchId: string): Payment[] {
    try {
        const saved = localStorage.getItem(storageKey(branchId))
        if (saved) {
            // Entries recorded before product sales existed have no type field.
            const parsed = JSON.parse(saved) as (Omit<Payment, "type"> & { type?: PaymentType })[]
            return parsed.map((payment) => ({ ...payment, type: payment.type ?? "service" }))
        }
    } catch {
        // corrupt data — start fresh
    }
    return []
}

export function savePayments(branchId: string, payments: Payment[]) {
    localStorage.setItem(storageKey(branchId), JSON.stringify(payments))
}

/** All branches' payments, for the owner dashboard. */
export function loadAllPayments(): Payment[] {
    return BRANCHES.flatMap((branch) => loadPayments(branch.id))
}

export function sumAmount(payments: Payment[]): number {
    return payments.reduce((sum, payment) => sum + payment.amount, 0)
}

export function isToday(iso: string): boolean {
    const date = new Date(iso)
    const now = new Date()
    return date.toDateString() === now.toDateString()
}

/** Calendar week starting Monday. */
export function isThisWeek(iso: string): boolean {
    const now = new Date()
    const monday = new Date(now)
    monday.setHours(0, 0, 0, 0)
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
    return new Date(iso) >= monday
}

export function isThisMonth(iso: string): boolean {
    const date = new Date(iso)
    const now = new Date()
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
}

/** First numeric value in a display price ("MK10,000 – MK20,000" → 10000); null if none. */
export function priceToAmount(price: string): number | null {
    const match = price.match(/[\d][\d,]*/)
    return match ? parseInt(match[0].replace(/,/g, ""), 10) : null
}
