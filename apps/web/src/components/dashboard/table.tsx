import { cn } from "@/lib/utils"

/** Wraps a grid "table" (header row plus rows) so assistive tech announces it as a table. */
export function Table({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
    return (
        <div role="table" aria-label={label} className={className}>
            {children}
        </div>
    )
}

/** One cell of a grid row; pairs with TableRow / HeaderRow. */
export function Cell({
    as: Tag = "span",
    className,
    children,
}: {
    as?: "span" | "div"
    className?: string
    children?: React.ReactNode
}) {
    return (
        <Tag role="cell" className={className}>
            {children}
        </Tag>
    )
}

/** Header row of a grid table. A header given as `{ srOnly }` is announced but not shown (e.g. an actions column). */
export function HeaderRow({
    headers,
    className,
}: {
    headers: (string | { srOnly: string })[]
    className?: string
}) {
    return (
        <div role="row" className={className}>
            {headers.map((header, index) => (
                <span key={index} role="columnheader" className="text-xs font-medium text-muted-foreground">
                    {typeof header === "string" ? header : <span className="sr-only">{header.srOnly}</span>}
                </span>
            ))}
        </div>
    )
}

/**
 * Hover-highlighted row for the grid-based "table" layouts used across the dashboard. Pass `role="row"`
 * when the children are `Cell`s inside a `Table`; leave it off for card-like rows.
 */
export function TableRow({
    children,
    className,
    role,
}: {
    index: number
    children: React.ReactNode
    className?: string
    role?: "row"
}) {
    return (
        <div
            role={role}
            className={cn(
                "border-b border-border/70 px-5 py-3 transition-colors hover:bg-[rgb(255_255_255/0.35)]",
                className,
            )}
        >
            {children}
        </div>
    )
}

function DefaultEmptyIcon() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-muted-foreground">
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
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-background neu-inset">
                {icon ?? <DefaultEmptyIcon />}
            </div>
            <p role="status" className="text-center text-[13px] text-muted-foreground">{message}</p>
        </div>
    )
}
