import { useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { api } from "@/lib/api"
import { clearAllDrafts } from "@/lib/use-draft"
import { SidebarShell } from "@/components/dashboard/SidebarShell"
import freshFadesLogo from "@/assets/freshfades-logo-small.webp"

export interface NavItem<V extends string> {
    view: V
    label: string
    icon: React.ReactNode
}

export interface NavGroup<V extends string> {
    groupLabel: string
    items: NavItem<V>[]
}

function ShieldLogo() {
    return (
        <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-[34px] w-auto object-contain shrink-0" />
    )
}

function signOut() {
    // Best effort: tell the API while the token is still stored, but never block signing out on it.
    void api("/auth/logout", { method: "POST" }).catch(() => {})
    localStorage.removeItem("ff_token")
    localStorage.removeItem("ff_role")
    localStorage.removeItem("ff_branch")
    localStorage.removeItem("ff_user")
    clearAllDrafts()
    navigate("admin")
}

/**
 * The sidebar shared by the manager and owner dashboards. Each role supplies its nav groups, the block under the
 * logo (`top`: the manager's branch and shift, the owner's branch switcher), the footer caption and optional
 * per-view badge counts.
 */
export function DashboardSidebar<V extends string>({
    roleLabel,
    groups,
    view,
    onNav,
    top,
    footerDetail,
    badges,
    mobileOpen,
    onCloseMobile,
}: {
    /** Shown next to the logo and in the footer ("Manager" / "Owner"). */
    roleLabel: string
    groups: NavGroup<V>[]
    view: V
    onNav: (view: V) => void
    top: React.ReactNode
    footerDetail: React.ReactNode
    /** Count pills shown on the right of a nav item when above zero. */
    badges?: Partial<Record<V, number>>
    mobileOpen: boolean
    onCloseMobile: () => void
}) {
    // Gallery, Product Photos, settings and audit log live under a collapsible "More" so the
    // sidebar fits a laptop screen; it opens by itself when one of its pages is active.
    const [moreOpen, setMoreOpen] = useState(false)
    const moreViews = groups.find((group) => group.groupLabel === "More")?.items.map((item) => item.view) ?? []
    const showMore = moreOpen || moreViews.includes(view)

    return (
        <SidebarShell mobileOpen={mobileOpen} onCloseMobile={onCloseMobile}>
            <div className="border-b border-border px-5 pb-[18px] pt-[22px]">
                {/* Logo mark only; the label says which dashboard is open. */}
                <div className="flex items-center gap-3">
                    <ShieldLogo />
                    <p className="text-base font-semibold text-foreground">{roleLabel}</p>
                </div>
            </div>

            {top}

            <nav className="flex-1 px-3.5 py-3.5">
                {groups.map((group) => (
                    <div key={group.groupLabel} className="mb-4 last:mb-0">
                        {group.groupLabel === "More" ? (
                            <button
                                type="button"
                                onClick={() => setMoreOpen((open) => !open)}
                                aria-expanded={showMore}
                                className="mb-1 flex min-h-7 w-full cursor-pointer items-center justify-between rounded-lg border-none bg-transparent p-0 text-left text-xs font-medium text-muted-foreground hover:text-foreground max-md:min-h-11"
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
                                const badgeCount = badges?.[item.view] ?? 0
                                const active = view === item.view
                                return (
                                    <button
                                        key={item.view}
                                        type="button"
                                        aria-current={active ? "page" : undefined}
                                        onClick={() => {
                                            onNav(item.view)
                                            onCloseMobile()
                                        }}
                                        className={cn(
                                            "relative flex w-full cursor-pointer items-center gap-[9px] rounded-xl bg-transparent px-[11px] py-[9px] text-left text-[13px] max-md:min-h-11",
                                            active
                                                ? "font-semibold text-foreground"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId={`${roleLabel.toLowerCase()}-nav-active`}
                                                className="absolute inset-0 -z-0 rounded-xl bg-white/12 shadow-[inset_0_1px_0_rgb(255_255_255/0.10)]"
                                                transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                                            />
                                        )}
                                        <span className="relative z-10 flex w-full items-center gap-[9px]">
                                            {item.icon}
                                            {item.label}
                                            {badgeCount > 0 && (
                                                <span className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[12px] font-bold text-primary-foreground">
                                                    {badgeCount}
                                                </span>
                                            )}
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
                        <span className="text-xs font-bold text-primary-foreground">{roleLabel.charAt(0)}</span>
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">{roleLabel}</p>
                        {footerDetail}
                    </div>
                    <div className="ml-auto flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => navigate("change-password")}
                            title="Change password"
                            aria-label="Change password"
                            className="flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[rgb(248_247_255/0.06)] text-muted-foreground transition-colors hover:bg-[rgb(248_247_255/0.12)] hover:text-foreground max-md:min-h-11 max-md:min-w-11"
                        >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                                <circle cx="6" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground" />
                                <path d="M8.2 7.8L14 2M11.5 4.5L13.5 6.5M9.5 6.5L11 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            onClick={signOut}
                            title="Sign out"
                            aria-label="Sign out"
                            className="flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[rgb(248_247_255/0.06)] text-muted-foreground transition-colors hover:bg-[rgb(248_247_255/0.12)] hover:text-foreground max-md:min-h-11 max-md:min-w-11"
                        >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                                <path d="M10 2l4 4-4 4M14 6H6a4 4 0 0 0 0 8h1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </SidebarShell>
    )
}
