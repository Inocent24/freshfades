import { BARBERS } from "@/constants/barbers"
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
    commissions: { barberId: string; branchId: string; services: number; revenue: number; commission: number; rate: number }[]
}

/** This week's per-barber, per-branch commissions from GET /api/payments/commissions (all branches for owners). */
export async function fetchWeeklyCommissions(): Promise<BarberCommission[]> {
    const { commissions } = await api<ApiWeeklyCommissions>("/payments/commissions")
    return commissions.map((entry) => ({
        barber: BARBERS.find((barber) => barber.id === entry.barberId)?.name ?? entry.barberId,
        branchId: entry.branchId,
        services: entry.services,
        revenue: entry.revenue,
        commission: entry.commission,
        rate: entry.rate,
    }))
}
