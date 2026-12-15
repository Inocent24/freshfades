import { NAV_ICONS } from "@/components/dashboard/nav-icons"
import type { NavGroup } from "@/components/dashboard/DashboardSidebar"
import type { OwnerView } from "@/pages/OwnerDashboardPage"

export const OWNER_NAV: NavGroup<OwnerView>[] = [
    {
        groupLabel: "Overview",
        items: [
            {
                view: "overview",
                label: "Overview",
                icon: NAV_ICONS.overview,
            },
        ],
    },
    {
        groupLabel: "Appointments",
        items: [
            {
                view: "appts",
                label: "Appointments",
                icon: NAV_ICONS.appts,
            },
        ],
    },
    {
        groupLabel: "Staff",
        items: [
            {
                view: "staff",
                label: "Staff",
                icon: NAV_ICONS.staff,
            },
            {
                view: "barbers",
                label: "Barbers",
                icon: NAV_ICONS.barbers,
            },
        ],
    },
    {
        groupLabel: "Business",
        items: [
            {
                view: "revenue",
                label: "Revenue",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                        <path d="M2 12L6 8l3 3 5-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                ),
            },
            {
                view: "expenses",
                label: "Expenses",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <path d="M2 4l4 4 3-3 5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M14 7.5V11h-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                ),
            },
            {
                view: "commission",
                label: "Barber Commission",
                icon: NAV_ICONS.commission,
            },
            {
                view: "shiftReports",
                label: "Shift Reports",
                icon: NAV_ICONS.report,
            },
            {
                view: "analytics",
                label: "Analytics",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <path d="M2 14V9M6 14V4M10 14V7M14 14V2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                ),
            },
            {
                view: "services",
                label: "Services & Pricing",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <path d="M8.7 1.5H13a1.5 1.5 0 0 1 1.5 1.5v4.3a1.5 1.5 0 0 1-.44 1.06l-6 6a1.5 1.5 0 0 1-2.12 0l-4.3-4.3a1.5 1.5 0 0 1 0-2.12l6-6A1.5 1.5 0 0 1 8.7 1.5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                        <circle cx="10.75" cy="5.25" r="1" fill="currentColor" />
                    </svg>
                ),
            },
            {
                view: "inventory",
                label: "Inventory",
                icon: NAV_ICONS.inventory,
            },
            {
                view: "stock",
                label: "Branch Stock",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <path d="M2 5.5L8 2l6 3.5v5L8 14l-6-3.5v-5z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                        <path d="M2 5.5L8 9l6-3.5M8 9v5" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    </svg>
                ),
            },
            {
                view: "exports",
                label: "Export Reports",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <path d="M8 2v8M5 7l3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M2 11v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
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
                icon: NAV_ICONS.gallery,
            },
            {
                view: "shopPhotos",
                label: "Product Photos",
                icon: NAV_ICONS.shopPhotos,
            },
            {
                view: "settings",
                label: "Branch Settings",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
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
                icon: NAV_ICONS.audit,
            },
        ],
    },
]
