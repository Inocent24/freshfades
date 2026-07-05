import { BRANCHES } from "@/constants/branches"
import { BARBERS } from "@/constants/barbers"
import { api } from "@/lib/api"

// Payments are recorded by branch staff after service is rendered (customers pay
// via Mpamba, Airtel Money, bank transfer, or cash to the owner's account).
// Source of truth is the API's payments table; localStorage keeps a per-branch
// mirror so views not yet wired to the API keep working.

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

// ── API integration ─────────────────────────────────────────────────

export type ApiPaymentMethod = "mpamba" | "airtel" | "bank" | "cash"

const METHOD_TO_API: Record<PaymentMethod, ApiPaymentMethod> = {
    Mpamba: "mpamba",
    "Airtel Money": "airtel",
    "Bank Transfer": "bank",
    Cash: "cash",
}

export const METHOD_FROM_API: Record<ApiPaymentMethod, PaymentMethod> = {
    mpamba: "Mpamba",
    airtel: "Airtel Money",
    bank: "Bank Transfer",
    cash: "Cash",
}

interface ApiPayment {
    id: number
    branchId: string
    cashier: string
    customerName: string
    type: PaymentType
    serviceName: string | null
    productName: string | null
    barberId: string | null
    quantity: number | null
    unitPrice: number | null
    totalAmount: number
    method: ApiPaymentMethod
    referenceNumber: string | null
    notes: string | null
    createdAt: string
}

function fromApiPayment(payment: ApiPayment): Payment {
    const barberName = payment.barberId
        ? (BARBERS.find((barber) => barber.id === payment.barberId)?.name ?? payment.barberId)
        : ""
    return {
        id: String(payment.id),
        branchId: payment.branchId,
        type: payment.type,
        customer: payment.customerName,
        service: (payment.type === "service" ? payment.serviceName : payment.productName) ?? "",
        barber: payment.type === "service" ? barberName : "",
        amount: payment.totalAmount,
        quantity: payment.quantity ?? undefined,
        unitPrice: payment.unitPrice ?? undefined,
        method: METHOD_FROM_API[payment.method],
        reference: payment.referenceNumber ?? "",
        notes: payment.notes ?? "",
        timestamp: payment.createdAt,
    }
}

/** The signed-in manager's branch payments (the API scopes by the JWT). */
export async function fetchBranchPayments(): Promise<Payment[]> {
    const { payments } = await api<{ payments: ApiPayment[] }>("/payments")
    return payments.map(fromApiPayment)
}

export async function recordPaymentApi(input: Omit<Payment, "id" | "timestamp">): Promise<Payment> {
    const shared = {
        customerName: input.customer,
        method: METHOD_TO_API[input.method],
        referenceNumber: input.reference || undefined,
        notes: input.notes || undefined,
        totalAmount: input.amount,
    }
    const body =
        input.type === "service"
            ? {
                  ...shared,
                  type: "service",
                  serviceName: input.service,
                  barberId: BARBERS.find((barber) => barber.name === input.barber)?.id ?? input.barber,
              }
            : {
                  ...shared,
                  type: "product",
                  productName: input.service,
                  quantity: input.quantity ?? 1,
                  unitPrice: input.unitPrice ?? input.amount,
              }
    const { payment } = await api<{ payment: ApiPayment }>("/payments", { method: "POST", body })
    return fromApiPayment(payment)
}

export async function deletePaymentApi(id: string): Promise<void> {
    await api(`/payments/${id}`, { method: "DELETE" })
}

// ── Summary (owner Revenue view) ────────────────────────────────────

export interface MethodSummary {
    amount: number
    count: number
}

export interface BranchPaymentSummary {
    branchId: string
    today: number
    week: number
    month: number
    countMonth: number
    product: { today: number; week: number; month: number }
    methods: Record<ApiPaymentMethod, MethodSummary>
}

export interface PaymentSummaryResponse {
    branches: BranchPaymentSummary[]
    totals: Omit<BranchPaymentSummary, "branchId">
}

export function fetchPaymentSummary(): Promise<PaymentSummaryResponse> {
    return api<PaymentSummaryResponse>("/payments/summary")
}
