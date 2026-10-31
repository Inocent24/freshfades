import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { HERO_PANELS, HERO_TIMING, TONE_CLASS } from "./hero.config"

const T = HERO_TIMING
// The photos repeat round the strip so it always reaches past the edges of the stage: the
// ends of the strip (where a panel wraps from one side to the other) are never on screen.
const MIN_PANELS = 16
const COPIES = Math.ceil(MIN_PANELS / HERO_PANELS.length)
const PANELS = Array.from({ length: COPIES }, (_, copy) => HERO_PANELS.map((panel) => ({ ...panel, copy }))).flat()
const N = PANELS.length

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
// Wrap a float offset into [-N/2, N/2).
const wrap = (v: number) => ((((v + N / 2) % N) + N) % N) - N / 2

// 0 at the front, 1 once a panel is a full step away; eased so panels settle into their fold
// instead of stopping dead at it.
const foldEase = (o: number) => Math.sin((Math.PI / 2) * Math.min(Math.abs(o), 1))
const foldRad = (o: number, angleDeg: number) => (angleDeg * foldEase(o) * Math.PI) / 180
// Panels further out than this are off-stage: they are hidden so the browser doesn't animate them.
const HIDE_BEYOND = 3.5
// Photos travel from positive offsets (waiting on the right) to negative (leaving on the left).
// The photo on show arrives already larger, keeps growing the whole time it is at the front,
// peaks just before it leaves (offset `frontPeakAt`), then eases back to normal size as it
// turns away and rejoins the rotation.
function scaleAt(o: number) {
    const peak = T.frontPeakAt
    let w = 0
    if (o >= peak && o < 1) w = 0.5 * (1 + Math.cos((Math.PI * (o - peak)) / (1 - peak)))
    else if (o < peak && o > -1) w = 0.5 * (1 + Math.cos((Math.PI * (peak - o)) / (1 + peak)))
    return 1 + (T.frontScale - 1) * w
}

/**
 * CSS transform + opacity for every panel, given each panel's float offset from the centre and
 * the fold angle in degrees. Panels are laid edge to edge: each panel's on-screen width is
 * cos(its fold angle) times its scale, and its centre sits half a width past its neighbour's edge, so no gap
 * opens between panels at any point of the turn.
 */
function layout(offsets: number[], angleDeg: number) {
    const order = offsets.map((_, i) => i).sort((p, q) => offsets[p] - offsets[q])
    const width = offsets.map((o) => Math.cos(foldRad(o, angleDeg)) * scaleAt(o))
    const x = new Array<number>(offsets.length)
    // Anchor the panel nearest the centre: the strip's midpoint (offset 0) lies on it at x = 0.
    let c = 0
    order.forEach((idx, k) => {
        if (Math.abs(offsets[idx]) < Math.abs(offsets[order[c]])) c = k
    })
    x[order[c]] = offsets[order[c]] * width[order[c]]
    for (let k = c + 1; k < order.length; k++) {
        const prev = order[k - 1]
        x[order[k]] = x[prev] + (width[prev] + width[order[k]]) / 2
    }
    for (let k = c - 1; k >= 0; k--) {
        const next = order[k + 1]
        x[order[k]] = x[next] - (width[next] + width[order[k]]) / 2
    }

    return offsets.map((o, i) => {
        const a = Math.abs(o)
        const s = Math.sign(o)
        const theta = foldRad(o, angleDeg)
        // Depth eases in and out (no sudden change of direction at the front or at the fold).
        const depthEase = (1 - Math.cos(Math.PI * Math.min(a, 1))) / 2
        const z = -0.5 * Math.sin((angleDeg * Math.PI) / 180) * depthEase - Math.max(0, a - 1) * 0.06
        const rotY = -s * ((theta * 180) / Math.PI)
        // Only the front panel carries its word: it fades out as the panel turns away, before the
        // neighbouring panel can slide over it. Same rule in the still (reduced-motion) layout.
        const wordOpacity = clamp01(1 - (a - 0.55) / 0.45)
        return {
            transform: `translate3d(calc(var(--pw) * ${x[i]}), 0, calc(var(--pw) * ${z})) rotateY(${rotY}deg) scale(${scaleAt(o)})`,
            hidden: a > HIDE_BEYOND,
            wordOpacity,
        }
    })
}

