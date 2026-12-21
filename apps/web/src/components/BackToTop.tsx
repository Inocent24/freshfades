import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

/** Back to the top (owner, 2026-11-23: on every page of every project). Round Hyper Cobalt button bottom-right, shown
 *  after one screen of scrolling; teal with ink arrow on hover. Smooth scroll unless the OS asks for reduced motion. */
export function BackToTop() {
    const [shown, setShown] = useState(false)

    useEffect(() => {
        const update = () => setShown(window.scrollY > window.innerHeight)
        update()
        window.addEventListener("scroll", update, { passive: true })
        return () => window.removeEventListener("scroll", update)
    }, [])

    const toTop = () => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
    }

    return (
        <button
            type="button"
            onClick={toTop}
            aria-label="Back to the top"
            data-back-to-top
            tabIndex={shown ? 0 : -1}
            className={cn(
                "fixed bottom-5 right-5 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-ff-cobalt text-ff-porcelain shadow-[0_8px_24px_rgba(11,18,21,0.3)] ring-1 ring-white/25 transition-[opacity,transform,background-color,color] duration-200 ease-out hover:bg-ff-teal hover:text-ff-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-teal motion-reduce:transition-none md:bottom-8 md:right-8",
                shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
            )}
        >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M12 19V5M5 12l7-7 7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </button>
    )
}
