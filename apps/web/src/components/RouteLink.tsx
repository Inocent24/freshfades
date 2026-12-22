import type { ComponentProps, MouseEvent } from "react"
import { navigate, routeHref, type Route } from "@/lib/router"

type RouteLinkProps = Omit<ComponentProps<"a">, "href"> & {
    route: Route
    query?: string
    /** Runs on a plain click in place of going straight to the route. */
    onNavigate?: () => void
}

/** A real link to a route. A plain click stays in the app; open-in-new-tab and the like work as normal. */
export function RouteLink({ route, query, onNavigate, onClick, ...props }: RouteLinkProps) {
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event)
        if (event.defaultPrevented || event.button !== 0) return
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        if (onNavigate) onNavigate()
        else navigate(route, query)
    }

    return <a {...props} href={routeHref(route, query)} onClick={handleClick} />
}
