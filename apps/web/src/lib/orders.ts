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

/** Combines a "YYYY-MM-DD" date and a "9:00 AM"/"2:00 PM"-style 12-hour slot into an ISO datetime. */
export function slotToIso(dateStr: string, slot: string): string {
    const [time, meridiem] = slot.split(" ")
    const [hourStr, minuteStr] = time.split(":")
    let hour = parseInt(hourStr, 10) % 12
    if (meridiem === "PM") hour += 12
    const [year, month, day] = dateStr.split("-").map(Number)
    return new Date(year, month - 1, day, hour, parseInt(minuteStr, 10)).toISOString()
}

export interface CreateOrderInput {
    branchId: string
    customerName: string
    customerPhone: string
    items: { name: string; quantity: number }[]
    collectionTime: string
    notes?: string
}

export async function createOrderApi(input: CreateOrderInput): Promise<ProductOrder> {
    const { order } = await api<{ order: ProductOrder }>("/orders", { method: "POST", body: input })
    return order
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
