import { useSyncExternalStore } from "react"

export type Route = "home" | "services" | "gallery" | "locations" | "shop" | "login" | "book" | "manager" | "owner" | "try-on"

const HASH_TO_ROUTE: Record<string, Route> = {
    "#/services": "services",
    "#/gallery": "gallery",
    "#/locations": "locations",
    "#/shop": "shop",
    "#/login": "login",
    "#/book": "book",
    "#/manager": "manager",
    "#/owner": "owner",
    "#/try-on": "try-on",
}

export function currentRoute(): Route {
    return HASH_TO_ROUTE[window.location.hash.split("?")[0]] ?? "home"
}

export function navigate(route: Route, query?: string) {
    const base = route === "home" ? "#/" : `#/${route}`
    window.location.hash = query ? `${base}?${query}` : base
    window.scrollTo(0, 0)
}

function subscribe(onChange: () => void) {
    window.addEventListener("hashchange", onChange)
    return () => window.removeEventListener("hashchange", onChange)
}

export function useRoute(): Route {
    return useSyncExternalStore(subscribe, currentRoute)
}

function currentHashQuery(): string {
    return window.location.hash.split("?")[1] ?? ""
}

/** Query params carried after the hash route, e.g. "#/services?view=mobile". */
export function useHashQuery(): URLSearchParams {
    return new URLSearchParams(useSyncExternalStore(subscribe, currentHashQuery))
}
