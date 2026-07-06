import { BARBERS } from "@/constants/barbers"
import { api } from "@/lib/api"
import { isThisWeek, type Payment } from "@/lib/payments"

// Barber wages: 30% commission on every recorded service payment.
// Weekly totals are persisted per branch in ff_commission_<branchId>,
// keyed by the Monday date of the week.

export const COMMISSION_RATE = 0.3

export interface BarberCommission {
    barber: string
    services: number
    revenue: number
    commission: number
}

/** Local Monday date of the current week, e.g. "2026-06-29". */
export function weekKey(now = new Date()): string {
    const monday = new Date(now)
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
    const pad = (value: number) => String(value).padStart(2, "0")
    return `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`
}

interface ApiWeeklyCommissions {
    weekStart: string
    rate: number
    commissions: { barberId: string; services: number; revenue: number; commission: number }[]
}

/** This week's per-barber commissions from GET /api/payments/commissions (all branches for owners). */
export async function fetchWeeklyCommissions(): Promise<BarberCommission[]> {
    const { commissions } = await api<ApiWeeklyCommissions>("/payments/commissions")
    return commissions.map((entry) => ({
        barber: BARBERS.find((barber) => barber.id === entry.barberId)?.name ?? entry.barberId,
        services: entry.services,
        revenue: entry.revenue,
        commission: entry.commission,
    }))
}

/** Per-barber commission for this week's service payments (product sales carry no commission). */
export function weeklyCommissions(payments: Payment[]): BarberCommission[] {
    const byBarber = new Map<string, BarberCommission>()
    for (const payment of payments) {
        if (payment.type !== "service" || !payment.barber || !isThisWeek(payment.timestamp)) continue
        const entry = byBarber.get(payment.barber) ?? { barber: payment.barber, services: 0, revenue: 0, commission: 0 }
        entry.services += 1
        entry.revenue += payment.amount
        entry.commission = Math.round(entry.revenue * COMMISSION_RATE)
        byBarber.set(payment.barber, entry)
    }
    return [...byBarber.values()].sort((a, b) => b.commission - a.commission)
}

export function saveWeeklyCommissions(branchId: string, commissions: BarberCommission[]) {
    const key = `ff_commission_${branchId}`
    let store: Record<string, Record<string, BarberCommission>> = {}
    try {
        store = JSON.parse(localStorage.getItem(key) ?? "{}") as typeof store
    } catch {
        // corrupt data — start fresh
    }
    store[weekKey()] = Object.fromEntries(commissions.map((entry) => [entry.barber, entry]))
    localStorage.setItem(key, JSON.stringify(store))
}
