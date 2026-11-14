import { useMemo, type ReactNode } from "react"
import { cn } from "@/lib/utils"

// Small seeded PRNG so each sheet tears the same way on every render (no layout shift between renders).
function mulberry32(seed: number) {
    return () => {
        seed |= 0
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

/**
 * A clip-path polygon with ragged top and bottom edges. X is in percent so it stretches with the sheet;
 * Y is in pixels so the tear keeps the same depth whatever the sheet's height.
 */
function tornClipPath(seed: number, depth: number): string {
    const random = mulberry32(seed)
    const tear = () => {
        const points: [number, number][] = []
        let x = 0
        while (x < 100) {
            // Mostly small nibbles with the odd deeper bite, like hand-torn paper.
            const bite = random() < 0.18 ? 0.55 + random() * 0.45 : random() * 0.5
            points.push([x, bite * depth])
            x += 0.8 + random() * 2.2
        }
        points.push([100, random() * depth * 0.5])
        return points
    }
    const top = tear().map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(1)}px`)
    const bottom = tear()
        .reverse()
        .map(([x, y]) => `${x.toFixed(2)}% calc(100% - ${y.toFixed(1)}px)`)
    return `polygon(${[...top, ...bottom].join(",")})`
}

// Fine paper grain: fractal noise, tinted warm, kept faint.
const GRAIN =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.3 0 0 0 0 0.22 0 0 0 0.09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

interface TornPaperProps {
    seed: number
    /** Small tilt in degrees, as if the sheet was pinned up by hand. */
    tilt?: number
    tapeClassName?: string
    className?: string
    children: ReactNode
}

/**
 * A sheet of torn paper: a pale fibre rim behind a cream sheet, each with its own ragged edge, a strip of
 * tape at the top and a soft shadow. The shadow is a drop-shadow on the wrapper so it follows the tear.
 */
export function TornPaper({ seed, tilt = 0, tapeClassName, className, children }: TornPaperProps) {
    const { rim, sheet } = useMemo(
        () => ({ rim: tornClipPath(seed * 7 + 1, 9), sheet: tornClipPath(seed * 13 + 5, 18) }),
        [seed],
    )

    return (
        <div
            className={cn(
                "relative [filter:drop-shadow(0_22px_28px_rgba(0,0,0,0.5))_drop-shadow(0_2px_3px_rgba(0,0,0,0.35))]",
                className,
            )}
            style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}
        >
            {/* Torn fibre rim: the paper's paler core showing along the tear. */}
            <div aria-hidden className="absolute inset-0 bg-[#fffdf7]" style={{ clipPath: rim }} />
            <div
                className="relative bg-ff-paper"
                style={{
                    clipPath: sheet,
                    backgroundImage: `${GRAIN}, linear-gradient(180deg, rgba(255,255,255,0.35), rgba(0,0,0,0.03) 60%, rgba(120,90,40,0.06))`,
                }}
            >
                {children}
            </div>
            {/* Tape strip with notched ends. */}
            <div
                aria-hidden
                className={cn(
                    "absolute -top-4 left-1/2 h-9 w-32 -translate-x-1/2 -rotate-3 bg-ff-beige/75 max-sm:w-24",
                    tapeClassName,
                )}
                style={{
                    clipPath:
                        "polygon(0 8%,4% 0,8% 10%,12% 0,100% 0,96% 12%,100% 25%,96% 40%,100% 55%,96% 70%,100% 85%,96% 100%,0 100%,4% 85%,0 70%,4% 55%,0 40%,4% 25%)",
                }}
            />
        </div>
    )
}
