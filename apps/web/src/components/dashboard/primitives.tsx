import { useEffect } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"

/** Small status chip used across the staff dashboards. */
const BADGE_TONES = {
    green: "bg-green-50 text-green-700",
    blue: "bg-accent text-accent-foreground",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-500",
    redSolid: "bg-red-500 text-white",
    neutral: "bg-muted text-muted-foreground",
    gold: "bg-primary text-primary-foreground",
} as const

export type BadgeTone = keyof typeof BADGE_TONES

export function Badge({
    tone,
    children,
    className,
}: {
    tone: BadgeTone
    children: React.ReactNode
    className?: string
}) {
    return (
        <span
            className={cn(
                "whitespace-nowrap rounded-md px-2 py-[3px] text-[11px] font-bold",
                BADGE_TONES[tone],
                className,
            )}
        >
            {children}
        </span>
    )
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
    return <div className={cn("rounded-[22px] bg-card neu-raised", className)}>{children}</div>
}

/** Fixed-inset overlay modal — no dialog dependency, matches the project's dependency-free UI patterns. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    // Escape closes, matching native dialog behaviour.
    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose()
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [onClose])

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(27_26_46/0.35)] p-4 backdrop-blur-[2px]"
            onClick={(event) => {
                // Backdrop click closes; clicks inside the panel don't bubble here.
                if (event.target === event.currentTarget) onClose()
            }}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="w-full max-w-[420px] rounded-[26px] bg-card p-7 neu-raised shadow-[0_8px_24px_rgb(14_59_46/0.12)]"
            >
                <div className="mb-5 flex items-center justify-between">
                    <h3 className="font-sans text-sm font-bold text-foreground">{title}</h3>
                    <button
                        onClick={onClose}
                        className="neu-btn flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-lg leading-none text-muted-foreground/60"
                    >
                        ✕
                    </button>
                </div>
                {children}
            </motion.div>
        </motion.div>
    )
}

/** Simple pulsing placeholder block used while data is loading. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
    return <div className={cn("motion-safe:animate-pulse rounded-lg neu-inset bg-background", className)} style={style} />
}

/** Gold-ringed avatar circle with an initial, as used in staff lists. */
export function InitialAvatar({ initial, size = 34 }: { initial: string; size?: number }) {
    return (
        <div
            className="flex shrink-0 items-center justify-center rounded-full bg-background neu-raised-sm"
            style={{ width: size, height: size }}
        >
            <span className="font-sans font-semibold text-foreground" style={{ fontSize: size * 0.38 }}>
                {initial}
            </span>
        </div>
    )
}
