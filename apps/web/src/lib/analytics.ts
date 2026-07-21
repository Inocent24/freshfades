import { api } from "@/lib/api"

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
