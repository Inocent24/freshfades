import { cn } from "@/lib/utils"
import { Badge, Card } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE, HEATMAP, HEATMAP_MAX } from "@/components/dashboard/dashboard-data"
import { OWNER_APPOINTMENTS, OWNER_NO_SHOWS, WEEK_DAYS, branchFigures } from "@/components/owner/owner-data"
import { OwnerForecast } from "@/components/owner/OwnerForecast"
import { TopSellersPanels } from "@/components/dashboard/TopSellers"
import {
    CalendarIcon,
    ChartIcon,
    DownloadIcon,
    GalleryIcon,
    ProductIcon,
    QuickActions,
    UserPlusIcon,
} from "@/components/dashboard/QuickActions"
import type { OwnerView } from "@/pages/OwnerDashboardPage"

export function OwnerOverview({
    branchId,
    branchName,
    onNav,
}: {
    branchId: string
    branchName: string
    onNav: (view: OwnerView) => void
}) {
    const figures = branchFigures(branchId)
    const maxWeekly = Math.max(...figures.weeklyRevenue)
    const weekTotal = figures.weeklyRevenue.reduce((sum, value) => sum + value, 0)

    const kpis = [
        { label: "REVENUE TODAY", value: figures.revenueToday, delta: "↑ 12%", deltaClass: "text-green-600", icon: "₲", iconClass: "bg-green-50 text-green-600" },
        { label: "BOOKINGS TODAY", value: figures.bookings, delta: "↑ 3", deltaClass: "text-green-600", icon: "📅", iconClass: "bg-blue-50" },
        { label: "WALK-INS", value: figures.walkIns, delta: "↑ 1", deltaClass: "text-green-600", icon: "🚶", iconClass: "bg-orange-50" },
        { label: "NO-SHOWS", value: figures.noShows, delta: figures.noShowsUpBad ? "↑ 2" : "—", deltaClass: figures.noShowsUpBad ? "text-red-500" : "text-muted-foreground", icon: "⚠", iconClass: "bg-red-50" },
    ]

    const quickActions = [
        { label: "New Appointment", icon: <CalendarIcon />, onClick: () => onNav("appts") },
        { label: "Upload Gallery Photo", icon: <GalleryIcon />, onClick: () => onNav("gallery") },
        { label: "Add Product", icon: <ProductIcon />, onClick: () => onNav("inventory") },
        { label: "Add Staff Member", icon: <UserPlusIcon />, onClick: () => onNav("staff") },
        { label: "View All Reports", icon: <ChartIcon />, onClick: () => onNav("revenue") },
        { label: "Export CSV", icon: <DownloadIcon />, onClick: () => onNav("exports") },
    ]

    return (
        <div>
            <QuickActions actions={quickActions} />

            {/* KPI cards */}
            <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
                {kpis.map((kpi) => (
                    <Card key={kpi.label} className="px-[22px] py-5 shadow-sm">
                        <div className="mb-3.5 flex items-start justify-between">
                            <p className="text-[11px] font-semibold tracking-[0.5px] text-muted-foreground">{kpi.label}</p>
                            <div className={cn("flex h-7 w-7 items-center justify-center rounded-md text-[13px] font-bold", kpi.iconClass)}>
                                {kpi.icon}
                            </div>
                        </div>
                        <p className="font-serif text-[28px] font-bold tabular-nums tracking-[-0.5px] text-foreground">{kpi.value}</p>
                        <div className="mt-1.5 flex items-center gap-[5px]">
                            <span className={cn("text-[11px] font-semibold", kpi.deltaClass)}>{kpi.delta}</span>
                            <span className="text-[11px] text-muted-foreground">vs yesterday</span>
                        </div>
                    </Card>
                ))}
            </div>

            <div className="mb-6 grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
                {/* Weekly revenue bar chart */}
                <Card className="p-[22px]">
                    <div className="mb-[22px] flex items-center justify-between">
                        <div>
                            <h3 className="mb-0.5 font-sans text-sm font-bold text-foreground">Weekly Revenue</h3>
                            <p className="text-[11px] text-muted-foreground">{branchName}</p>
                        </div>
                        <div className="rounded-md bg-muted p-1">
                            <span className="px-2.5 py-1 text-[11px] font-semibold text-primary">This Week</span>
                        </div>
                    </div>
                    <div className="flex h-[130px] items-end gap-2 border-b border-muted pb-2">
                        {figures.weeklyRevenue.map((value, index) => (
                            <div key={WEEK_DAYS[index]} className="flex h-full flex-1 flex-col items-center gap-[5px]">
                                <div className="flex w-full flex-1 items-end">
                                    <div
                                        className={cn(
                                            "w-full rounded-t-[3px] transition-all duration-300",
                                            index === 3 ? "bg-primary" : "bg-border",
                                        )}
                                        style={{ height: `${Math.round((value / maxWeekly) * 100)}%` }}
                                    />
                                </div>
                                <span className="text-[9px] tracking-[0.5px] text-muted-foreground">{WEEK_DAYS[index]}</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-3.5 flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">Total this week</p>
                        <p className="text-lg font-bold tabular-nums text-foreground">MK {Math.round(weekTotal / 1000)}K</p>
                    </div>
                </Card>

                {/* Busy hours */}
                <Card className="p-[22px]">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Busy Hours</h3>
                    <p className="mb-4 text-[11px] text-muted-foreground">Bookings by hour today</p>
                    <div className="flex flex-col gap-[7px]">
                        {HEATMAP.map((slot) => (
                            <div key={slot.hour} className="flex items-center gap-2">
                                <span className="w-9 shrink-0 text-[10px] text-muted-foreground">{slot.hour}</span>
                                <div className="h-3.5 flex-1 overflow-hidden rounded-[3px] bg-muted">
                                    <div
                                        className={cn(
                                            "h-full rounded-[3px]",
                                            slot.count >= 4 ? "bg-primary" : slot.count >= 3 ? "bg-primary/60" : "bg-border",
                                        )}
                                        style={{ width: `${Math.round((slot.count / HEATMAP_MAX) * 100)}%` }}
                                    />
                                </div>
                                <span className="w-4 text-right text-[10px] text-muted-foreground">{slot.count}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-4">
                <OwnerForecast key={branchId} branchId={branchId} branchName={branchName} />
            </div>

            {/* Top services & best-selling products — cross-branch, with its own branch filter */}
            <div className="mb-6">
                <TopSellersPanels allowBranchFilter defaultPeriod="today" />
            </div>

            <div className="grid grid-cols-[2fr_1fr] gap-4 max-md:grid-cols-1">
                {/* Today's queue */}
                <Card className="p-[22px]">
                    <div className="mb-[18px] flex items-center justify-between">
                        <h3 className="font-sans text-sm font-bold text-foreground">Today's Queue</h3>
                        <button
                            onClick={() => onNav("appts")}
                            className="cursor-pointer bg-transparent text-xs font-semibold text-primary"
                        >
                            View all →
                        </button>
                    </div>
                    <div className="flex flex-col">
                        {OWNER_APPOINTMENTS.map((appt) => (
                            <div key={appt.time} className="flex items-center gap-3 border-b border-muted py-[11px] last:border-b-0">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
                                    <span className="text-[13px] font-bold text-primary">{appt.client[0]}</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13px] font-semibold text-foreground">{appt.client}</p>
                                    <p className="text-[11px] text-muted-foreground">{appt.service} · {appt.barber}</p>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-xs font-semibold text-foreground">{appt.time}</p>
                                    <Badge tone={APPT_STATUS_TONE[appt.status]}>{appt.status}</Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* No-show tracker */}
                <Card className="p-[22px]">
                    <div className="mb-4 flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-red-500" />
                        <h3 className="font-sans text-sm font-bold text-foreground">No-Show Alerts</h3>
                    </div>
                    <div className="flex flex-col gap-2.5">
                        {OWNER_NO_SHOWS.map((noShow) => (
                            <div key={noShow.name} className="rounded-lg border border-red-200 bg-red-50/50 p-3">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-xs font-bold text-foreground">{noShow.name}</p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">{noShow.service}</p>
                                        <p className="mt-1 text-[10px] font-semibold text-red-500">{noShow.strikes}</p>
                                    </div>
                                    {noShow.tag && <Badge tone={noShow.tag.tone}>{noShow.tag.label}</Badge>}
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
        </div>
    )
}
