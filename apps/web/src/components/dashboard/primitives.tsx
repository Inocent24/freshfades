import { useEffect } from "react"
import { cn } from "@/lib/utils"

/** Small status chip used across the staff dashboards. */
const BADGE_TONES = {
    green: "bg-green-50 text-green-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-500",
    redSolid: "bg-red-500 text-white",
    neutral: "bg-muted text-muted-foreground",
    gold: "bg-orange-50 text-primary",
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
                "whitespace-nowrap rounded-[3px] px-2 py-[3px] text-[9px] font-bold tracking-[0.5px]",
                BADGE_TONES[tone],
                className,
            )}
        >
            {children}
        </span>
    )
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
    return <div className={cn("rounded-xl border border-border bg-card", className)}>{children}</div>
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
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={(event) => {
                // Backdrop click closes; clicks inside the panel don't bubble here.
                if (event.target === event.currentTarget) onClose()
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="w-full max-w-[420px] rounded-xl border border-border bg-card p-6 shadow-2xl"
            >
                <div className="mb-5 flex items-center justify-between">
                    <h3 className="font-sans text-sm font-bold text-foreground">{title}</h3>
                    <button
                        onClick={onClose}
                        className="cursor-pointer rounded-[4px] bg-transparent p-1 text-lg leading-none text-muted-foreground/60 hover:text-foreground"
                    >
                        ✕
                    </button>
                </div>
                {children}
            </div>
        </div>
    )
}

/** Simple pulsing placeholder block used while data is loading. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
    return <div className={cn("animate-pulse rounded-md bg-muted", className)} style={style} />
}

/** Gold-ringed avatar circle with an initial, as used in staff lists. */
export function InitialAvatar({ initial, size = 34 }: { initial: string; size?: number }) {
    return (
        <div
            className="flex shrink-0 items-center justify-center rounded-full border-2 border-primary bg-gradient-to-br from-primary/15 to-primary/30"
            style={{ width: size, height: size }}
        >
            <span className="font-serif font-bold text-primary" style={{ fontSize: size * 0.38 }}>
                {initial}
            </span>
        </div>
    )
}
