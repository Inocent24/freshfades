import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { dismiss, subscribe, toastDuration, type ToastItem, type ToastVariant } from "@/lib/toast"

const VARIANT_STYLES: Record<ToastVariant, string> = {
    success: "border-l-green-500 bg-green-50 text-green-800",
    error: "border-l-red-500 bg-red-50 text-red-800",
    warning: "border-l-amber-500 bg-amber-50 text-amber-800",
    info: "border-l-blue-500 bg-blue-50 text-blue-800",
}

function ToastIcon({ variant }: { variant: ToastVariant }) {
    switch (variant) {
        case "success":
            return (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0 text-green-600">
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M5.2 8.2l1.8 1.8 3.8-4.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            )
        case "error":
            return (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0 text-red-600">
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
            )
        case "warning":
            return (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0 text-amber-600">
                    <path d="M8 2L14 13H2L8 2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    <path d="M8 6.5v3M8 11.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
            )
        case "info":
            return (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0 text-blue-600">
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M8 7.2v3.6M8 5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
            )
    }
}

function ToastRow({ toast }: { toast: ToastItem }) {
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)
    const paused = hovered || focused
    // Time left on the auto-dismiss timer; kept across pauses so hovering doesn't restart it.
    const remaining = useRef(toastDuration(toast.variant))

    useEffect(() => {
        if (paused) return
        const startedAt = Date.now()
        const timer = setTimeout(() => dismiss(toast.id), remaining.current)
        return () => {
            clearTimeout(timer)
            remaining.current = Math.max(1000, remaining.current - (Date.now() - startedAt))
        }
    }, [paused, toast.id])

    return (
        <div
            role={toast.variant === "error" ? "alert" : undefined}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
            }}
            className={cn(
                "flex w-[320px] items-start gap-2.5 rounded-lg border border-border border-l-4 bg-card px-4 py-3 shadow-lg max-w-[calc(100vw-2rem)]",
                VARIANT_STYLES[toast.variant],
            )}
        >
            <ToastIcon variant={toast.variant} />
            <p className="flex-1 text-[13px] font-medium leading-snug">{toast.message}</p>
            <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="cursor-pointer rounded-[4px] bg-transparent p-0.5 text-sm leading-none text-current/60 hover:text-current"
            >
                <span aria-hidden="true">×</span>
            </button>
        </div>
    )
}

/** Renders the live toast stack. Mount once at the app root; the region exists even when empty so screen readers track it. */
export function Toaster() {
    const [toasts, setToasts] = useState<ToastItem[]>([])

    useEffect(() => subscribe(setToasts), [])

    return (
        <div role="region" aria-label="Notifications" data-keep-active className="pointer-events-none fixed top-4 right-4 z-[200]">
            <div aria-live="polite" className="pointer-events-auto flex flex-col gap-2">
                {toasts.map((item) => (
                    <ToastRow key={item.id} toast={item} />
                ))}
            </div>
        </div>
    )
}
