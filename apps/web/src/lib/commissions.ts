import { api } from "@/lib/api"

// Barber wages: commission on recorded service payments, at the rate of the branch each
// payment was recorded against — from GET /api/payments/commissions. A barber working shifts
// at more than one branch gets one row per branch, each at that branch's own rate.

export interface BarberCommission {
    barber: string
    branchId: string
    services: number
    revenue: number
    commission: number
    rate: number
}

interface ApiWeeklyCommissions {
    weekStart: string
    commissions: { barberId: string; barberName: string; branchId: string; services: number; revenue: number; commission: number; rate: number }[]
}

/** This week's per-barber, per-branch commissions from GET /api/payments/commissions (all branches for owners). */
export async function fetchWeeklyCommissions(): Promise<BarberCommission[]> {
    const { commissions } = await api<ApiWeeklyCommissions>("/payments/commissions")
    return commissions.map((entry) => ({
        barber: entry.barberName,
        branchId: entry.branchId,
        services: entry.services,
        revenue: entry.revenue,
        commission: entry.commission,
        rate: entry.rate,
    }))
}

// ── Commission report (GET /api/payments/commissions/report) ─────────
// Rates and pay-week dates are resolved by the API; the web app only passes the chosen
// period through and displays what comes back.

export type CommissionPeriod = "today" | "this_week" | "last_week" | "this_month" | "custom"

export interface CommissionReportRow {
    barberId: string
    barberName: string
    branchId: string
    branchName: string
    services: number
    revenue: number
    rate: number
    commission: number
    /** Present only when the report covers exactly one Monday-Sunday pay week. */
    payout?: CommissionPayoutState
}

export type CommissionPayoutState =
    | { status: "paid"; id: number; amount: number; paidBy: string; paidAt: string; difference: number }
    | { status: "before_tracking" }
    | { status: "not_finished" }
    | { status: "nothing_to_pay" }
    | { status: "unpaid" }

export interface CommissionPayoutWeek {
    weekStart: string
    weekEnd: string
}

export interface CommissionTotals {
    services: number
    revenue: number
    commission: number
}

export interface CommissionBranchSubtotal extends CommissionTotals {
    branchId: string
    branchName: string
}

export interface CommissionReport {
    period: CommissionPeriod
    /** Inclusive YYYY-MM-DD, resolved by the API. */
    from: string
    to: string
    branchId: string | null
    /** Non-null when the range is exactly one Mon-Sun week; rows then carry `payout`. */
    payoutWeek: CommissionPayoutWeek | null
    rows: CommissionReportRow[]
    branches: CommissionBranchSubtotal[]
    totals: CommissionTotals
}

export interface CommissionQueryParams {
    /** Omit to let the API pick its default period. */
    period?: CommissionPeriod
    from?: string
    to?: string
    branchId?: string
    /** Ask the API to record a "commission viewed" audit entry. */
    logView?: boolean
}

/** Query string shared by the report and the CSV export ("" when there are no params). */
export function commissionQuery(params: CommissionQueryParams): string {
    const search = new URLSearchParams()
    if (params.period) search.set("period", params.period)
    if (params.period === "custom") {
        if (params.from) search.set("from", params.from)
        if (params.to) search.set("to", params.to)
    }
    if (params.branchId) search.set("branchId", params.branchId)
    if (params.logView) search.set("logView", "1")
    const query = search.toString()
    return query ? `?${query}` : ""
}

export interface CommissionPayout {
    id: number
    branchId: string
    barberId: string
    barberName: string
    weekStart: string
    amount: number
    paidBy: string
    paidAt: string
    voidedAt: string | null
}

/**
 * Marks a finished pay week paid. `expectedAmount` is the commission the confirmation dialog showed; the API
 * rejects the request (409) if the week's commission has changed since. Owners pass the row's branch.
 */
export function markCommissionPaid(input: {
    barberId: string
    weekStart: string
    branchId?: string
    expectedAmount: number
}): Promise<CommissionPayout> {
    return api<CommissionPayout>("/commission-payouts", { method: "POST", body: input })
}

/** Undoes a payout (kept in history on the server). */
export function voidCommissionPayout(id: number): Promise<CommissionPayout> {
    return api<CommissionPayout>(`/commission-payouts/${id}/void`, { method: "POST" })
}
