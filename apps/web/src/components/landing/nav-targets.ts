import { currentRoute, navigate, type Route } from "@/lib/router"

/** Sections on the home page reachable by scroll. */
export type HomeSection = "top" | "services" | "branches"

/**
 * A nav destination: a routed page, a home-page section, or null for
 * pages that aren't built yet (no-op).
 */
export type NavTarget = { route: Route } | { section: HomeSection } | null

/** The page a nav target leads to; home-page sections are on "home". */
export function targetRoute(target: NavTarget): Route {
    return target && "route" in target ? target.route : "home"
}

function scrollToSection(section: HomeSection) {
    if (section === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" })
        return
    }
    document.getElementById(section)?.scrollIntoView({ behavior: "smooth" })
}

export function goToTarget(target: NavTarget) {
    if (target === null) return
    if ("route" in target) {
        navigate(target.route)
        return
    }
    if (currentRoute() !== "home") {
        navigate("home")
        // Let the home page mount before scrolling to the section.
        setTimeout(() => scrollToSection(target.section), 120)
    } else {
        scrollToSection(target.section)
    }
}
