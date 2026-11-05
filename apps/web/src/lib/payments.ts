import { BARBERS } from "@/constants/barbers"
import { api } from "@/lib/api"

// Payments are recorded by branch staff after service is rendered (customers pay
// via Mpamba, Airtel Money, bank transfer, or cash to the owner's account).
// Source of truth is the API's payments table.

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
    /** Amount charged (service price + tip). */
    amount: number
    /** Service payments: the tip included in amount. */
    tip?: number
    /** Service payments: price of the services, sent only for ranged or quoted ones. */
    servicePrice?: number
    /** Product sales only. */
    quantity?: number
    unitPrice?: number
    method: PaymentMethod
    reference: string
    notes: string
    /** ISO datetime, captured at submission. */
    timestamp: string
}

/** Shop revenue of a payment: the amount charged minus the tip (tips are not revenue). */
export function revenueOf(payment: Payment): number {
    return payment.amount - (payment.tip ?? 0)
}

/** Total shop revenue of payments, tips excluded. */
export function sumAmount(payments: Payment[]): number {
    return payments.reduce((sum, payment) => sum + revenueOf(payment), 0)
}

/** Total tips of payments, reported separately from revenue. */
export function sumTips(payments: Payment[]): number {
    return payments.reduce((sum, payment) => sum + (payment.tip ?? 0), 0)
}

export function isToday(iso: string): boolean {
    const date = new Date(iso)
    const now = new Date()
    return date.toDateString() === now.toDateString()
}

/** First numeric value in a display price ("MK10000 – MK20000" → 10000); null if none. */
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
    tipAmount?: number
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
        tip: payment.tipAmount || undefined,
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

/** Owner: payments for a branch and date range (YYYY-MM-DD, inclusive). */
export async function fetchPaymentsFiltered(filter: { branchId?: string; from?: string; to?: string }): Promise<Payment[]> {
    const params = new URLSearchParams()
    if (filter.branchId) params.set("branchId", filter.branchId)
    if (filter.from) params.set("from", filter.from)
    if (filter.to) params.set("to", filter.to)
    const query = params.toString()
    const { payments } = await api<{ payments: ApiPayment[] }>(`/payments${query ? `?${query}` : ""}`)
    return payments.map(fromApiPayment)
}

export async function recordPaymentApi(input: Omit<Payment, "id" | "timestamp">): Promise<Payment> {
    const shared = {
        customerName: input.customer,
        method: METHOD_TO_API[input.method],
        referenceNumber: input.reference || undefined,
        notes: input.notes || undefined,
    }
    const body =
        input.type === "service"
            ? {
                  ...shared,
                  type: "service",
                  services: input.service.split(" + "),
                  servicePrice: input.servicePrice,
                  tip: input.tip ?? 0,
                  barberId: BARBERS.find((barber) => barber.name === input.barber)?.id ?? input.barber,
              }
            : {
                  ...shared,
                  type: "product",
                  totalAmount: input.amount,
                  productName: input.service,
                  quantity: input.quantity ?? 1,
                  unitPrice: input.unitPrice ?? input.amount,
              }
    const { payment } = await api<{ payment: ApiPayment }>("/payments", { method: "POST", body })
    return fromApiPayment(payment)
}

/** What DELETE /payments/:id will reverse — shown in the confirmation before anything is deleted. */
export interface DeletePreview {
    orderId: number | null
    payments: { id: number; productName: string | null; serviceName: string | null; quantity: number | null; totalAmount: number }[]
    stock: { inventoryItemId: number | null; name: string; quantity: number; restored: boolean }[]
}

export async function fetchDeletePreview(id: string): Promise<DeletePreview> {
    return api<DeletePreview>(`/payments/${id}/delete-preview`)
}

/** The API writes the single audit entry for the delete itself. */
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
    /** Tips are excluded from every revenue figure and reported here. */
    tips: { today: number; week: number; month: number }
    methods: Record<ApiPaymentMethod, MethodSummary>
}

export interface TopItem {
    name: string
    /** Services: number of payments. Products: units sold. */
    count: number
    revenue: number
    /** Percentage of this type's total revenue in the period, 0–100 rounded. */
    pct: number
}

export interface TopItemsByPeriod {
    today: TopItem[]
    week: TopItem[]
    month: TopItem[]
}

export interface PaymentSummaryResponse {
    branches: BranchPaymentSummary[]
    totals: Omit<BranchPaymentSummary, "branchId">
    topServices: TopItemsByPeriod
    topProducts: TopItemsByPeriod
}

export function fetchPaymentSummary(branchId?: string): Promise<PaymentSummaryResponse> {
    return api<PaymentSummaryResponse>(
        branchId ? `/payments/summary?branchId=${encodeURIComponent(branchId)}` : "/payments/summary",
    )
}

// ── Revenue breakdown (top items by revenue since a date) ───────────

export interface RevenueBreakdownItem {
    name: string
    /** Services: number of payments. Products: units sold. */
    count: number
    revenue: number
    /** Percentage of this type's total revenue since the cutoff, one decimal. */
    percentage: number
}

export interface RevenueBreakdownResponse {
    /** The cutoff actually used, YYYY-MM-DD (defaults to month start). */
    since: string
    services: RevenueBreakdownItem[]
    products: RevenueBreakdownItem[]
}

export function fetchRevenueBreakdown(
    options: { branchId?: string; since?: string } = {},
): Promise<RevenueBreakdownResponse> {
    const params = new URLSearchParams()
    if (options.branchId) params.set("branchId", options.branchId)
    if (options.since) params.set("since", options.since)
    const query = params.toString()
    return api<RevenueBreakdownResponse>(`/payments/revenue-breakdown${query ? `?${query}` : ""}`)
}
