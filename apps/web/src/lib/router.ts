import { useSyncExternalStore } from "react"

/** Pages with a real route. Gallery and Shop join this union when they're built. */
export type Route = "home" | "services" | "locations" | "login" | "book"

const HASH_TO_ROUTE: Record<string, Route> = {
    "#/services": "services",
    "#/locations": "locations",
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
