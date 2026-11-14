import { useEffect, type RefObject } from "react"

const SELECTOR = ".neu-raised, .ff-tile, .ff-frame"

/** Cards inside `root` start flat and rise to full neumorphic depth as they scroll into view, and flatten
 *  again once fully out of view, so the depth change shows in both scroll directions. Off for reduced motion. */
export function useRiseOnScroll(root: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const container = root.current
        if (!container) return
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        if (!("IntersectionObserver" in window)) return

        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const el = entry.target as HTMLElement
                    // Rise once a fifth of the card is showing, or (for cards taller than the screen) once it
                    // fills a fifth of the screen.
                    const screen = entry.rootBounds?.height ?? window.innerHeight
                    const enough =
                        entry.intersectionRatio >= 0.2 || entry.intersectionRect.height >= screen * 0.2
                    if (entry.isIntersecting && enough) el.dataset.rise = "up"
                    else if (!entry.isIntersecting) el.dataset.rise = "flat"
                }
            },
            { threshold: [0, 0.05, 0.1, 0.2], rootMargin: "0px 0px -6% 0px" },
        )
        // Track what THIS run observes. Checking `data-rise` instead breaks under React StrictMode's
        // double-run: the first run marks cards and disconnects, the second would then skip them all.
        const watched = new WeakSet<Element>()
        const watch = (el: Element) => {
            const node = el as HTMLElement
            if (watched.has(node) || node.closest(".ff-solid, .ff-side")) return
            watched.add(node)
            node.dataset.rise ??= "flat"
            io.observe(node)
        }
        container.querySelectorAll(SELECTOR).forEach(watch)
        const mo = new MutationObserver((records) => {
            for (const record of records)
                record.addedNodes.forEach((n) => {
                    if (!(n instanceof Element)) return
                    if (n.matches(SELECTOR)) watch(n)
                    n.querySelectorAll(SELECTOR).forEach(watch)
                })
        })
        mo.observe(container, { childList: true, subtree: true })
        return () => {
            io.disconnect()
            mo.disconnect()
        }
    }, [root])
}
