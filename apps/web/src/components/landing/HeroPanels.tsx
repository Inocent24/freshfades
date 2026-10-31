import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { HERO_PANELS, HERO_TIMING, TONE_CLASS } from "./hero.config"

const N = HERO_PANELS.length
const T = HERO_TIMING

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
// Wrap a float offset into [-N/2, N/2).
const wrap = (v: number) => ((((v + N / 2) % N) + N) % N) - N / 2

/** CSS transform + opacity for a panel at float offset `o` from the centre, fold angle in degrees. */
function layout(o: number, angleDeg: number, spineGap: number = T.spineGap, visibleRange: number = T.visibleRange) {
    const a = Math.abs(o)
    const s = Math.sign(o)
    const theta = ((angleDeg * Math.min(a, 1)) * Math.PI) / 180
    const cos = Math.cos(theta)
    const sin = Math.sin(theta)
    let x: number
    let z: number
    if (a <= 1) {
        x = s * a * 0.5 * (1 + cos)
        z = -a * 0.5 * sin
    } else {
        x = s * (0.5 * (1 + cos) + (a - 1) * spineGap)
        z = -0.5 * sin - (a - 1) * 0.06
    }
    const rotY = -s * ((theta * 180) / Math.PI)
    const opacity = a <= visibleRange ? 1 : clamp01(1 - (a - visibleRange) / T.fadeRange)
    // Only the front panel carries its word: it fades out as the panel turns away, before the
    // neighbouring panel can slide over it. Same rule in the still (reduced-motion) layout.
    const wordOpacity = clamp01(1 - (a - 0.55) / 0.45)
    return {
        transform: `translate3d(calc(var(--pw) * ${x}), 0, calc(var(--pw) * ${z})) rotateY(${rotY}deg)`,
        opacity,
        wordOpacity,
    }
}

/** Panel offsets and fold angle at a given elapsed time. */
function frame(elapsed: number) {
    const cycle = T.holdMs + T.moveMs
    const step = Math.floor(elapsed / cycle)
    const within = elapsed % cycle
    const angle = T.sideAngleDeg + T.breatheDeg * Math.sin((2 * Math.PI * elapsed) / T.breathePeriodMs)
    // Every panel's staggered start plus its travel must fit inside moveMs, or panels far from
    // the centre would still be mid-flight at the next step and snap.
    const maxDelay = (N / 2) * T.staggerMs
    const travel = Math.max(1, T.moveMs - maxDelay)
    const offsets = HERO_PANELS.map((_, i) => {
        const base = wrap(i - step)
        const p = easeInOutCubic(clamp01((within - T.holdMs - Math.abs(base) * T.staggerMs) / travel))
        return wrap(base - p)
    })
    return { offsets, angle }
}

const STATIC = frame(0)

