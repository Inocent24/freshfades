import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import type { OwnerView } from "@/pages/OwnerDashboardPage"

const NAV_ITEMS: { view: OwnerView; label: string; icon: React.ReactNode }[] = [
    {
        view: "overview",
        label: "Overview",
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
        view: "staff",
        label: "Staff",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <circle cx="8" cy="5" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M2 14c0-3.314 2.686-5 6-5s6 1.686 6 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
        ),
    },
    {
        view: "revenue",
        label: "Revenue",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <path d="M2 12L6 8l3 3 5-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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
        view: "loyalty",
        label: "Loyalty",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                <path d="M8 2l1.8 3.6L14 6.4l-3 2.9.7 4.1L8 11.5l-3.7 1.9.7-4.1L2 6.4l4.2-.8L8 2z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
            </svg>
        ),
    },
    {
        view: "stock",
        label: "Branch Stock",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                <path d="M2 5.5L8 2l6 3.5v5L8 14l-6-3.5v-5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="M2 5.5L8 9l6-3.5M8 9v5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
        ),
    },
    {
        view: "settings",
        label: "Branch Settings",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                <circle cx="8" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.4" />
                <path
                    d="M8 1.6v1.6M8 12.8v1.6M14.4 8h-1.6M3.2 8H1.6M12.3 3.7l-1.1 1.1M4.8 11.1l-1.1 1.1M12.3 12.3l-1.1-1.1M4.8 4.9 3.7 3.7"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                />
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
    {
        view: "exports",
        label: "Export Reports",
        icon: (
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                <path d="M8 2v8M5 7l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M2 11v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
        ),
    },
]

function ShieldLogo() {
    return (
        <svg viewBox="0 0 56 68" className="h-[34px] w-7 shrink-0">
            <path d="M28 3L53 12L53 40Q53 62 28 66Q3 62 3 40L3 12Z" fill="white" />
            <circle cx="15" cy="16" r="5.5" fill="none" stroke="#910006" strokeWidth="2.2" />
            <circle cx="21" cy="25" r="4.5" fill="none" stroke="#910006" strokeWidth="2.2" />
            <line x1="24" y1="28" x2="40" y2="47" stroke="#910006" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="41" cy="16" r="5.5" fill="none" stroke="#29ABE2" strokeWidth="2.2" />
            <circle cx="35" cy="25" r="4.5" fill="none" stroke="#29ABE2" strokeWidth="2.2" />
            <line x1="32" y1="28" x2="16" y2="47" stroke="#29ABE2" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="28" cy="37" r="2.5" fill="#777" />
        </svg>
    )
}

function logout() {
    localStorage.removeItem("ff_token")
    localStorage.removeItem("ff_role")
    localStorage.removeItem("ff_branch")
    localStorage.removeItem("ff_user")
    navigate("login")
}

export function OwnerSidebar({
    activeBranch,
    onSelectBranch,
    view,
    onNav,
    pendingRestockCount,
}: {
    activeBranch: string
    onSelectBranch: (branchId: string) => void
    view: OwnerView
    onNav: (view: OwnerView) => void
    pendingRestockCount: number
}) {
    return (
        // Scoped .dark: the sidebar stays on the dark palette inside the light dashboard.
        <aside className="dark sticky top-0 flex h-screen w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-background max-lg:hidden">
            <div className="border-b border-border px-5 pb-[18px] pt-[22px]">
                <div className="flex items-center gap-2.5">
                    <ShieldLogo />
                    <div>
                        <p className="font-display text-[13px] font-bold tracking-[1px] text-foreground">FRESHFADES</p>
                        <p className="mt-0.5 text-[9px] tracking-[1.5px] text-muted-foreground/60">GROOMIQ DASHBOARD</p>
                    </div>
                </div>
            </div>

            {/* Branch switcher */}
            <div className="border-b border-border px-3.5 pb-3 pt-3.5">
                <p className="mb-2 text-[9px] font-semibold tracking-[2px] text-muted-foreground/60">ACTIVE BRANCH</p>
                {BRANCHES.map((branch) => {
                    const active = branch.id === activeBranch
                    return (
                        <button
                            key={branch.id}
                            onClick={() => onSelectBranch(branch.id)}
                            className={cn(
                                "mb-0.5 flex w-full cursor-pointer items-center gap-2 rounded-[7px] border-none px-2.5 py-2 text-left",
                                active ? "bg-primary/10" : "bg-transparent",
                            )}
                        >
                            <div className={cn("h-[7px] w-[7px] shrink-0 rounded-full", active ? "bg-primary" : "bg-white/20")} />
                            <span className={cn("text-xs font-medium", active ? "text-primary" : "text-muted-foreground")}>
                                {branch.name}
                            </span>
                        </button>
                    )
                })}
            </div>

            <nav className="flex-1 px-3.5 py-3.5">
                <p className="mb-2.5 text-[9px] font-semibold tracking-[2px] text-muted-foreground/60">MAIN MENU</p>
                <div className="flex flex-col gap-0.5">
                    {NAV_ITEMS.map((item) => {
                        const badgeCount = item.view === "stock" ? pendingRestockCount : 0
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
                    <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-primary">
                        <span className="text-xs font-bold text-primary-foreground">O</span>
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">Owner</p>
                        <p className="text-[10px] text-muted-foreground/60">All Branches</p>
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
