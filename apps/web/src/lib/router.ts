import { useSyncExternalStore } from "react"

export type Route =
    | "home"
    | "services"
    | "gallery"
    | "locations"
    | "shop"
    | "login"
    | "admin"
    | "book"
    | "manager"
    | "owner"
    | "reset-password"
    | "change-password"
    | "privacy-policy"
    | "terms"
    | "about"

const PATH_TO_ROUTE: Record<string, Route> = {
    "/services": "services",
    "/gallery": "gallery",
    "/locations": "locations",
    "/shop": "shop",
    "/login": "login",
    "/admin": "admin",
    "/book": "book",
    "/manager": "manager",
    "/owner": "owner",
    "/change-password": "change-password",
    "/privacy-policy": "privacy-policy",
    "/terms": "terms",
    "/about": "about",
}

// Reset links stay in the hash: emails point there, and the token after "#" is never sent to a server.
const RESET_PREFIX = "#/reset-password/"

function routeFromPath(pathname: string): Route {
    const path = pathname.replace(/\/+$/, "").replace(/\.html$/, "")
    return PATH_TO_ROUTE[path] ?? "home"
}

export function currentRoute(): Route {
    if (window.location.hash.startsWith(RESET_PREFIX)) return "reset-password"
    return routeFromPath(window.location.pathname)
}

/** The token in #/reset-password/:token. */
export function resetPasswordToken(): string {
    return window.location.hash.split("?")[0].split("/")[2] ?? ""
}

/** The address of a route, with an optional query ("view=mobile"). */
export function routeHref(route: Route, query?: string): string {
    const path = route === "home" ? "/" : `/${route}`
    return query ? `${path}?${query}` : path
}

const listeners = new Set<() => void>()

/** pushState and replaceState fire no event, so subscribers are told directly. */
function notify() {
    listeners.forEach((listener) => listener())
}

export function navigate(route: Route, query?: string) {
    const href = routeHref(route, query)
    const { pathname, search, hash } = window.location
    if (hash || pathname + search !== href) {
        window.history.pushState(null, "", href)
        notify()
    }
    window.scrollTo(0, 0)
}

/** Goes to a route without adding a history entry. */
export function replaceRoute(route: Route) {
    window.history.replaceState(null, "", routeHref(route))
    notify()
}

/** Turns an old "#/services?view=mobile" link into the real address, keeping any query. */
function upgradeHashAddress() {
    const { hash, search } = window.location
    if (!hash.startsWith("#/") || hash.startsWith(RESET_PREFIX)) return
    const [path, ...rest] = hash.slice(1).split("?")
    const query = [search.slice(1), rest.join("?")].filter(Boolean).join("&")
    window.history.replaceState(window.history.state, "", routeHref(routeFromPath(path), query))
}

// Before the first render, and ahead of every subscriber's own hashchange listener.
upgradeHashAddress()
window.addEventListener("hashchange", upgradeHashAddress)

function subscribe(onChange: () => void) {
    listeners.add(onChange)
    window.addEventListener("popstate", onChange)
    window.addEventListener("hashchange", onChange)
    return () => {
        listeners.delete(onChange)
        window.removeEventListener("popstate", onChange)
        window.removeEventListener("hashchange", onChange)
    }
}

export function useRoute(): Route {
    return useSyncExternalStore(subscribe, currentRoute)
}

/** The current query, without the "?". */
export function currentQuery(): string {
    return window.location.search.slice(1)
}

/** Query params of the current address, e.g. "/services?view=mobile". */
export function useRouteQuery(): URLSearchParams {
    return new URLSearchParams(useSyncExternalStore(subscribe, currentQuery))
}
