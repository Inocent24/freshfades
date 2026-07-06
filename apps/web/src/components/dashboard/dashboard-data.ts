import type { BadgeTone } from "@/components/dashboard/primitives"

// Shared demo data and helpers for the owner and manager dashboards.

export type ApptStatus = "CONFIRMED" | "COMPLETED" | "IN PROGRESS" | "NO-SHOW" | "CANCELLED"

export const APPT_STATUS_TONE: Record<ApptStatus, BadgeTone> = {
    CONFIRMED: "blue",
    COMPLETED: "green",
    "IN PROGRESS": "amber",
    "NO-SHOW": "red",
    CANCELLED: "neutral",
}

export const HEATMAP = [
    { hour: "08:00", count: 2 },
    { hour: "09:00", count: 4 },
    { hour: "10:00", count: 3 },
    { hour: "11:00", count: 5 },
    { hour: "12:00", count: 2 },
    { hour: "14:00", count: 4 },
    { hour: "15:00", count: 3 },
    { hour: "16:00", count: 1 },
]
export const HEATMAP_MAX = 5

export interface StockItem {
    name: string
    category: string
    stock: number
    price: number
}

export const STOCK_CATEGORIES = ["Hair", "Beard", "Skin", "Styling", "Tools"]

export const DEFAULT_INVENTORY: StockItem[] = [
    { name: "Signature Matte Pomade", category: "Hair", stock: 3, price: 15000 },
    { name: "Sandalwood Beard Elixir", category: "Beard", stock: 2, price: 18000 },
    { name: "Black Mask Treatment", category: "Skin", stock: 4, price: 12000 },
    { name: "Styling Clay Wax", category: "Styling", stock: 11, price: 9500 },
    { name: "Pro-Series Cordless Clipper", category: "Tools", stock: 7, price: 85000 },
    { name: "Precision Beard Trimmer", category: "Tools", stock: 5, price: 45000 },
]

/** LOW STOCK ≤3 · LOW ≤5 · OK otherwise. */
export function stockStatus(stock: number): { label: string; tone: BadgeTone; textClass: string } {
    if (stock <= 3) return { label: "LOW STOCK", tone: "red", textClass: "text-red-500" }
    if (stock <= 5) return { label: "LOW", tone: "amber", textClass: "text-amber-500" }
    return { label: "OK", tone: "green", textClass: "text-green-600" }
}

export function formatMk(amount: number): string {
    return `MK${amount.toLocaleString()}`
}

export function loadInventory(storageKey: string): StockItem[] {
    try {
        const saved = localStorage.getItem(storageKey)
        if (saved) return JSON.parse(saved) as StockItem[]
    } catch {
        // fall through to defaults on corrupt data
    }
    return DEFAULT_INVENTORY
}
