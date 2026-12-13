import { useEffect, useRef } from "react"
import type { Route } from "@/lib/router"

const SITE = "FreshFades"

/** Document titles for the public and account routes. The dashboards set their own, per view. */
const ROUTE_TITLES: Record<Exclude<Route, "manager" | "owner">, string> = {
    home: SITE,
    services: `Services · ${SITE}`,
    gallery: `Gallery · ${SITE}`,
    locations: `Locations · ${SITE}`,
    shop: `Shop · ${SITE}`,
    login: `Sign in · ${SITE}`,
    admin: `Sign in · ${SITE}`,
    book: `Book an appointment · ${SITE}`,
    "try-on": `Try a style · ${SITE}`,
    "reset-password": `Reset password · ${SITE}`,
    "change-password": `Change password · ${SITE}`,
    "privacy-policy": `Privacy policy · ${SITE}`,
    terms: `Terms · ${SITE}`,
    about: `About · ${SITE}`,
}

/** Sets the document title for a dashboard view ("Appointments · Owner · FreshFades"). */
export function useDashboardTitle(view: string, role: string) {
    useEffect(() => {
        document.title = `${view} · ${role} · ${SITE}`
    }, [view, role])
}

/** Looks for a rendered page heading; hidden ones (display: none) don't count. */
function findPageHeading(): HTMLElement | null {
    for (const heading of Array.from(document.querySelectorAll<HTMLElement>("h1"))) {
        if (heading.getClientRects().length > 0) return heading
    }
    return null
}

/**
 * On every route change: updates the document title and, once the new page has rendered (lazy pages load
 * after the route flips), moves focus to its h1 without scrolling. The first load is left alone, and so is
 * a page that has already placed focus somewhere itself.
 */
export function useRouteEffects(route: Route) {
    const previousRoute = useRef(route)

    useEffect(() => {
        if (route !== "manager" && route !== "owner") document.title = ROUTE_TITLES[route]

        if (previousRoute.current === route) return
        previousRoute.current = route

        let done = false
        const focusHeading = () => {
            if (done) return
            // A form field that already has focus (autofocus on the new page) is left alone.
            const active = document.activeElement
            if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement) {
                done = true
                return
            }
            const heading = findPageHeading()
            if (!heading) return
            done = true
            if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1
            heading.focus({ preventScroll: true })
        }

        focusHeading()
        const root = document.getElementById("root")
        const observer = new MutationObserver(focusHeading)
        if (root) observer.observe(root, { childList: true, subtree: true })
        const giveUp = window.setTimeout(() => observer.disconnect(), 4000)
        return () => {
            window.clearTimeout(giveUp)
            observer.disconnect()
        }
    }, [route])
}
