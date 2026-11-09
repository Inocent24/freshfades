import { NAV_ICONS } from "@/components/dashboard/nav-icons"
import type { NavGroup } from "@/components/dashboard/DashboardSidebar"
import type { ManagerView } from "@/pages/ManagerDashboardPage"

export const MANAGER_NAV: NavGroup<ManagerView>[] = [
    {
        groupLabel: "Overview",
        items: [
            {
                view: "overview",
                label: "Today's Overview",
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
                label: "Staff & Clock-In",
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
                view: "payments",
                label: "Record Payment",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" className="shrink-0">
                        <rect x="1" y="4" width="14" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="8" cy="8.5" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M3.5 6.5v0M12.5 10.5v0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                ),
            },
            {
                view: "inventory",
                label: "Inventory",
                icon: NAV_ICONS.inventory,
            },
            {
                view: "report",
                label: "Shift Report",
                icon: (
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" className="shrink-0">
                        <rect x="3" y="1" width="10" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                        <path d="M6 5h4M6 8h4M6 11h2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                ),
            },
            {
                view: "commission",
                label: "Barber Commission",
                icon: NAV_ICONS.commission,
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
                view: "audit",
                label: "Audit Log",
                icon: NAV_ICONS.audit,
            },
        ],
    },
]
