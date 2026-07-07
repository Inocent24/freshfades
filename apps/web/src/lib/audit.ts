import { BRANCHES } from "@/constants/branches"

// Append-only audit trail per branch (ff_audit_<branchId>) in localStorage.

export type AuditAction =
    | "payment_recorded"
    | "product_sale_recorded"
    | "payment_deleted"
    | "inventory_updated"
    | "clock_in"
    | "clock_out"
    | "walkin_added"
    | "walkin_seated"
    | "walkin_removed"
    | "booking_created"
    | "inventory_low"

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
    payment_recorded: "Payment recorded",
    product_sale_recorded: "Product sale",
    payment_deleted: "Payment deleted",
    inventory_updated: "Inventory updated",
    clock_in: "Clock in",
    clock_out: "Clock out",
    walkin_added: "Walk-in added",
    walkin_seated: "Walk-in seated",
    walkin_removed: "Walk-in removed",
    booking_created: "Booking created",
    inventory_low: "Low stock alert",
}

export interface AuditEntry {
    id: string
    /** ISO datetime. */
    timestamp: string
    /** Logged-in username at the time of the action. */
    actor: string
    branchId: string
    action: AuditAction
    description: string
}

const MAX_ENTRIES = 1000
const storageKey = (branchId: string) => `ff_audit_${branchId}`

export function loadAudit(branchId: string): AuditEntry[] {
    try {
        const saved = localStorage.getItem(storageKey(branchId))
        if (saved) return JSON.parse(saved) as AuditEntry[]
    } catch {
        // corrupt data — start fresh
    }
    return []
}

/** All branches' entries, newest first, for the owner dashboard. */
export function loadAllAudit(): AuditEntry[] {
    return BRANCHES.flatMap((branch) => loadAudit(branch.id)).sort((a, b) =>
        b.timestamp.localeCompare(a.timestamp),
    )
}

export function logAudit(branchId: string, action: AuditAction, description: string) {
    const entry: AuditEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        actor: localStorage.getItem("ff_user") ?? "unknown",
        branchId,
        action,
        description,
    }
    const entries = [...loadAudit(branchId), entry].slice(-MAX_ENTRIES)
    localStorage.setItem(storageKey(branchId), JSON.stringify(entries))
}
