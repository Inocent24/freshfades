import { api } from "@/lib/api"
import type { BadgeTone } from "@/components/dashboard/primitives"

// Product reservation/collection orders — source of truth is the API's product_orders table.

export type OrderStatus = "pending" | "ready" | "collected" | "cancelled"

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
    pending: "Pending",
    ready: "Ready for Collection",
    collected: "Collected",
    cancelled: "Cancelled",
}

export const ORDER_STATUS_TONE: Record<OrderStatus, BadgeTone> = {
    pending: "amber",
    ready: "blue",
    collected: "green",
    cancelled: "neutral",
}

export interface OrderItem {
    productId: number | null
    name: string
    quantity: number
    unitPrice: number
}

export interface ProductOrder {
    id: number
    branchId: string
    customerName: string
    customerPhone: string
    items: OrderItem[]
    totalAmount: number
    collectionTime: string
    status: OrderStatus
    notes: string | null
    createdAt: string
}

/** No branchId = signed-in manager's own branch (server-scoped) or, for an owner, all branches. */
export async function fetchOrders(branchId?: string): Promise<ProductOrder[]> {
    const { orders } = await api<{ orders: ProductOrder[] }>(
        branchId ? `/orders?branchId=${encodeURIComponent(branchId)}` : "/orders",
    )
    return orders
}

export async function setOrderStatusApi(id: number, status: OrderStatus): Promise<ProductOrder> {
    const { order } = await api<{ order: ProductOrder }>(`/orders/${id}/status`, { method: "PATCH", body: { status } })
    return order
}
