import { useSyncExternalStore } from "react"

/** Tracks a CSS media query (e.g. "(min-width: 768px)"); false on the server. */
export function useMediaQuery(query: string): boolean {
    return useSyncExternalStore(
        (onChange) => {
            const list = window.matchMedia(query)
            list.addEventListener("change", onChange)
            return () => list.removeEventListener("change", onChange)
        },
        () => window.matchMedia(query).matches,
        () => false,
    )
}