/** Panel offsets and fold angle at a given elapsed time: a continuous turn with no pauses. */
function frame(elapsed: number) {
    const angle = T.sideAngleDeg
    // The turn never stops, but it slows while a photo is at the front and speeds through the
    // hand-over, so one photo is clearly at the front most of the time. Speed varies between
    // (1 - frontLinger) and (1 + frontLinger) times the average.
    const t = elapsed / T.panelMs
    const travelled = t - (T.frontLinger / (2 * Math.PI)) * Math.sin(2 * Math.PI * t)
    const offsets = PANELS.map((_, i) => wrap(i - travelled))
    return { offsets, angle }
}

const STATIC = frame(0)
const STATIC_LAYOUT = layout(STATIC.offsets, STATIC.angle)

/** `className` sets the stage height; it must live on this element because `--pw` is defined by `.hero-stage`. */
export function HeroPanels({ className }: { className?: string }) {
    const stageRef = useRef<HTMLDivElement>(null)
    const itemRefs = useRef<(HTMLLIElement | null)[]>([])
    // The text layer (kicker + word) of each type panel; only the front panel shows it.
    const wordRefs = useRef<(HTMLDivElement | null)[]>([])

    useEffect(() => {
        const stage = stageRef.current
        if (!stage) return

        // `still` = reduced-motion layout: words show on the front panel and its two hinged
        // neighbours (nothing covers them) and are not rendered on the panels further out.
        const apply = (elapsed: number, still = false) => {
            const { offsets, angle } = frame(elapsed)
            const layouts = layout(offsets, angle)
            offsets.forEach((o, i) => {
                const el = itemRefs.current[i]
                if (!el) return
                const l = layouts[i]
                el.style.transform = l.transform
                el.style.visibility = l.hidden ? "hidden" : ""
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
        mq.addEventListener("change", sync)
        sync()

        return () => {
            stop()
            io.disconnect()
            mq.removeEventListener("change", sync)
        }
    }, [])

    return (
        // On desktop the stage clips the strip's sides to a fixed edge beside the headline (top and
        // bottom stay open so the growing front photo is never trimmed); on phones the strip runs
        // to the screen edges.
        <div ref={stageRef} className={cn("hero-stage relative w-full lg:overflow-x-clip", className)}>
            <ul aria-label="FreshFades styles and services" className="absolute inset-0 [transform-style:preserve-3d]">
                {PANELS.map((panel, i) => {
                    const tone = TONE_CLASS[panel.tone]
                    const l = STATIC_LAYOUT[i]
                    return (
                        <li
                            key={`${panel.id}-${panel.copy}`}
                            // Repeats of a photo are decoration; screen readers hear each photo once.
                            aria-hidden={panel.copy > 0 || undefined}
                            ref={(el) => {
                                itemRefs.current[i] = el
                            }}
                            className={cn(
                                "hero-panel absolute left-1/2 top-1/2 overflow-hidden rounded-[4px]",
                                // Photo panels show the image in its own colours: no tone fill behind it.
                                panel.image ? "bg-ff-ink" : [tone.bg, tone.fg],
                            )}
                            style={{ transform: l.transform, visibility: l.hidden ? "hidden" : undefined }}
                        >
                            {panel.image ? (
                                <img
                                    src={panel.image.src}
                                    alt={panel.copy > 0 ? "" : panel.image.alt}
                                    width={600}
                                    height={900}
                                    loading={Math.abs(STATIC.offsets[i]) <= 1 ? "eager" : "lazy"}
                                    decoding="async"
                                    className="h-full w-full object-cover object-center"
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
