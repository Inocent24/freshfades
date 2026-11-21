import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// "Magnifying Glass Focus": the word starts blurred, a lens sweeps across it,
// each letter snaps sharp as the lens passes, and the lens shows a magnified copy.
// Plays once on load; reduced-motion users get the sharp word straight away.

const START_DELAY_MS = 450
const SWEEP_MS = 1900
const EXIT_MS = 350
const MAGNIFY = 1.35

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function FocusWord({ text, className = "" }: { text: string; className?: string }) {
    const wrapRef = useRef<HTMLSpanElement>(null)
    const letterRefs = useRef<(HTMLSpanElement | null)[]>([])
    const lensRef = useRef<HTMLSpanElement>(null)
    const cloneRef = useRef<HTMLSpanElement>(null)
    const [mode, setMode] = useState<"pending" | "running" | "done">("pending")

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setMode("done")
            return
        }

        let raf = 0
        let start = 0
        let exitTimer = 0
        const timer = window.setTimeout(() => {
            setMode("running")
            raf = requestAnimationFrame(function frame(now) {
                const wrap = wrapRef.current
                const lens = lensRef.current
                const clone = cloneRef.current
                if (!wrap || !lens || !clone) {
                    raf = requestAnimationFrame(frame)
                    return
                }
                if (!start) start = now

                // Measured every frame so the fluid (vw-based) heading size can change mid-sweep.
                const w = wrap.offsetWidth
                const h = wrap.offsetHeight
                const d = h * 1.05
                const r = d / 2
                const elapsed = now - start
                const p = easeInOut(Math.min(elapsed / SWEEP_MS, 1))
                // The lens travels from just before the first letter to just past the last.
                const cx = -r * 0.4 + p * (w + r * 0.8)

                lens.style.width = `${d}px`
                lens.style.height = `${d}px`
                lens.style.transform = `translate(${cx - r}px, ${h / 2 - r}px)`
                clone.style.transform = `translate(${r - cx * MAGNIFY}px, ${r - (h / 2) * MAGNIFY}px) scale(${MAGNIFY})`

                letterRefs.current.forEach((el) => {
                    if (el && !el.dataset.sharp && cx >= el.offsetLeft + el.offsetWidth / 2) {
                        el.dataset.sharp = "1"
                    }
                })

                if (elapsed < SWEEP_MS) {
                    raf = requestAnimationFrame(frame)
                } else {
                    letterRefs.current.forEach((el) => el && (el.dataset.sharp = "1"))
                    lens.style.opacity = "0"
                    exitTimer = window.setTimeout(() => setMode("done"), EXIT_MS)
                }
            })
        }, START_DELAY_MS)

        return () => {
            window.clearTimeout(timer)
            window.clearTimeout(exitTimer)
            cancelAnimationFrame(raf)
        }
    }, [])

    return (
        <span ref={wrapRef} className={cn("relative inline-block", className)}>
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">
                {Array.from(text).map((ch, i) => (
                    <span
                        key={i}
                        ref={(el) => {
                            letterRefs.current[i] = el
                        }}
                        data-sharp={mode === "done" ? "1" : undefined}
                        className="inline-block opacity-40 blur-[0.06em] transition-[filter,opacity] duration-300 ease-out data-[sharp]:opacity-100 data-[sharp]:blur-none"
                    >
                        {ch}
                    </span>
                ))}
            </span>

            {mode === "running" && (
                <span
                    ref={lensRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 z-10 block transition-opacity duration-300"
                >
                    {/* Handle, angled down-right from the rim. */}
                    <span className="absolute left-[85%] top-[85%] block h-[0.09em] w-[0.42em] origin-left rotate-45 rounded-full bg-ff-ink" />
                    <span className="absolute inset-0 block overflow-hidden rounded-full bg-background shadow-[inset_0_0_0_0.045em_var(--color-ff-ink),0_0.05em_0.18em_rgba(0,0,0,0.18)]">
                        <span ref={cloneRef} className="absolute left-0 top-0 block origin-top-left whitespace-nowrap">
                            {text}
                        </span>
                        {/* Glass highlight. */}
                        <span className="absolute inset-0 block rounded-full bg-[radial-gradient(circle_at_32%_28%,rgba(255,255,255,0.45),transparent_45%)]" />
                    </span>
                </span>
            )}
        </span>
    )
}
