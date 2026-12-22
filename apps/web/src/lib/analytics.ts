import { api } from "@/lib/api"
import { currentRoute } from "@/lib/router"

const SESSION_KEY = "ff_analytics_id"

/** A random per-browser id (not a real user account) so anonymous booking-flow visitors can still be counted as "users" for funnel/unique-view purposes. Persisted in localStorage, never sent anywhere else. */
function getAnalyticsId(): string {
    let id = localStorage.getItem(SESSION_KEY)
    if (!id) {
        id = crypto.randomUUID()
        localStorage.setItem(SESSION_KEY, id)
    }
    return id
}

/** The current page for logs: the path only, never the query or the password-reset token. */
export function safePage(): string {
    return currentRoute() === "reset-password" ? "/reset-password" : window.location.pathname
}

/** Removes reset links (reset-password/<anything>) from text before it is logged. */
export function redactSecrets(text: string): string {
    return text.replace(/reset-password\/[^\s"'<>)]*/gi, "reset-password/[removed]")
}

/** Fire-and-forget — analytics must never break the UI, so every failure is swallowed. */
export async function logAnalyticsEvent(eventType: string, eventData?: Record<string, unknown>): Promise<void> {
    try {
        await api("/analytics/log", {
            method: "POST",
            body: { userId: getAnalyticsId(), eventType, eventData },
        })
    } catch {
        // Intentionally silent.
    }
}
