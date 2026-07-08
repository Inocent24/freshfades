import { BARBERS } from "@/constants/barbers"
import { api } from "@/lib/api"

// Barber wages: each barber's own commission rate on recorded service payments,
// from GET /api/payments/commissions.

export interface BarberCommission {
    barber: string
    services: number
    revenue: number
    commission: number
    rate: number
}

interface ApiWeeklyCommissions {
    weekStart: string
    commissions: { barberId: string; services: number; revenue: number; commission: number; rate: number }[]
}

/** This week's per-barber commissions from GET /api/payments/commissions (all branches for owners). */
export async function fetchWeeklyCommissions(): Promise<BarberCommission[]> {
    const { commissions } = await api<ApiWeeklyCommissions>("/payments/commissions")
    return commissions.map((entry) => ({
        barber: BARBERS.find((barber) => barber.id === entry.barberId)?.name ?? entry.barberId,
        services: entry.services,
        revenue: entry.revenue,
        commission: entry.commission,
        rate: entry.rate,
    }))
}