/** `className` sets the stage height; it must live on this element because `--pw` is defined by `.hero-stage`. */
export function HeroPanels({ className }: { className?: string }) {
    const stageRef = useRef<HTMLDivElement>(null)
    const itemRefs = useRef<(HTMLLIElement | null)[]>([])
    // The text layer (kicker + word) of each type panel; only the front panel shows it.
    const wordRefs = useRef<(HTMLDivElement | null)[]>([])

    useEffect(() => {
        const stage = stageRef.current
        if (!stage) return

        const narrowMq = window.matchMedia("(max-width: 1023px)")
        let spineGap: number = T.spineGap
        let visibleRange: number = T.visibleRange
        const readNarrow = () => {
            spineGap = narrowMq.matches ? T.spineGapNarrow : T.spineGap
            visibleRange = narrowMq.matches ? T.visibleRangeNarrow : T.visibleRange
        }
        readNarrow()

        // `still` = reduced-motion layout: words show on the front panel and its two hinged
        // neighbours (nothing covers them) and are not rendered on the panels further out.
        const apply = (elapsed: number, still = false) => {
            const { offsets, angle } = frame(elapsed)
            offsets.forEach((o, i) => {
                const el = itemRefs.current[i]
                if (!el) return
                const l = layout(o, angle, spineGap, visibleRange)
                el.style.transform = l.transform
                el.style.opacity = String(l.opacity)
                // A fully faded panel can still sit over the headline; hide it so it can't catch clicks or selection.
                el.style.visibility = l.opacity < 0.01 ? "hidden" : ""
                const word = wordRefs.current[i]
                if (word) {
                    word.hidden = still && Math.abs(o) > 1.05
                    // Opacity goes on each line (not the wrapper) so every text node reports its own fade.
                    const textOpacity = still ? "1" : String(l.wordOpacity)
                    for (const line of word.children) (line as HTMLElement).style.opacity = textOpacity
                }
            })
        }

        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        let elapsed = 0
        let raf = 0
        let last = 0
        let onScreen = false

        const tick = (now: number) => {
            const dt = Math.min(50, now - last)
            last = now
            elapsed += dt
            apply(elapsed)
            raf = requestAnimationFrame(tick)
        }
        const stop = () => {
            if (raf) cancelAnimationFrame(raf)
            raf = 0
        }
        const sync = () => {
            stop()
            if (mq.matches) {
                elapsed = 0
                apply(0, true)
                return
            }
            if (onScreen) {
                last = performance.now()
                raf = requestAnimationFrame(tick)
            }
        }

        const io = new IntersectionObserver((entries) => {
            onScreen = entries.some((e) => e.isIntersecting)
            sync()
        })
        io.observe(stage)
        const onNarrowChange = () => {
            readNarrow()
            sync()
        }
        mq.addEventListener("change", sync)
        narrowMq.addEventListener("change", onNarrowChange)
        sync()

        return () => {
            stop()
            io.disconnect()
            mq.removeEventListener("change", sync)
            narrowMq.removeEventListener("change", onNarrowChange)
        }
    }, [])

    return (
        <div ref={stageRef} className={cn("hero-stage relative w-full", className)}>
            <ul aria-label="FreshFades styles and services" className="absolute inset-0 [transform-style:preserve-3d]">
                {HERO_PANELS.map((panel, i) => {
                    const tone = TONE_CLASS[panel.tone]
                    const l = layout(STATIC.offsets[i], STATIC.angle)
                    return (
                        <li
                            key={panel.id}
                            ref={(el) => {
                                itemRefs.current[i] = el
                            }}
                            className={cn(
                                "hero-panel absolute left-1/2 top-1/2 overflow-hidden rounded-[4px]",
                                tone.bg,
                                tone.fg,
                            )}
                            style={{ transform: l.transform, opacity: l.opacity, visibility: l.opacity < 0.01 ? "hidden" : undefined }}
                        >
                            {panel.image ? (
                                <img
                                    src={panel.image.src}
                                    alt={panel.image.alt}
                                    width={600}
                                    height={900}
                                    loading={i === 1 ? "eager" : "lazy"}
                                    decoding="async"
                                    className="h-full w-full object-cover grayscale contrast-125 mix-blend-multiply"
                                    style={{
                                        objectPosition: panel.image.focus ?? "50% 50%",
                                        scale: String(panel.image.zoom ?? 1),
                                        transformOrigin: panel.image.focus ?? "50% 50%",
                                    }}
                                />
                            ) : (
                                <div
                                    ref={(el) => {
                                        wordRefs.current[i] = el
                                    }}
                                    className="flex h-full flex-col justify-between p-[calc(var(--pw)*0.07)]"
                                >
                                    <span
                                        className="hp-kicker !text-[length:max(13px,calc(var(--pw)*0.075))] font-semibold leading-tight"
                                        style={{ opacity: l.wordOpacity }}
                                    >
                                        {panel.kicker ?? ""}
                                    </span>
                                    <span className="hp-word font-condensed uppercase leading-[0.85]" style={{ opacity: l.wordOpacity }}>
                                        {panel.word}
                                    </span>
                                </div>
                            )}
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
