import { cn } from "@/lib/utils"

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
                    : "cursor-not-allowed opacity-40",
            )}
        >
            {children}
        </button>
    )
}
