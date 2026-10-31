/** Simple stroke-based icon set for Quick Actions cards, matching the hand-drawn-SVG style used elsewhere. */
export function WalkInIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M4 20V4h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11 4h9v16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M15 12h1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M4 20h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}

export function CalendarIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3.5 9.5h17M8 3v3M16 3v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}

export function GalleryIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3.5" y="4.5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="8.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M4 16.5l5-5 4 4 3-3 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function ProductIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path
                d="M3.5 8L12 3.5 20.5 8M3.5 8v9L12 21.5 20.5 17V8M3.5 8L12 12.5 20.5 8M12 12.5V21.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

export function ClockIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function UserPlusIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="10" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3.5 20c0-3.6 2.9-6.2 6.5-6.2s6.5 2.6 6.5 6.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M18.5 8.5v5M16 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}

export function ChartIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M4 20V4M4 20h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M7.5 16v-4M12 16V8M16.5 16v-6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}

export function DownloadIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 3.5v11M12 14.5l-4-4M12 14.5l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path
                d="M4.5 16v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}

export interface QuickAction {
    label: string
    icon: React.ReactNode
    onClick: () => void
}

/** Grid of navigation-shortcut cards, mounted near the top of the overview pages. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
    return (
        // On desktop every action sits in one row (up to six), so no card is left alone on a second row.
        <div
            className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(var(--qa-cols),minmax(0,1fr))]"
            style={{ "--qa-cols": Math.min(actions.length, 6) } as React.CSSProperties}
        >
            {actions.map((action) => (
                <button
                    key={action.label}
                    onClick={action.onClick}
                    className="flex cursor-pointer flex-col items-center gap-2 neu-btn rounded-2xl px-4 py-5 text-center"
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        {action.icon}
                    </div>
                    <span className="text-[11px] font-semibold text-foreground">{action.label}</span>
                </button>
            ))}
        </div>
    )
}
