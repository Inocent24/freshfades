import { Button } from "@/components/ui/button"

/**
 * The sticky header shared by the Owner and Manager dashboards: menu button (phones), page title,
 * branch and date, then the notification bell and the role's main action.
 */
export function DashboardTopBar({
    title,
    subtitle,
    onOpenNav,
    bell,
    action,
}: {
    title: string
    /** "Mulanje · Saturday, 14 November 2026" */
    subtitle: string
    onOpenNav: () => void
    bell: React.ReactNode
    action: React.ReactNode
}) {
    return (
        <div className="ff-topbar sticky top-0 z-40 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5 px-7 py-2.5 max-sm:px-4 sm:flex sm:h-[76px] sm:justify-between sm:py-0">
            <div className="contents sm:flex sm:items-center sm:gap-3">
                <Button
                    variant="ghost"
                    size="icon"
                    className="col-start-1 row-start-1 size-11 lg:hidden"
                    onClick={onOpenNav}
                    aria-label="Open navigation"
                >
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="none">
                        <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                </Button>
                <div className="contents sm:block">
                    <h1 className="col-start-2 row-start-1 truncate text-[28px] text-foreground max-sm:text-[24px]">{title}</h1>
                    <p className="col-span-2 col-start-1 row-start-2 mt-px truncate text-[11px] text-muted-foreground sm:mt-0.5">{subtitle}</p>
                </div>
            </div>
            <div className="contents sm:flex sm:items-center sm:gap-2.5">
                <div className="col-start-3 row-start-1 flex justify-end">{bell}</div>
                <div className="col-start-3 row-start-2 flex justify-end">{action}</div>
            </div>
        </div>
    )
}
