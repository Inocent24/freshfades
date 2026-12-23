import { useEffect, useRef, useState } from "react"
import { useRiseOnScroll } from "@/components/dashboard/use-rise-on-scroll"
import { useDashboardTitle } from "@/lib/use-route-effects"
import { motion } from "motion/react"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { DashboardTopBar } from "@/components/dashboard/DashboardTopBar"
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar"
import { OWNER_NAV } from "@/components/owner/owner-nav"
import { OwnerSidebarTop } from "@/components/owner/OwnerSidebarTop"
import { OwnerOverview } from "@/components/owner/OwnerOverview"
import { AppointmentsPanel } from "@/components/dashboard/AppointmentsPanel"
import { OwnerStaff } from "@/components/owner/OwnerStaff"
import { BarbersPanel } from "@/components/dashboard/BarbersPanel"
import { OwnerRevenue } from "@/components/owner/OwnerRevenue"
import { OwnerExpenses } from "@/components/owner/OwnerExpenses"
import { OwnerAnalytics } from "@/components/owner/OwnerAnalytics"
import { OwnerBranchStock } from "@/components/owner/OwnerBranchStock"
import { OwnerShiftReports } from "@/components/owner/OwnerShiftReports"
import { OwnerRestockRequests } from "@/components/owner/OwnerRestockRequests"
import { OwnerBranchSettings } from "@/components/owner/OwnerBranchSettings"
import { OwnerExports } from "@/components/owner/OwnerExports"
import { InventoryPanel } from "@/components/dashboard/InventoryPanel"
import { GalleryManagementPanel } from "@/components/dashboard/GalleryManagementPanel"
import { ProductPhotosPanel } from "@/components/dashboard/ProductPhotosPanel"
import { ServicesPricingPanel } from "@/components/dashboard/ServicesPricingPanel"
import { BarberCommissionPanel } from "@/components/dashboard/BarberCommissionPanel"
import { AuditLogPanel } from "@/components/dashboard/AuditLogPanel"
import { NotificationBell } from "@/components/dashboard/NotificationBell"
import { Skeleton } from "@/components/dashboard/primitives"
import { fetchAudit, type AuditEntry } from "@/lib/audit"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import {
    adjustInventoryStock,
    createInventoryItem,
    deleteInventoryItem,
    fetchInventory,
    updateInventoryItem,
    type InventoryItem,
} from "@/lib/inventory"
import { fetchRestockRequests, reviewRestockRequestApi, type RestockRequest } from "@/lib/restock"

export type OwnerView = "overview" | "appts" | "staff" | "barbers" | "revenue" | "expenses" | "commission" | "shiftReports" | "analytics" | "services" | "inventory" | "stock" | "gallery" | "shopPhotos" | "settings" | "audit" | "exports"

const VIEW_TITLES: Record<OwnerView, string> = {
    overview: "Overview",
    appts: "Appointments",
    staff: "Staff",
    barbers: "Barbers",
    revenue: "Revenue",
    expenses: "Expenses",
    commission: "Barber Commission",
    shiftReports: "Shift Reports",
    analytics: "Analytics",
    services: "Services & Pricing",
    inventory: "Inventory",
    stock: "Branch Stock",
    gallery: "Gallery",
    shopPhotos: "Product Photos",
    settings: "Branch Settings",
    audit: "Audit Log",
    exports: "Export Reports",
}

/** Views that show only the sidebar's chosen branch, so the top bar names it. */
const BRANCH_SCOPED_VIEWS: ReadonlySet<OwnerView> = new Set<OwnerView>(["overview", "inventory", "settings"])

