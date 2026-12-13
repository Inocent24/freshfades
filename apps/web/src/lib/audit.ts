import { api } from "@/lib/api"

// Server-backed audit trail (audit_log table) — shared across every device,
// unlike the old localStorage version which only showed local history.

export type AuditAction =
    | "payment_recorded"
    | "product_sale_recorded"
    | "payment_deleted"
    | "order_reverted"
    | "inventory_updated"
    | "clock_in"
    | "clock_out"
    | "walkin_added"
    | "walkin_seated"
    | "walkin_removed"
    | "booking_created"
    | "inventory_low"
    | "shift_opened"
    | "shift_closed"
    | "shop_closed"
    | "commission_viewed"
    | "commission_exported"
    | "commission_paid"
    | "commission_payout_voided"
    | "gallery_photo_uploaded"
    | "gallery_photo_deleted"

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
    payment_recorded: "Payment recorded",
    product_sale_recorded: "Product sale",
    payment_deleted: "Payment deleted",
    order_reverted: "Order reverted",
    inventory_updated: "Inventory updated",
    clock_in: "Clock in",
    clock_out: "Clock out",
    walkin_added: "Walk-in added",
    walkin_seated: "Walk-in seated",
    walkin_removed: "Walk-in removed",
    booking_created: "Booking created",
    inventory_low: "Low stock alert",
    shift_opened: "Shift opened",
    shift_closed: "Shift closed",
    shop_closed: "Shop closed",
    commission_viewed: "Commission viewed",
    commission_exported: "Commission exported",
    commission_paid: "Commission paid",
    commission_payout_voided: "Payout undone",
    gallery_photo_uploaded: "Gallery photo uploaded",
    gallery_photo_deleted: "Gallery photo deleted",
}

/** True when the API sent an action this app knows how to label. */
export function isAuditAction(value: string): value is AuditAction {
    return Object.hasOwn(AUDIT_ACTION_LABEL, value)
}

export interface AuditEntry {
    id: string
    /** ISO datetime. */
    timestamp: string
    /** Logged-in username at the time of the action. */
    actor: string
    /** Null when the action isn't tied to one branch. */
    branchId: string | null
    /** Usually an AuditAction; the API may log actions this app version doesn't know yet. */
    action: string
    description: string
}


interface ApiAuditEntry {
    id: number
    branchId: string | null
    actor: string
    action: string
    description: string
    createdAt: string
}

function fromApi(entry: ApiAuditEntry): AuditEntry {
    return {
        id: String(entry.id),
        timestamp: entry.createdAt,
        actor: entry.actor,
        branchId: entry.branchId,
        action: entry.action,
        description: entry.description,
    }
}

/** Newest first. Managers are scoped server-side; owners get all branches (or one via branchId). */
export async function fetchAudit(branchId?: string): Promise<AuditEntry[]> {
    const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : ""
    const { entries } = await api<{ entries: ApiAuditEntry[] }>(`/audit${query}`)
    return entries.map(fromApi)
}

/**
 * Fire-and-forget action logging. The API stamps the actor from the JWT and
 * pins managers to their own branch, so a failed log never blocks the action
 * that triggered it.
 */
export function logAudit(branchId: string, action: AuditAction, description: string) {
    void api("/audit", { method: "POST", body: { branchId, action, description } }).catch(() => {})
}
