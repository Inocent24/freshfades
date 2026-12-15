import { api } from "@/lib/api"

export interface ShiftReport {
    id: number
    branchId: string
    submittedBy: string
    /** YYYY-MM-DD, the shop day the report is about. */
    day: string
    revenue: number
    paymentsCount: number
    noShows: number
    issues: string | null
    inventoryRequests: string | null
    notes: string | null
    createdAt: string
}

export interface CreateShiftReportInput {
    issues: string
    inventoryRequests: string
    notes: string
}

/** The server fills in the branch, day and totals from the signed-in manager's session. */
export async function createShiftReportApi(input: CreateShiftReportInput): Promise<ShiftReport> {
    const { report } = await api<{ report: ShiftReport }>("/shift-reports", { method: "POST", body: input })
    return report
}

/** Newest first. No branchId = every branch (owner). */
export async function fetchShiftReports(branchId?: string): Promise<ShiftReport[]> {
    const { reports } = await api<{ reports: ShiftReport[] }>(
        branchId ? `/shift-reports?branchId=${encodeURIComponent(branchId)}` : "/shift-reports",
    )
    return reports
}
