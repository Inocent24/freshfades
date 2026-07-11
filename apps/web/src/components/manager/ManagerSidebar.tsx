import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import type { ManagerView } from "@/pages/ManagerDashboardPage"
import freshFadesLogo from "@/assets/freshfades-logo.png"

const NAV_ITEMS: { view: ManagerView; label: string; icon: React.ReactNode }[] = [
    {
        view: "overview",
        label: "Today's Overview",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
                <rect x="1" y="1" width="6" height="6" rx="1" /><rect x="9" y="1" width="6" height="6" rx="1" />
                <rect x="1" y="9" width="6" height="6" rx="1" /><rect x="9" y="9" width="6" height="6" rx="1" />
            </svg>
        ),
    },
    {
        view: "appts",
        label: "Appointments",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <rect x="1" y="3" width="14" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5 1v4M11 1v4M1 7h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        view: "payments",
        label: "Record Payment",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <rect x="1" y="4" width="14" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="8" cy="8.5" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M3.5 6.5v0M12.5 10.5v0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        view: "staff",
        label: "Staff & Clock-In",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <circle cx="8" cy="5" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M2 14c0-3.314 2.686-5 6-5s6 1.686 6 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        view: "inventory",
        label: "Inventory",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5 8h6M8 5v6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        view: "orders",
        label: "Product Orders",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <path d="M1.5 5L8 1.5 14.5 5M1.5 5v7.5L8 15.5l6.5-3V5M1.5 5L8 8.5 14.5 5M8 8.5v7"
                    fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
    },
    {
        view: "report",
        label: "Shift Report",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                <rect x="3" y="1" width="10" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M6 5h4M6 8h4M6 11h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        view: "audit",
        label: "Audit Log",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        ),
    },
]

function ShieldLogo() {
    return (
        <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-[34px] w-auto object-contain shrink-0" />
    )
}

function logout() {
    localStorage.removeItem("ff_token")
    localStorage.removeItem("ff_role")
    localStorage.removeItem("ff_branch")
    localStorage.removeItem("ff_user")
    navigate("login")
}

export function ManagerSidebar({
    branchName,
    view,
    onNav,
    shiftOpen,
    onToggleShift,
    pendingOrdersCount,
}: {
    branchName: string
    view: ManagerView
    onNav: (view: ManagerView) => void
    shiftOpen: boolean
    onToggleShift: () => void
    pendingOrdersCount: number
}) {
    return (
        // Scoped .dark: the sidebar stays on the dark palette inside the light dashboard.
        <aside className="dark sticky top-0 flex h-screen w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-background max-lg:hidden">
            <div className="border-b border-border px-5 pb-[18px] pt-[22px]">
                <div className="flex items-center gap-2.5">
                    <ShieldLogo />
                    <div>
                        <p className="font-display text-[13px] font-bold tracking-[1px] text-foreground">FRESHFADES</p>
                        <p className="mt-0.5 text-[9px] tracking-[1.5px] text-muted-foreground/60">
                            <span className="font-serif italic tracking-widest text-primary">Shaves</span>
                            <span className="text-foreground/40 mx-1">&</span>
                            <span className="font-serif italic tracking-widest text-primary">Cuts</span>
                            {" "}MANAGER PORTAL
                        </p>
                    </div>
                </div>
            </div>

            <div className="border-b border-border px-3.5 pb-3 pt-3.5">
                <p className="mb-2 text-[9px] font-semibold tracking-[2px] text-muted-foreground/60">YOUR BRANCH</p>
                <div className="flex items-center gap-2 rounded-[7px] border border-primary/20 bg-primary/10 px-2.5 py-2">
                    <div className="h-[7px] w-[7px] shrink-0 rounded-full bg-primary" />
                    <span className="text-xs font-semibold text-primary">{branchName}</span>
                </div>
            </div>

            <div className="border-b border-border px-3.5 py-3">
                <div className="mb-2 flex items-center justify-between">
                    <p className="text-[9px] font-semibold tracking-[2px] text-muted-foreground/60">SHIFT</p>
                    <span
                        className={cn(
                            "rounded-[3px] px-2 py-[3px] text-[9px] font-bold",
                            shiftOpen ? "bg-green-500/10 text-green-500" : "bg-white/5 text-muted-foreground",
                        )}
                    >
                        {shiftOpen ? "OPEN" : "CLOSED"}
                    </span>
                </div>
                <button
                    onClick={onToggleShift}
                    className={cn(
                        "w-full cursor-pointer rounded-[5px] border-none p-2 text-[11px] font-bold tracking-[1px]",
                        shiftOpen ? "bg-red-500/[0.12] text-red-500" : "bg-green-500/[0.12] text-green-500",
                    )}
                >
                    {shiftOpen ? "CLOSE SHIFT" : "OPEN SHIFT"}
                </button>
                <p className="mt-1.5 text-[10px] text-muted-foreground/60">
                    {shiftOpen ? "Opened at 08:00 AM" : "Shift closed"}
                </p>
            </div>

            <nav className="flex-1 px-3.5 py-3.5">
                <p className="mb-2.5 text-[9px] font-semibold tracking-[2px] text-muted-foreground/60">MAIN MENU</p>
                <div className="flex flex-col gap-0.5">
                    {NAV_ITEMS.map((item) => {
                        const badgeCount = item.view === "orders" ? pendingOrdersCount : 0
                        return (
                            <button
                                key={item.view}
                                onClick={() => onNav(item.view)}
                                className={cn(
                                    "flex w-full cursor-pointer items-center gap-[9px] rounded-[7px] border-none px-[11px] py-[9px] text-left text-[13px]",
                                    view === item.view
                                        ? "bg-primary/[0.12] font-semibold text-primary"
                                        : "bg-transparent text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {item.icon}
                                {item.label}
                                {badgeCount > 0 && (
                                    <span className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                                        {badgeCount}
                                    </span>
                                )}
                            </button>
                        )
                    })}
                </div>
            </nav>

            <div className="border-t border-border p-3.5">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-sky-500">
                        <span className="text-xs font-bold text-white">M</span>
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">Manager</p>
                        <p className="truncate text-[10px] text-muted-foreground/60">{branchName}</p>
                    </div>
                    <div className="ml-auto flex items-center gap-1.5">
                        <button
                            onClick={() => navigate("change-password")}
                            title="Change password"
                            className="flex h-[26px] w-[26px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5"
                        >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                                <circle cx="6" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground" />
                                <path d="M8.2 7.8L14 2M11.5 4.5L13.5 6.5M9.5 6.5L11 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" />
                            </svg>
                        </button>
                        <button
                            onClick={logout}
                            title="Sign out"
                            className="flex h-[26px] w-[26px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5"
                        >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                                <path d="M10 2l4 4-4 4M14 6H6a4 4 0 0 0 0 8h1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    )
}
