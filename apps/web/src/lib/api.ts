// Typed fetch wrapper for the FreshFades API (apps/api).

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:4000/api"

/**
 * Uploaded images are stored with relative `/uploads/…` paths; prefix the API
 * origin so they resolve regardless of which host the API runs on. Absolute
 * URLs (older rows, external images) pass through untouched.
 */
export function assetUrl(url: string): string {
    return url.startsWith("/uploads/") ? `${API_BASE.replace(/\/api$/, "")}${url}` : url
}

export class ApiRequestError extends Error {
    readonly status: number

    constructor(status: number, message: string) {
        super(message)
        this.status = status
    }
}

interface RequestOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE"
    body?: unknown
}

/** Calls the API; attaches the JWT from localStorage (ff_token) when present. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = {}
    if (options.body !== undefined) headers["Content-Type"] = "application/json"
    const token = localStorage.getItem("ff_token")
    if (token) headers.Authorization = `Bearer ${token}`

    let response: Response
    try {
        response = await fetch(`${API_BASE}${path}`, {
            method: options.method ?? "GET",
            headers,
            body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        })
    } catch {
        throw new ApiRequestError(0, "Cannot reach the server — check your connection and try again.")
    }

    const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
    if (!response.ok) {
        throw new ApiRequestError(response.status, data?.error ?? `Request failed (${response.status})`)
    }
    return data as T
}

/** Like api(), but for multipart/form-data uploads (e.g. file uploads) — omits Content-Type so the browser sets the correct multipart boundary. */
export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
    const headers: Record<string, string> = {}
    const token = localStorage.getItem("ff_token")
    if (token) headers.Authorization = `Bearer ${token}`

    let response: Response
    try {
        response = await fetch(`${API_BASE}${path}`, { method: "POST", headers, body: formData })
    } catch {
        throw new ApiRequestError(0, "Cannot reach the server — check your connection and try again.")
    }

    const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
    if (!response.ok) {
        throw new ApiRequestError(response.status, data?.error ?? `Request failed (${response.status})`)
    }
    return data as T
}

/** Fetches a CSV export from the API and returns the raw CSV text. */
export async function apiCsv(path: string): Promise<string> {
    const headers: Record<string, string> = {}
    const token = localStorage.getItem("ff_token")
    if (token) headers.Authorization = `Bearer ${token}`

    let response: Response
    try {
        response = await fetch(`${API_BASE}${path}`, { headers })
    } catch {
        throw new ApiRequestError(0, "Cannot reach the server — check your connection and try again.")
    }
    if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null
        throw new ApiRequestError(response.status, data?.error ?? `Request failed (${response.status})`)
    }
    return response.text()
}

// ── API response/payload types ──────────────────────────────────────

export interface ApiUser {
    id: number
    username: string
    role: "owner" | "manager"
    branchId: string | null
    email: string | null
    mustChangePassword: boolean
}

export interface LoginResponse {
    token: string
    user: ApiUser
}

export interface BookingPayload {
    branchId: string
    /** Legacy single-service shape — kept for NewBookingModal. */
    service?: string
    /** Multi-service shape — sent by the customer booking wizard. */
    services?: string[]
    barber: string
    timeSlot: string
    customerName: string
    customerPhone: string
    price?: string
    bookingDate?: string
    notes?: string
}
