import { useEffect } from "react"
import { logAnalyticsEvent, redactSecrets, safePage } from "@/lib/analytics"

let globalHandlersInstalled = false

/** Installed once per page load (module-level guard), regardless of how many components call useAnalytics(). */
function installGlobalErrorHandlers() {
    if (globalHandlersInstalled) return
    globalHandlersInstalled = true

    window.addEventListener("error", (event) => {
        void logAnalyticsEvent("error", { message: redactSecrets(event.message), page: safePage() })
    })
    window.addEventListener("unhandledrejection", (event) => {
        const reason = event.reason instanceof Error ? event.reason.message : String(event.reason)
        void logAnalyticsEvent("error", { message: redactSecrets(reason), page: safePage() })
    })
}

export interface Analytics {
    logPageView: (pageName: string) => void
    logBookingEvent: (step: string, data?: Record<string, unknown>) => void
    logError: (message: string, context?: Record<string, unknown>) => void
    logFeatureUsage: (serviceName?: string, barberName?: string) => void
}

// None of these close over any component props/state, so a single module-level object
// (rather than a per-instance useRef) is both simplest and referentially stable across
// renders — safe to put in effect deps without an exhaustive-deps disable.
const analyticsApi: Analytics = {
    logPageView: (pageName) => void logAnalyticsEvent("page_view", { page: pageName }),
    logBookingEvent: (step, data) => void logAnalyticsEvent(`booking_${step}`, data),
    logError: (message, context) => void logAnalyticsEvent("error", { ...context, message: redactSecrets(message) }),
    logFeatureUsage: (serviceName, barberName) => void logAnalyticsEvent("feature_usage", { serviceName, barberName }),
}

/** Returns a referentially-stable object (safe to put in effect deps) so callers don't need to disable exhaustive-deps. */
export function useAnalytics(): Analytics {
    useEffect(() => {
        installGlobalErrorHandlers()
    }, [])

    return analyticsApi
}
