import type { BadgeTone } from "@/components/dashboard/primitives"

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

export const STOCK_CATEGORIES = ["Hair", "Beard", "Skin", "Styling", "Tools"]

/** LOW STOCK ≤3 · LOW ≤5 · OK otherwise. */
export function stockStatus(stock: number): { label: string; tone: BadgeTone; textClass: string } {
    if (stock <= 3) return { label: "LOW STOCK", tone: "red", textClass: "text-red-500" }
    if (stock <= 5) return { label: "LOW", tone: "amber", textClass: "text-amber-500" }
    return { label: "OK", tone: "green", textClass: "text-green-600" }
}

export function formatMk(amount: number): string {
    return `MK${amount.toLocaleString()}`
}
