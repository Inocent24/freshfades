import { api } from "@/lib/api"
import { cleanPriceText, formatMK } from "@/lib/money"

// Services — source of truth is the API's services table (the public price list,
// booking wizard, payment form, and owner's Services & Pricing panel all read from it).

export interface ApiService {
    id: number
    name: string
    price: number
    priceMax: number | null
    description: string | null
    category: "in-shop" | "outdoor"
    active: boolean
    displayOrder: number
    createdAt: string
}

export async function fetchServices(category?: "in-shop" | "outdoor"): Promise<ApiService[]> {
    const query = category ? `?category=${encodeURIComponent(category)}` : ""
    const { services } = await api<{ services: ApiService[] }>(`/services${query}`)
    return services.map(cleanDescription)
}

/** Owner only — includes inactive services. */
export async function fetchAllServices(): Promise<ApiService[]> {
    const { services } = await api<{ services: ApiService[] }>("/services/all")
    return services.map(cleanDescription)
}

/** Descriptions are free text (e.g. "From MK10,000"); show any price in them like every other price. */
function cleanDescription(service: ApiService): ApiService {
    return service.description ? { ...service, description: cleanPriceText(service.description) } : service
}

export interface CreateServiceInput {
    name: string
    price: number
    priceMax?: number
    description?: string
    category: "in-shop" | "outdoor"
    displayOrder?: number
}

export async function createService(input: CreateServiceInput): Promise<ApiService> {
    const { service } = await api<{ service: ApiService }>("/services", { method: "POST", body: input })
    return service
}

export interface UpdateServiceInput {
    name?: string
    price?: number
    /** null clears the range; omitting the field leaves it unchanged. */
    priceMax?: number | null
    description?: string | null
    category?: "in-shop" | "outdoor"
    active?: boolean
    displayOrder?: number
}

export async function updateService(id: number, patch: UpdateServiceInput): Promise<ApiService> {
    const { service } = await api<{ service: ApiService }>(`/services/${id}`, { method: "PATCH", body: patch })
    return service
}

export async function deleteService(id: number): Promise<void> {
    await api(`/services/${id}`, { method: "DELETE" })
}

/** "MK10000"; ranges "MK10000 – MK20000"; "—" for price 0 (e.g. Travel Fees). */
export function formatServicePrice(service: Pick<ApiService, "price" | "priceMax">): string {
    if (service.price === 0) return "—"
    const min = formatMK(service.price)
    if (service.priceMax) return `${min} – ${formatMK(service.priceMax)}`
    return min
}

const ADDON_SUFFIX = /\s*\(Add-On\)$/i

export function isAddonName(name: string): boolean {
    return ADDON_SUFFIX.test(name)
}

export function stripAddonSuffix(name: string): string {
    return name.replace(ADDON_SUFFIX, "")
}

const MOBILE_SUFFIX = /\s*\(Mobile\)$/i

export function stripMobileSuffix(name: string): string {
    return name.replace(MOBILE_SUFFIX, "")
}

/** A service option in the booking wizard / cashier's multi-select — name, display price, and numeric amount for totals. */
export interface BookableService {
    name: string
    /** The exact services-table name to book, when it differs from the display name. */
    apiName?: string
    price: string
    amount: number
}

/** First number in a price label ("MK10000 – MK20000" → 10000; no digits → 0). */
export function parsePriceLabel(label: string): number {
    const match = label.match(/[\d,]+/)
    return match ? Number(match[0].replace(/,/g, "")) : 0
}
