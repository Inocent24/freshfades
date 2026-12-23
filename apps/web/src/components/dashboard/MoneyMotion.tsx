import { useLayoutEffect, useRef } from "react"
import { animate, motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { formatMk } from "@/components/dashboard/dashboard-data"

const EASE = [0.23, 1, 0.32, 1] as const
const UP_TINT = "rgb(127 224 168 / 0.22)"
const UP_CLEAR = "rgb(127 224 168 / 0)"
const DOWN_TINT = "rgb(255 156 140 / 0.22)"
const DOWN_CLEAR = "rgb(255 156 140 / 0)"

const formatCount = (n: number) => String(Math.round(n))

/**
 * A number that counts up on first mount and tweens (with a brief tint + nudge) when it changes.
 * The tween writes straight into the DOM (no re-render per frame); screen readers get the final value.
 */
export function AnimatedMoney({
    value,
    format = formatMk,
    className,
}: {
    value: number
    format?: (n: number) => string
    className?: string
}) {
    const reduce = useReducedMotion()
    const wrapRef = useRef<HTMLSpanElement>(null)
    const textRef = useRef<HTMLSpanElement>(null)
    const shown = useRef(0)
    const target = useRef<number | null>(null)

    useLayoutEffect(() => {
        const text = textRef.current
        const wrap = wrapRef.current
        if (!text || !wrap) return

        if (reduce) {
            shown.current = value
            target.current = value
            text.textContent = format(value)
            return
        }

        const changed = target.current !== null && target.current !== value
        const direction = changed && value < (target.current ?? 0) ? "down" : "up"
        const from = shown.current
        target.current = value

        text.textContent = format(from)
        const controls = animate(from, value, {
            duration: changed ? 0.6 : 0.7,
            ease: EASE,
            onUpdate: (latest) => {
                shown.current = latest
                text.textContent = format(latest)
            },
            onComplete: () => {
                shown.current = value
                text.textContent = format(value)
            },
        })

        const extras = changed
            ? [
                  animate(
                      wrap,
                      { backgroundColor: direction === "up" ? [UP_TINT, UP_CLEAR] : [DOWN_TINT, DOWN_CLEAR] },
                      { duration: 0.9, ease: "easeOut" },
                  ),
                  animate(wrap, { y: [direction === "up" ? 4 : -4, 0] }, { duration: 0.3, ease: EASE }),
              ]
            : []

        return () => {
            controls.stop()
            extras.forEach((extra) => extra.stop())
        }
        // `format` is intentionally excluded: callers pass inline formatters and only `value` should retrigger.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value, reduce])

    return (
        <span className={className}>
            <span ref={wrapRef} className="inline-block rounded-md px-1 -mx-1">
                <span ref={textRef} className="tabular-nums" aria-hidden="true" />
            </span>
            <span className="sr-only">{format(value)}</span>
        </span>
    )
}

/** AnimatedMoney for plain counts. */
export function AnimatedCount({ value, className }: { value: number; className?: string }) {
    return <AnimatedMoney value={value} format={formatCount} className={className} />
}

/** "▲ MK12,000 (+15%) vs last Sunday" — arrow, sign and words, never colour alone. */
export function Delta({
    current,
    previous,
    compareLabel,
    format = formatMk,
    className,
}: {
    current: number
    previous: number
    compareLabel: string
    format?: (n: number) => string
    className?: string
}) {
    const reduce = useReducedMotion()
    if (current === 0 && previous === 0) return null

    const base = "text-xs font-medium tabular-nums"

    if (current === previous) {
        return <p className={cn(base, "text-muted-foreground", className)}>Same as {compareLabel}</p>
    }

    const up = current > previous
    const diff = Math.abs(current - previous)
    const pct = previous > 0 ? Math.round((diff / previous) * 100) : null
    const sign = up ? "+" : "−"
    const pctText = pct === null ? "" : ` (${sign}${pct}%)`
    const label = `${up ? "Up" : "Down"} ${format(diff)}${pct === null ? "" : `, ${pct} percent`}, vs ${compareLabel}`

    return (
        <motion.p
            key={up ? "up" : "down"}
            role="img"
            aria-label={label}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className={cn(base, up ? "text-ok" : "text-destructive", className)}
        >
            <motion.span
                aria-hidden="true"
                className="inline-block"
                initial={false}
                animate={reduce ? undefined : { y: [0, up ? -3 : 3, 0] }}
                transition={{ duration: 0.4, ease: EASE, delay: 0.2 }}
            >
                {up ? "▲" : "▼"}
            </motion.span>{" "}
            <span>
                {format(diff)}
                {pctText} vs {compareLabel}
            </span>
        </motion.p>
    )
}
