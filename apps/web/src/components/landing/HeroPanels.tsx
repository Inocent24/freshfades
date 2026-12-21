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

// Horizontal position of a panel as a fixed, smooth function of its own offset: the running sum
// of panel widths (cos of the fold) from the centre out. Each photo follows its own path at an
// even pace, so the motion of one panel never ripples into the others (which made the side
// photos surge and slow every step). SPACING < 1 tucks each panel slightly behind its inner
// neighbour; 0.78 is the largest value that never opens a gap anywhere along the path.
const SPACING = 0.78
const PATH_STEPS = 1000
const PATH = (() => {
    const w = (u: number) => Math.cos(foldRad(u, T.sideAngleDeg))
    const table = [0]
    for (let j = 1; j <= PATH_STEPS; j++) {
        const u0 = (j - 1) / PATH_STEPS
        const u1 = j / PATH_STEPS
        table.push(table[j - 1] + ((w(u0) + w(u1)) / 2) * (u1 - u0))
    }
    return table
})()
function pathX(o: number) {
    const a = Math.abs(o)
    let d: number
    if (a >= 1) {
        d = PATH[PATH_STEPS] + (a - 1) * Math.cos(foldRad(1, T.sideAngleDeg))
    } else {
        const f = a * PATH_STEPS
        const j = Math.floor(f)
        d = PATH[j] + (PATH[Math.min(j + 1, PATH_STEPS)] - PATH[j]) * (f - j)
    }
    return Math.sign(o) * SPACING * d
}

/**
 * Transform values for every panel, given each panel's float offset from the centre and the
 * fold angle in degrees.
 */
function layout(offsets: number[], angleDeg: number) {
    return offsets.map((o) => {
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
            x: pathX(o),
            z,
            rotY,
            scale: scaleAt(o),
            wordOpacity,
        }
    })
}

/** Panel offsets and fold angle at a given elapsed time: a continuous turn with no pauses. */
function frame(elapsed: number) {
    const angle = T.sideAngleDeg
    // One constant speed: the turn never slows, speeds up or stops.
    const travelled = elapsed / T.panelMs
    const offsets = PANELS.map((_, i) => wrap(i - travelled))
    return { offsets, angle }
}

/** How wide the photo is drawn at its largest, for the browser to choose a file: the panel width
 * (`--pw` in index.css) times `frontScale`, and wider for photos that object-cover crops at the sides
 * of the 2:3 panel. Every copy of a photo gets the same value, so all of them load the same file. */
function photoSizes({ width, height }: { width: number; height: number }) {
    const cover = Math.max(1, (1.5 * width) / height) * T.frontScale
    const at = (size: number, unit: string) => `${+(size * cover).toFixed(2)}${unit}`
    return `(min-width: 1024px) min(${at(18.5, "vw")}, ${at(35, "svh")}, ${at(20, "rem")}), min(${at(40, "vw")}, ${at(30, "svh")})`
}

type PanelLayout = ReturnType<typeof layout>[number]

/** Transform for a panel. With `pw` (panel width in px) the values are plain pixels, which the
 * browser applies without re-resolving CSS variables every frame; without it (first render,
 * before the panel is measured) they scale with `--pw`. */
function toTransform(l: PanelLayout, pw?: number) {
    const x = pw ? `${(l.x * pw).toFixed(2)}px` : `calc(var(--pw) * ${l.x})`
    const z = pw ? `${(l.z * pw).toFixed(2)}px` : `calc(var(--pw) * ${l.z})`
    return `translate3d(${x}, 0, ${z}) rotateY(${l.rotY.toFixed(3)}deg) scale(${l.scale.toFixed(4)})`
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
        // Panel width in px, kept current as the stage resizes.
        let pw = 0
        const measure = () => {
            pw = itemRefs.current[0]?.offsetWidth ?? 0
        }
        measure()

        const apply = (elapsed: number, still = false) => {
            const { offsets, angle } = frame(elapsed)
            const layouts = layout(offsets, angle)
            offsets.forEach((o, i) => {
                const el = itemRefs.current[i]
                if (!el) return
                const l = layouts[i]
                el.style.transform = toTransform(l, pw || undefined)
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
        // Start turning only once every photo is decoded, so no photo is decoded mid-turn (which
        // makes the motion hitch).
        let ready = false
        let cancelled = false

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
            if (onScreen && ready) {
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
        const ro = new ResizeObserver(() => {
            measure()
            if (!raf) apply(elapsed, mq.matches)
        })
        ro.observe(stage)
        apply(0, mq.matches)
        const imgs = [...stage.querySelectorAll("img")]
        void Promise.all(imgs.map((img) => img.decode().catch(() => undefined))).then(() => {
            if (cancelled) return
            ready = true
            sync()
        })

        return () => {
            cancelled = true
            stop()
            io.disconnect()
            ro.disconnect()
            mq.removeEventListener("change", sync)
        }
    }, [])

    return (
        // On desktop the stage clips the strip's sides to a fixed edge beside the headline (top and
        // bottom stay open so the growing front photo is never trimmed); on phones the strip runs
        // to the screen edges. The perspective lives on the inner .hero-3d layer, apart from the clip.
        <div ref={stageRef} className={cn("hero-stage relative w-full lg:overflow-x-clip", className)}>
            <div className="hero-3d absolute inset-0">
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
                                style={{ transform: toTransform(l) }}
                            >
                                {panel.image ? (
                                    <img
                                        // The photo on show first is fetched ahead of the rest.
                                        fetchPriority={i === 0 ? "high" : "low"}
                                        sizes={photoSizes(panel.image)}
                                        srcSet={`${panel.image.small} ${panel.image.smallWidth}w, ${panel.image.src} ${panel.image.width}w`}
                                        src={panel.image.src}
                                        alt={panel.copy > 0 ? "" : panel.image.alt}
                                        width={600}
                                        height={900}
                                        loading="eager"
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
        </div>
    )
}
