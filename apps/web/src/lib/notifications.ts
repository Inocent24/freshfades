import type { AuditEntry } from "@/lib/audit"
import type { BadgeTone } from "@/components/dashboard/primitives"

export type NotificationCategory = "booking" | "low_stock" | "walkin" | "staff_clock" | "shift_report"

export interface Notification {
    id: string
    timestamp: string
    category: NotificationCategory
    title: string
    description: string
    branchId: string | null
}

const CATEGORY_BY_ACTION: Partial<Record<string, NotificationCategory>> = {
    booking_created: "booking",
    inventory_low: "low_stock",
    walkin_added: "walkin",
    clock_in: "staff_clock",
    clock_out: "staff_clock",
    shift_report_sent: "shift_report",
}

export const CATEGORY_LABEL: Record<NotificationCategory, string> = {
    booking: "New booking",
    low_stock: "Low stock",
    walkin: "New walk-in",
    staff_clock: "Staff clock",
    shift_report: "Shift report",
}

export const CATEGORY_TONE: Record<NotificationCategory, BadgeTone> = {
    booking: "blue",
    low_stock: "amber",
    walkin: "green",
    staff_clock: "neutral",
    shift_report: "blue",
}

const MAX_NOTIFICATIONS = 50

/** entries must already be newest-first. */
export function deriveNotifications(entries: AuditEntry[]): Notification[] {
    const notifications: Notification[] = []
    for (const entry of entries) {
        const category = CATEGORY_BY_ACTION[entry.action]
        if (!category) continue
        notifications.push({
            id: entry.id,
            timestamp: entry.timestamp,
            category,
            title: CATEGORY_LABEL[category],
            description: entry.description,
            branchId: entry.branchId,
        })
        if (notifications.length >= MAX_NOTIFICATIONS) break
    }
    return notifications
}

const lastSeenKey = (scopeId: string) => `ff_notif_last_seen_${scopeId}`

export function getLastSeen(scopeId: string): string | null {
    try {
        return localStorage.getItem(lastSeenKey(scopeId))
    } catch {
        return null
    }
}

export function markAllSeen(scopeId: string, notifications: Notification[]) {
    const latest = notifications[0]?.timestamp ?? new Date().toISOString()
    localStorage.setItem(lastSeenKey(scopeId), latest)
}

export function countUnread(notifications: Notification[], lastSeen: string | null): number {
    if (!lastSeen) return notifications.length
    return notifications.filter((n) => n.timestamp > lastSeen).length
}
