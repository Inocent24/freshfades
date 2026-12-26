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

/** The step's button row: stays at the bottom of the screen while the list scrolls, then settles in place at the end.
 *  index.css keys off `data-step-actions` to keep focused items and the back-to-top button clear of it. */
export function StepActions({ children, stick = true }: { children: React.ReactNode; stick?: boolean }) {
    return (
        <div
            data-step-actions
            className={cn(stick && "sticky bottom-0 z-20", "flex gap-3 border-t border-ff-ink/20 bg-card pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] max-md:-mx-6 max-md:gap-2 max-md:px-6 max-md:[&>button]:whitespace-nowrap max-md:[&>button]:px-4 max-[359px]:[&>button]:px-2.5")}
        >
            {children}
        </div>
    )
}

export function BackButton({ onClick }: { onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-7 py-3.5 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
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
