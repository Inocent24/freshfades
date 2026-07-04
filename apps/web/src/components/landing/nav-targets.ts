/** Home-page sections reachable from nav/footer links; null = page not built yet (no-op). */
export type NavTarget = "top" | "services" | "branches" | "tryon" | null

export function scrollToTarget(target: NavTarget) {
    if (target === null) return
    if (target === "top") {
        window.scrollTo({ top: 0, behavior: "smooth" })
        return
    }
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth" })
}
