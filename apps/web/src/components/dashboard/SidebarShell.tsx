import { cn } from "@/lib/utils"

/**
 * Responsive shell for the owner/manager sidebars: the existing fixed desktop
 * aside (unchanged) plus a mobile slide-in drawer, both rendering the same
 * children (nav content is identical either way).
 */
export function SidebarShell({
    mobileOpen,
    onCloseMobile,
    children,
}: {
    mobileOpen: boolean
    onCloseMobile: () => void
    children: React.ReactNode
}) {
    return (
        <>
            {/* Desktop — unchanged fixed sidebar */}
            <aside className="dark sticky top-0 flex h-screen w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-background max-lg:hidden">
                {children}
            </aside>

            {/* Mobile — backdrop + slide-in drawer */}
            {mobileOpen && (
                <div className="lg:hidden">
                    <div className="fixed inset-0 z-[70] bg-black/50" onClick={onCloseMobile} />
                    <aside
                        className={cn(
                            "dark fixed inset-y-0 left-0 z-[71] flex w-72 flex-col overflow-y-auto bg-background transition-transform duration-200",
                            mobileOpen ? "translate-x-0" : "-translate-x-full",
                        )}
                    >
                        {children}
                    </aside>
                </div>
            )}
        </>
    )
}
