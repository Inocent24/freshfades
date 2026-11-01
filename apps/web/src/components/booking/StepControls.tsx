import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"

/** Ghost text button that abandons the wizard and returns to the landing page (or runs `onCancel` if provided). */
export function CancelButton({ onCancel }: { onCancel?: () => void }) {
    return (
        <button
            onClick={() => (onCancel ? onCancel() : navigate("home"))}
            className="ml-auto min-h-[44px] cursor-pointer border-none bg-transparent px-4 py-3.5 font-condensed text-base uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground hover:underline"
        >
            CANCEL
        </button>
    )
}

export function BackButton({ onClick }: { onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="min-h-[44px] cursor-pointer rounded-[14px] border-2 border-ff-ink bg-ff-cobalt px-7 py-3.5 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
        >
            ← BACK
        </button>
    )
}

export function ContinueButton({
    enabled,
    onClick,
    children,
}: {
    enabled: boolean
    onClick: () => void
    children: React.ReactNode
}) {
    return (
        <button
            onClick={onClick}
            disabled={!enabled}
            className={cn(
                "min-h-[44px] rounded-[14px] px-11 py-3.5 font-condensed text-base uppercase tracking-[0.06em] transition-transform duration-150",
                enabled
                    ? "cursor-pointer bg-ff-cobalt text-ff-porcelain hover:-translate-y-0.5"
                    : "cursor-not-allowed bg-muted text-muted-foreground",
            )}
        >
            {children}
        </button>
    )
}