export default function OwnerDashboardPage() {
    const rootRef = useRef<HTMLDivElement>(null)
    useRiseOnScroll(rootRef)
    const [view, setView] = useState<OwnerView>("overview")
    useDashboardTitle(VIEW_TITLES[view], "Owner")
    const [branchId, setBranchId] = useState(BRANCHES[0].id)
    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [inventoryLoading, setInventoryLoading] = useState(true)
    const [restockRequests, setRestockRequests] = useState<RestockRequest[]>([])
    const [apiError, setApiError] = useState<string | null>(null)
    const [mobileNavOpen, setMobileNavOpen] = useState(false)
    const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([])

    const branch = BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0]

    useEffect(() => {
        const role = localStorage.getItem("ff_role")
        if (!role) navigate("admin")
        else if (localStorage.getItem("ff_must_change") === "1") navigate("change-password")
        // Managers who land here get their own dashboard, not a half-broken owner shell.
        else if (role !== "OWNER") navigate("manager")
    }, [])

    /** 401 bounces to login (stale/expired token); everything else surfaces as the error banner. */
    function handleLoadError(error: unknown, fallback: string) {
        if (error instanceof ApiRequestError && error.status === 401) {
            navigate("admin")
            return
        }
        setApiError(error instanceof ApiRequestError ? error.message : fallback)
    }

    // Refetched each time the audit view opens so it reflects every device's actions.
    useEffect(() => {
        if (view !== "audit") return
        fetchAudit()
            .then(setAuditEntries)
            .catch((error: unknown) => handleLoadError(error, "Could not load the audit log."))
    }, [view])

    useEffect(() => {
        fetchRestockRequests()
            .then(setRestockRequests)
            .catch((error: unknown) => handleLoadError(error, "Could not load restock requests."))
    }, [])

    useEffect(() => {
        fetchInventory(branchId)
            .then(setInventory)
            .catch((error: unknown) => handleLoadError(error, "Could not load inventory."))
            .finally(() => setInventoryLoading(false))
    }, [branchId])

    const adjustItem = async (item: InventoryItem, delta: number) => {
        try {
            const updated = await adjustInventoryStock(item.id, delta)
            setInventory((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
        } catch (error) {
            handleLoadError(error, "Could not update stock.")
        }
    }

    const addItem = async (input: { name: string; category: string; stock: number; price: number; imageUrl?: string }): Promise<boolean> => {
        try {
            const item = await createInventoryItem({ ...input, branchId })
            setInventory((current) => [...current, item])
            toast.success("Item added")
            return true
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not add the item.")
            return false
        }
    }

    const removeItem = async (item: InventoryItem): Promise<boolean> => {
        try {
            await deleteInventoryItem(item.id)
            setInventory((current) => current.filter((entry) => entry.id !== item.id))
            return true
        } catch (error) {
            handleLoadError(error, "Could not remove the item.")
            return false
        }
    }

    const editItem = async (item: InventoryItem): Promise<boolean> => {
        try {
            const updated = await updateInventoryItem(item.id, {
                name: item.name,
                category: item.category,
                price: item.price,
                imageUrl: item.imageUrl ?? undefined,
            })
            setInventory((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
            return true
        } catch (error) {
            handleLoadError(error, "Could not update the item.")
            return false
        }
    }

    const reviewRestockRequest = async (
        request: RestockRequest,
        status: "approved" | "rejected",
        reviewNote?: string,
    ): Promise<boolean> => {
        try {
            const updated = await reviewRestockRequestApi(request.id, status, reviewNote)
            setRestockRequests((current) => current.map((r) => (r.id === updated.id ? updated : r)))
            return true
        } catch (error) {
            handleLoadError(error, "Could not update the restock request.")
            return false
        }
    }

    const pendingRestockCount = restockRequests.filter((r) => r.status === "pending").length

    const now = new Date()
    const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    const monthLabel = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })

    return (
        <div ref={rootRef} className="ff-dash flex min-h-screen bg-background font-sans text-foreground">
            <DashboardSidebar
                roleLabel="Owner"
                groups={OWNER_NAV}
                view={view}
                onNav={setView}
                top={<OwnerSidebarTop activeBranch={branchId} onSelectBranch={setBranchId} />}
                footerDetail={<p className="text-[12px] text-muted-foreground">All Branches</p>}
                badges={{ stock: pendingRestockCount }}
                mobileOpen={mobileNavOpen}
                onCloseMobile={() => setMobileNavOpen(false)}
            />

            <main className="relative z-[1] min-h-screen min-w-0 flex-1">
                <DashboardTopBar
                    title={VIEW_TITLES[view]}
                    subtitle={BRANCH_SCOPED_VIEWS.has(view) ? `${branch.name} · ${today}` : today}
                    onOpenNav={() => setMobileNavOpen(true)}
                    bell={<NotificationBell />}
                    action={
                        <button
                            onClick={() => navigate("home")}
                            className="neu-btn-primary cursor-pointer whitespace-nowrap rounded-xl px-4 py-2 text-[13px] font-semibold sm:text-xs"
                        >
                            View site ↗
                        </button>
                    }
                />


                <div className="relative overflow-x-auto px-8 py-7 max-md:px-4">
                    {apiError && (
                        <div className="mb-[18px] flex items-center gap-3 rounded-2xl neu-inset px-5 py-4">
                            <p role="alert" className="text-[13px] font-medium text-destructive">{apiError}</p>
                            <button
                                onClick={() => setApiError(null)}
                                aria-label="Dismiss"
                                className="ml-auto cursor-pointer bg-transparent p-1 text-destructive hover:text-destructive max-md:min-h-11 max-md:min-w-11"
                            >
                                ✕
                            </button>
                        </div>
                    )}
                    <motion.div
                        key={view}
                        // No blur/filter here: a leftover filter would trap the fixed-position modals inside this box.
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    >
                        {view === "overview" && <OwnerOverview
                                branchId={branch.id}
                                branchName={branch.name}
                                onNav={setView}
                                lowStockCount={inventoryLoading ? null : inventory.filter((item) => item.stock <= 5).length}
                                pendingRestock={pendingRestockCount}
                            />}
                        {view === "appts" && <AppointmentsPanel />}
                        {view === "staff" && <OwnerStaff />}
                        {view === "barbers" && <BarbersPanel />}
                        {view === "revenue" && <OwnerRevenue monthLabel={monthLabel} />}
                        {view === "expenses" && <OwnerExpenses />}
                        {view === "commission" && <BarberCommissionPanel allowBranchFilter />}
                        {view === "shiftReports" && <OwnerShiftReports />}
                        {view === "analytics" && <OwnerAnalytics />}
                        {view === "services" && <ServicesPricingPanel />}
                        {view === "inventory" &&
                            (inventoryLoading ? (
                                <div className="space-y-2.5">
                                    {Array.from({ length: 5 }).map((_, index) => (
                                        <Skeleton key={index} className="h-12 w-full" />
                                    ))}
                                </div>
                            ) : (
                                <InventoryPanel
                                    inventory={inventory}
                                    onAdjust={(item, delta) => void adjustItem(item, delta)}
                                    onAddItem={(input) => addItem(input)}
                                    onRemove={(item) => removeItem(item)}
                                    onEdit={(item) => editItem(item)}
                                />
                            ))}
                        {view === "stock" && (
                            <>
                                <OwnerRestockRequests
                                    requests={restockRequests}
                                    onReview={(r, s, n) => reviewRestockRequest(r, s, n)}
                                />
                                <OwnerBranchStock />
                            </>
                        )}
                        {view === "gallery" && <GalleryManagementPanel />}
                        {view === "shopPhotos" && <ProductPhotosPanel />}
                        {view === "settings" && <OwnerBranchSettings key={branch.id} branchId={branch.id} branchName={branch.name} />}
                        {view === "audit" && <AuditLogPanel entries={auditEntries} allowBranchFilter />}
                        {view === "exports" && <OwnerExports />}
                    </motion.div>
                </div>
            </main>
        </div>
    )
}
