import { createElement, lazy, useState, type ComponentType } from "react"
import type { Route } from "@/lib/router"

/**
 * A lazily loaded page whose code can be fetched ahead of time. Once fetched it renders at once instead of
 * suspending: React 19 keeps a Suspense fallback on screen for at least 300ms, which made every dashboard
 * open wait a third of a second after its code had already arrived.
 */
function preloadablePage(load: () => Promise<{ default: ComponentType }>) {
    let loaded: ComponentType | null = null
    let pending: Promise<{ default: ComponentType }> | null = null

    const preload = () => {
        pending ??= load().then(
            (module) => {
                loaded = module.default
                return module
            },
            (error: unknown) => {
                pending = null // let a later attempt retry after a network failure
                throw error
            },
        )
        return pending
    }

    const LazyPage = lazy(preload)

    function Page() {
        // Chosen once per mount, so the page is never swapped (and remounted) when the code finishes loading.
        const [component] = useState<ComponentType>(() => loaded ?? LazyPage)
        return createElement(component)
    }

    return { Page, preload }
}

export const ownerDashboard = preloadablePage(() => import("@/pages/OwnerDashboardPage"))
export const managerDashboard = preloadablePage(() => import("@/pages/ManagerDashboardPage"))

/** The dashboard code for a route, fetched now; null for routes that aren't dashboards. */
export function preloadDashboard(route: Route): Promise<unknown> | null {
    if (route === "owner") return ownerDashboard.preload()
    if (route === "manager") return managerDashboard.preload()
    return null
}

/** Fetches both dashboards' code in the background (from the login page), ignoring failures. */
export function preloadDashboards() {
    void ownerDashboard.preload().catch(() => {})
    void managerDashboard.preload().catch(() => {})
}
