import { useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { SidebarShell } from "@/components/dashboard/SidebarShell"
import type { ManagerView } from "@/pages/ManagerDashboardPage"
import freshFadesLogo from "@/assets/freshfades-logo.png"

interface NavItem {
    view: ManagerView
    label: string
    icon: React.ReactNode
}

const NAV_GROUPS: { groupLabel: string; items: NavItem[] }[] = [
    {
        groupLabel: "Overview",
        items: [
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
        ],
    },
    {
        groupLabel: "Appointments",
        items: [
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
        ],
    },
    {
        groupLabel: "Staff",
        items: [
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
                view: "barbers",
                label: "Barbers",
                icon: (
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <rect x="1.5" y="3" width="13" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                        <circle cx="5.5" cy="7" r="1.4" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M3.8 10.5c.3-1.1 1-1.7 1.7-1.7s1.4.6 1.7 1.7M9.5 6.5h3M9.5 9h2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                ),
            },
        ],
    },
    {
        groupLabel: "Business",
        items: [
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
                view: "commission",
                label: "Barber Commission",
                icon: (
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <circle cx="4.5" cy="4.5" r="2" stroke="currentColor" strokeWidth="1.4" />
                        <circle cx="11.5" cy="11.5" r="2" stroke="currentColor" strokeWidth="1.4" />
                        <path d="M12 3L4 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                ),
            },
        ],
    },
    {
        groupLabel: "More",
        items: [
            {
                view: "gallery",
                label: "Gallery",
                icon: (
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                        <circle cx="5.5" cy="6" r="1.3" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M2 11.5l3.5-3.5 2.5 2.5 2-2L14.5 12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                ),
            },
            {
                view: "shopPhotos",
                label: "Product Photos",
                icon: (
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <path d="M5.5 3l.8-1.2a1 1 0 0 1 .84-.45h1.72a1 1 0 0 1 .84.45L10.5 3H13a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 13 13H3a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 3 3h2.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                        <circle cx="8" cy="8" r="2.6" stroke="currentColor" strokeWidth="1.4" />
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
        ],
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
    shopClosed,
    shiftNotStarted = false,
    shiftLoaded,
    onToggleShift,
    onMarkShopClosed,
    mobileOpen,
    onCloseMobile,
}: {
    branchName: string
    view: ManagerView
    onNav: (view: ManagerView) => void
    shiftOpen: boolean
    shopClosed: boolean
    /** Nothing recorded for today yet (not the same as a closed shop). */
    shiftNotStarted?: boolean
    shiftLoaded: boolean
    onToggleShift: () => void
    onMarkShopClosed: () => void
    mobileOpen: boolean
    onCloseMobile: () => void
}) {
    // Gallery, Product Photos, settings and audit log live under a collapsible "More" so the
    // sidebar fits a laptop screen; it opens by itself when one of its pages is active.
    const [moreOpen, setMoreOpen] = useState(false)
    const moreViews = NAV_GROUPS.find((group) => group.groupLabel === "More")?.items.map((item) => item.view) ?? []
    const showMore = moreOpen || moreViews.includes(view)

    return (
        <SidebarShell mobileOpen={mobileOpen} onCloseMobile={onCloseMobile}>
            <div className="border-b border-border px-5 pb-[18px] pt-[22px]">
                {/* Logo mark only; the label says which dashboard is open. */}
                <div className="flex items-center gap-3">
                    <ShieldLogo />
                    <p className="text-base font-semibold text-foreground">Manager</p>
                </div>
            </div>

            <div className="border-b border-border px-3.5 pb-3 pt-3.5">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Your branch</p>
                <div className="flex items-center gap-2 rounded-[7px] bg-[rgb(248_247_255/0.1)] px-2.5 py-2">
                    <div className="h-[7px] w-[7px] shrink-0 rounded-full bg-primary" />
                    <span className="text-xs font-semibold text-foreground">{branchName}</span>
                </div>
            </div>

            <div className="border-b border-border px-3.5 py-3">
                <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Shift</p>
                    <span
                        className={cn(
                            "rounded-[3px] px-2 py-[3px] text-[11px] font-bold",
                            shiftOpen ? "bg-emerald-400/15 text-emerald-200" : "bg-muted text-muted-foreground",
                        )}
                    >
                        {shopClosed ? "Shop closed" : shiftOpen ? "Open" : shiftNotStarted ? "Not open" : "Ended"}
                    </span>
                </div>
                <button
                    onClick={onToggleShift}
                    disabled={!shiftLoaded}
                    className={cn(
                        "w-full cursor-pointer rounded-[5px] border-none p-2 text-[11px] font-bold disabled:opacity-60",
                        shiftOpen ? "bg-red-500/15 text-red-200" : "bg-emerald-400/15 text-emerald-200",
                    )}
                >
                    {shiftOpen ? "Close shift" : "Open shift"}
                </button>
                {!shopClosed && (
                    <button
                        onClick={onMarkShopClosed}
                        disabled={!shiftLoaded}
                        className="mt-1.5 w-full cursor-pointer rounded-[5px] border-none bg-transparent p-1.5 text-[11px] font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground disabled:opacity-60"
                    >
                        Shop closed today
                    </button>
                )}
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {shopClosed
                        ? "Not trading today — excluded from the forecast"
                        : shiftOpen
                          ? "Shift in progress"
                          : shiftNotStarted
                            ? "Open the shift when the shop starts trading"
                            : "Shift ended for today"}
                </p>
            </div>

            <nav className="flex-1 px-3.5 py-3.5">
                {NAV_GROUPS.map((group) => (
                    <div key={group.groupLabel} className="mb-4 last:mb-0">
                        {group.groupLabel === "More" ? (
                            <button
                                type="button"
                                onClick={() => setMoreOpen((open) => !open)}
                                aria-expanded={showMore}
                                className="mb-2 flex w-full cursor-pointer items-center justify-between rounded-lg border-none bg-transparent p-0 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
                            >
                                More
                                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={cn("transition-transform", showMore && "rotate-90")}>
                                    <path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </button>
                        ) : (
                            !(group.items.length === 1 && group.items[0].label.includes(group.groupLabel)) && (
                                <p className="mb-2 text-xs font-medium text-muted-foreground">{group.groupLabel}</p>
                            )
                        )}
                        {(group.groupLabel !== "More" || showMore) && (
                        <div className="flex flex-col gap-0.5">
                            {group.items.map((item) => {
                                const active = view === item.view
                                return (
                                    <button
                                        key={item.view}
                                        onClick={() => {
                                            onNav(item.view)
                                            onCloseMobile()
                                        }}
                                        className={cn(
                                            "relative flex w-full cursor-pointer items-center gap-[9px] rounded-xl bg-transparent px-[11px] py-[9px] text-left text-[13px]",
                                            active
                                                ? "font-semibold text-foreground"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId="manager-nav-active"
                                                className="absolute inset-0 -z-0 rounded-xl bg-white/12 shadow-[inset_0_1px_0_rgb(255_255_255/0.10)]"
                                                transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                                            />
                                        )}
                                        <span className="relative z-10 flex w-full items-center gap-[9px]">
                                            {item.icon}
                                            {item.label}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                        )}
                    </div>
                ))}
            </nav>

            <div className="border-t border-border p-3.5">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-primary">
                        <span className="text-xs font-bold text-primary-foreground">M</span>
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">Manager</p>
                        <p className="truncate text-[11px] text-muted-foreground">{branchName}</p>
                    </div>
                    <div className="ml-auto flex items-center gap-1.5">
                        <button
                            onClick={() => navigate("change-password")}
                            title="Change password"
                            className="flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[rgb(248_247_255/0.06)] text-muted-foreground transition-colors hover:bg-[rgb(248_247_255/0.12)] hover:text-foreground"
                        >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                                <circle cx="6" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground" />
                                <path d="M8.2 7.8L14 2M11.5 4.5L13.5 6.5M9.5 6.5L11 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" />
                            </svg>
                        </button>
                        <button
                            onClick={logout}
                            title="Sign out"
                            className="flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[rgb(248_247_255/0.06)] text-muted-foreground transition-colors hover:bg-[rgb(248_247_255/0.12)] hover:text-foreground"
                        >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                                <path d="M10 2l4 4-4 4M14 6H6a4 4 0 0 0 0 8h1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </SidebarShell>
    )
}
