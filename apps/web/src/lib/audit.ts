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
    | "barber_removed"
    | "barber_moved"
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
    | "shift_report_sent"
    | "expense_created"
    | "expense_deleted"

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
    payment_recorded: "Payment recorded",
    product_sale_recorded: "Product sale",
    payment_deleted: "Payment deleted",
    order_reverted: "Order reverted",
    inventory_updated: "Inventory updated",
    clock_in: "Clock in",
    clock_out: "Clock out",
    barber_removed: "Barber removed",
    barber_moved: "Barber moved",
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
    shift_report_sent: "Shift report sent",
    expense_created: "Expense recorded",
    expense_deleted: "Expense removed",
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

