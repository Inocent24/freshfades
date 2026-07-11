import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"

/** Ghost text button that abandons the wizard and returns to the landing page (or runs `onCancel` if provided). */
export function CancelButton({ onCancel }: { onCancel?: () => void }) {
    return (
        <button
            onClick={() => (onCancel ? onCancel() : navigate("home"))}
            className="ml-auto cursor-pointer border-none bg-transparent px-4 py-3.5 text-xs font-semibold tracking-[1px] text-red-400/70 hover:text-red-400"
        >
            CANCEL
        </button>
    )
}

export function BackButton({ onClick }: { onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="cursor-pointer rounded-[4px] border border-white/[0.18] bg-transparent px-7 py-3.5 text-xs font-semibold tracking-[1px] text-muted-foreground hover:text-foreground"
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
                "rounded-[4px] bg-primary px-11 py-3.5 text-xs font-bold tracking-[2px] text-primary-foreground",
                enabled
                    ? "cursor-pointer hover:brightness-110 active:brightness-90"
                    : "cursor-not-allowed opacity-50",
            )}
        >
            {children}
        </button>
    )
}
