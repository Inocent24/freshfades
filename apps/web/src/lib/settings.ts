import { api } from "@/lib/api"

// Branch settings (daily revenue target) — GET/PATCH /api/settings/:branchId.

export interface BranchSettings {
    branchId: string
    dailyRevenueTarget: number | null
    updatedBy: string | null
    updatedAt: string | null
}

export async function fetchBranchSettings(branchId: string): Promise<BranchSettings> {
    const { settings } = await api<{ settings: BranchSettings }>(`/settings/${encodeURIComponent(branchId)}`)
    return settings
}

/** Pass null to clear the target. */
export async function updateBranchSettings(branchId: string, dailyRevenueTarget: number | null): Promise<BranchSettings> {
    const { settings } = await api<{ settings: BranchSettings }>(`/settings/${encodeURIComponent(branchId)}`, {
        method: "PATCH",
        body: { dailyRevenueTarget },
    })
    return settings
}
