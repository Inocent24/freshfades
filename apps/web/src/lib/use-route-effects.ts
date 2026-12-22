import { useEffect, useRef } from "react"
import type { Route } from "@/lib/router"
import { PAGE_META, pageUrl, type PublicRoute } from "@/constants/page-meta"

const SITE = "FreshFades"

/** Titles for the account routes. Public pages take theirs from PAGE_META; the dashboards set their own, per view. */
const ACCOUNT_TITLES: Record<Exclude<Route, PublicRoute | "manager" | "owner">, string> = {
    login: `Sign in · ${SITE}`,
    admin: `Sign in · ${SITE}`,
    "reset-password": `Reset password · ${SITE}`,
    "change-password": `Change password · ${SITE}`,
}

function isPublicRoute(route: Route): route is PublicRoute {
    return route in PAGE_META
}

function setContent(selector: string, value: string) {
    document.head.querySelector(selector)?.setAttribute("content", value)
}

/** Keeps the description, canonical and sharing tags in step with the page. Only public pages have a canonical. */
function updatePageTags(route: Route) {
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!isPublicRoute(route)) {
        canonical?.remove()
        return
    }
    const { title, description } = PAGE_META[route]
    const url = pageUrl(route)
    if (!canonical) {
        canonical = document.createElement("link")
        canonical.rel = "canonical"
        document.head.appendChild(canonical)
    }
    canonical.href = url
    setContent('meta[name="description"]', description)
    setContent('meta[property="og:title"]', title)
    setContent('meta[property="og:description"]', description)
    setContent('meta[property="og:url"]', url)
    setContent('meta[name="twitter:title"]', title)
    setContent('meta[name="twitter:description"]', description)
    setContent('meta[name="twitter:url"]', url)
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
 * On every route change: updates the document title and page tags and, once the new page has rendered (lazy pages load
 * after the route flips), moves focus to its h1 without scrolling. The first load is left alone, and so is
 * a page that has already placed focus somewhere itself.
 */
export function useRouteEffects(route: Route) {
    const previousRoute = useRef(route)

    useEffect(() => {
        if (isPublicRoute(route)) document.title = PAGE_META[route].title
        else if (route !== "manager" && route !== "owner") document.title = ACCOUNT_TITLES[route]
        updatePageTags(route)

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
