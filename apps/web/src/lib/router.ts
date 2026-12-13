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
    | "try-on"
    | "reset-password"
    | "change-password"
    | "privacy-policy"
    | "terms"
    | "about"

const HASH_TO_ROUTE: Record<string, Route> = {
    "#/services": "services",
    "#/gallery": "gallery",
    "#/locations": "locations",
    "#/shop": "shop",
    "#/login": "login",
    "#/admin": "admin",
    "#/book": "book",
    "#/manager": "manager",
    "#/owner": "owner",
    "#/try-on": "try-on",
    "#/change-password": "change-password",
    "#/privacy-policy": "privacy-policy",
    "#/terms": "terms",
    "#/about": "about",
}

export function currentRoute(): Route {
    const hash = window.location.hash.split("?")[0]
    if (hash.startsWith("#/reset-password/")) return "reset-password"
    return HASH_TO_ROUTE[hash] ?? "home"
}

/** Third hash segment for #/reset-password/:token routes. */
export function resetPasswordToken(): string {
    return window.location.hash.split("?")[0].split("/")[2] ?? ""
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
