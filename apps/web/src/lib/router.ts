import { useSyncExternalStore } from "react"

export type Route = "home" | "services" | "gallery" | "locations" | "shop" | "login" | "book"

const HASH_TO_ROUTE: Record<string, Route> = {
    "#/services": "services",
    "#/gallery": "gallery",
    "#/locations": "locations",
    "#/shop": "shop",
    "#/login": "login",
    "#/book": "book",
}

export function currentRoute(): Route {
    return HASH_TO_ROUTE[window.location.hash] ?? "home"
}

export function navigate(route: Route) {
    window.location.hash = route === "home" ? "#/" : `#/${route}`
    window.scrollTo(0, 0)
}

function subscribe(onChange: () => void) {
    window.addEventListener("hashchange", onChange)
    return () => window.removeEventListener("hashchange", onChange)
}

export function useRoute(): Route {
    return useSyncExternalStore(subscribe, currentRoute)
}
