import type { BadgeTone } from "@/components/dashboard/primitives"
import { formatMK } from "@/lib/money"

// Shared display helpers for the owner and manager dashboards. All dashboard
// data comes from the API — nothing here is mock data.

export type ApptStatus = "CONFIRMED" | "COMPLETED" | "IN PROGRESS" | "NO-SHOW" | "CANCELLED"

export const APPT_STATUS_TONE: Record<ApptStatus, BadgeTone> = {
    CONFIRMED: "green",
    COMPLETED: "blue",
    "IN PROGRESS": "amber",
    "NO-SHOW": "red",
    CANCELLED: "red",
}

/** Display form of an ApptStatus ("IN PROGRESS" -> "In progress"). The enum value itself stays upper-case. */
export function apptStatusText(status: ApptStatus): string {
    return status.charAt(0) + status.slice(1).toLowerCase()
}

export const STOCK_CATEGORIES = ["Hair", "Beard", "Skin", "Styling", "Tools"]

/** Low stock ≤3 · Low ≤5 · OK otherwise. */
export function stockStatus(stock: number): { label: string; tone: BadgeTone; textClass: string } {
    if (stock <= 3) return { label: "Low stock", tone: "red", textClass: "text-destructive" }
    if (stock <= 5) return { label: "Low", tone: "amber", textClass: "text-amber-500" }
    return { label: "OK", tone: "green", textClass: "text-green-600" }
}

/** Dashboard alias of the shared price formatter (see lib/money.ts). */
export function formatMk(amount: number): string {
    return formatMK(amount)
}
