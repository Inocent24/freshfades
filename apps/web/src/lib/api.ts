// Typed fetch wrapper for the FreshFades API (apps/api).

const API_BASE = "http://localhost:4000/api"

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

// ── API response/payload types ──────────────────────────────────────

export interface ApiUser {
    id: number
    username: string
    role: "owner" | "manager"
    branchId: string | null
}

export interface LoginResponse {
    token: string
    user: ApiUser
}

export interface BookingPayload {
    branchId: string
    service: string
    barber: string
    timeSlot: string
    customerName: string
    customerPhone?: string
    price?: string
}
