import { api } from "@/lib/api"

// Explicit open / closed record for today — GET/POST /api/branch-days/:branchId/today.
// The forecast uses it to tell "no sales" apart from "shop closed".

export interface BranchDay {
    branchId: string
    day: string
    /** null when nothing has been recorded for today yet. */
    status: "open" | "closed" | null
    openedAt: string | null
    closedAt: string | null
    updatedBy: string | null
    updatedAt: string | null
}

export async function fetchBranchDayToday(branchId: string): Promise<BranchDay> {
    const { day } = await api<{ day: BranchDay }>(`/branch-days/${encodeURIComponent(branchId)}/today`)
    return day
}

/**
 * "open" opens the shift; "open" with shiftEnded closes the shift but the shop still
 * traded today; "closed" marks the shop closed for the whole day.
 */
export async function setBranchDayToday(
    branchId: string,
    status: "open" | "closed",
    shiftEnded = false,
): Promise<BranchDay> {
    const { day } = await api<{ day: BranchDay }>(`/branch-days/${encodeURIComponent(branchId)}/today`, {
        method: "POST",
        body: { status, shiftEnded },
    })
    return day
}
