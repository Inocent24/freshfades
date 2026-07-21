import { api } from "@/lib/api"

// Staff clock-in/out — event-log design on the API; today's status is derived server-side.

export type ClockAction = "in" | "out"

export interface ClockStatus {
    barberId: string
    clockedIn: boolean
    /** ISO datetime of today's latest clock-in; null when clocked out or no events. */
    clockInTime: string | null
}

/** The signed-in manager's branch clock statuses (owners must pass ?branchId= — not used here). */
export async function fetchClockStatuses(): Promise<ClockStatus[]> {
    const { statuses } = await api<{ statuses: ClockStatus[] }>("/staff/clock")
    return statuses
}

export async function clockApi(barberId: string, action: ClockAction): Promise<ClockStatus> {
    const { status } = await api<{ status: ClockStatus }>("/staff/clock", {
        method: "POST",
        body: { barberId, action },
    })
    return status
}

// Branch barbers — GET /api/staff/:branchId.

export interface Barber {
    id: string
    branchId: string
    name: string
}

export async function fetchBarbers(branchId: string): Promise<Barber[]> {
    const { barbers } = await api<{ barbers: Barber[] }>(`/staff/${encodeURIComponent(branchId)}`)
    return barbers
}
