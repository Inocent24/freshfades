import { api } from "@/lib/api"
import type { BadgeTone } from "@/components/dashboard/primitives"

export type RestockStatus = "pending" | "approved" | "rejected"

export const RESTOCK_STATUS_LABEL: Record<RestockStatus, string> = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
}

export const RESTOCK_STATUS_TONE: Record<RestockStatus, BadgeTone> = {
    pending: "amber",
    approved: "green",
    rejected: "red",
}

export interface RestockRequest {
    id: number
    branchId: string
    requestedBy: string
    productName: string
    currentStock: number
    requestedQuantity: number
    reason: string | null
    status: RestockStatus
    reviewedBy: string | null
    reviewedAt: string | null
    reviewNote: string | null
    createdAt: string
}

export interface CreateRestockRequestInput {
    productName: string
    requestedQuantity: number
    reason?: string
}

export async function createRestockRequestApi(input: CreateRestockRequestInput): Promise<RestockRequest> {
    const { request } = await api<{ request: RestockRequest }>("/restock", { method: "POST", body: input })
    return request
}

/** No branchId = signed-in manager's own branch (server-scoped) or, for an owner, all branches. */
export async function fetchRestockRequests(branchId?: string): Promise<RestockRequest[]> {
    const { requests } = await api<{ requests: RestockRequest[] }>(
        branchId ? `/restock?branchId=${encodeURIComponent(branchId)}` : "/restock",
    )
    return requests
}

export async function reviewRestockRequestApi(
    id: number,
    status: "approved" | "rejected",
    reviewNote?: string,
): Promise<RestockRequest> {
    const { request } = await api<{ request: RestockRequest }>(`/restock/${id}`, {
        method: "PATCH",
        body: { status, reviewNote },
    })
    return request
}
