/** Facebook and Instagram handles (display-only until real profile URLs are wired). */
export function SocialLinks() {
    return (
        <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-primary">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
                <span className="text-xs text-muted-foreground">Fresh Fades Mw</span>
            </div>
            <div className="flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                    <rect x="2" y="2" width="20" height="20" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                </svg>
                <span className="text-xs text-muted-foreground">@freshfadesmw</span>
            </div>
        </div>
    )
}
