import { Fragment, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { BRANCHES } from "@/constants/branches"

/** How many times one copy repeats its item list — keeps each copy wider than any viewport. */
const REPEAT = 4

/**
 * Seamless infinite marquee. The track holds two identical copies side by side and animates
 * translateX(0 -> -50%), i.e. exactly one copy's width; the loop restart is pixel-identical.
 * Same technique as LiveTicker (animate-ticker).
 */
function MarqueeTrack({
    animateClass,
    className,
    children,
}: {
    animateClass: "animate-marquee" | "animate-marquee-hero"
    className?: string
    children: ReactNode
}) {
    return (
        <div className={cn("pointer-events-none flex select-none overflow-hidden", className)}>
            <div className={cn("flex w-max will-change-transform", animateClass)}>
                <div className="flex shrink-0 items-center">{children}</div>
                <div className="flex shrink-0 items-center" aria-hidden="true">
                    {children}
                </div>
            </div>
        </div>
    )
}

const TOP_ITEMS = ["✦ FRESH FADES", "GROOMING ENGINEERED", "MULANJE", "SALIMA", "BOOK NOW"]

/** Thin gold bar directly below the fixed navbar; 30s loop, no hover pause. */
export function TopMarquee() {
    return (
        <MarqueeTrack animateClass="animate-marquee" className="h-8 items-center bg-primary">
            {Array.from({ length: REPEAT }, (_, run) =>
                TOP_ITEMS.map((item, index) => (
                    <Fragment key={`${run}-${index}`}>
                        <span className="mx-5 whitespace-nowrap text-xs font-medium uppercase tracking-widest text-primary-foreground">
                            {item}
                        </span>
                        <span className="text-xs font-medium text-primary-foreground">·</span>
                    </Fragment>
                )),
            )}
        </MarqueeTrack>
    )
}

/** Real branch labels from constants (MULANJE, SALIMA – KAMUZU, SALIMA – TOWN) — stays in sync. */
const HERO_ITEMS: { text: string; className: string }[] = [
    { text: "FRESH FADES", className: "text-primary" },
    ...BRANCHES.map((branch) => ({ text: branch.phoneLabel, className: "text-white" })),
    { text: "BOOK YOUR CUT", className: "text-primary" },
    { text: "GROOMING ENGINEERED", className: "text-white/40" },
]

/** 48px black bar pinned to the bottom of the hero; 25s loop. */
export function HeroMarquee() {
    return (
        <MarqueeTrack
            animateClass="animate-marquee-hero"
            className="absolute inset-x-0 bottom-0 z-[2] h-12 items-center bg-background"
        >
            {Array.from({ length: REPEAT }, (_, run) =>
                HERO_ITEMS.map((item, index) => (
                    <Fragment key={`${run}-${index}`}>
                        <span className={cn("whitespace-nowrap text-sm uppercase tracking-widest", item.className)}>
                            {item.text}
                        </span>
                        <span className="mx-6 text-sm text-white/30">·</span>
                    </Fragment>
                )),
            )}
        </MarqueeTrack>
    )
}
