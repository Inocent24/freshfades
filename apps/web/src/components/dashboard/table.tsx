import { cn } from "@/lib/utils"

/** Zebra-striped, hover-highlighted row for the grid-based "table" layouts used across the dashboard. */
export function TableRow({
    index,
    children,
    className,
}: {
    index: number
    children: React.ReactNode
    className?: string
}) {
    return (
        <div
            className={cn(
                "border-b border-muted px-5 py-3 transition-colors hover:bg-muted/70",
                index % 2 === 0 && "bg-muted/40",
                className,
            )}
        >
            {children}
        </div>
    )
}

function DefaultEmptyIcon() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-muted-foreground/50">
            <path
                d="M3 9.5L12 4l9 5.5M3 9.5V18a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 18V9.5M3 9.5l4.5 3M21 9.5l-4.5 3M7.5 12.5h9"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

/** Centered icon + message, replacing bare "No X yet." paragraphs. */
export function EmptyState({ icon, message }: { icon?: React.ReactNode; message: string }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 px-5 py-10">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
                {icon ?? <DefaultEmptyIcon />}
            </div>
            <p className="text-center text-[13px] text-muted-foreground">{message}</p>
        </div>
    )
}
