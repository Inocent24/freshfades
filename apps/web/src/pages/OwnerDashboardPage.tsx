import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { Button } from "@/components/ui/button"
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar"
import { OWNER_NAV } from "@/components/owner/owner-nav"
import { OwnerSidebarTop } from "@/components/owner/OwnerSidebarTop"
import { OwnerOverview } from "@/components/owner/OwnerOverview"
import { AppointmentsPanel } from "@/components/dashboard/AppointmentsPanel"
import { OwnerStaff } from "@/components/owner/OwnerStaff"
import { BarbersPanel } from "@/components/dashboard/BarbersPanel"
import { OwnerRevenue } from "@/components/owner/OwnerRevenue"
import { OwnerAnalytics } from "@/components/owner/OwnerAnalytics"
import { OwnerLoyalty } from "@/components/owner/OwnerLoyalty"
import { OwnerBranchStock } from "@/components/owner/OwnerBranchStock"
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

export type OwnerView = "overview" | "appts" | "staff" | "barbers" | "revenue" | "commission" | "analytics" | "services" | "inventory" | "loyalty" | "stock" | "gallery" | "shopPhotos" | "settings" | "audit" | "exports"

const VIEW_TITLES: Record<OwnerView, string> = {
    overview: "Overview",
    appts: "Appointments",
    staff: "Staff",
    barbers: "Barbers",
    revenue: "Revenue",
    commission: "Barber Commission",
    analytics: "Analytics",
    services: "Services & Pricing",
    inventory: "Inventory",
    loyalty: "Loyalty Programme",
    stock: "Branch Stock",
    gallery: "Gallery",
    shopPhotos: "Product Photos",
    settings: "Branch Settings",
    audit: "Audit Log",
    exports: "Export Reports",
}

export default function OwnerDashboardPage() {
    const [view, setView] = useState<OwnerView>("overview")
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
        if (!role) navigate("login")
        else if (localStorage.getItem("ff_must_change") === "1") navigate("change-password")
        // Managers who land here get their own dashboard, not a half-broken owner shell.
        else if (role !== "OWNER") navigate("manager")
    }, [])

    /** 401 bounces to login (stale/expired token); everything else surfaces as the error banner. */
    function handleLoadError(error: unknown, fallback: string) {
        if (error instanceof ApiRequestError && error.status === 401) {
            navigate("login")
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

    const addItem = async (input: { name: string; category: string; stock: number; price: number; imageUrl?: string }) => {
        try {
            const item = await createInventoryItem({ ...input, branchId })
            setInventory((current) => [...current, item])
            toast.success("Item added")
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not add the item.")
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
        <div className="ff-dash flex min-h-screen bg-background font-sans text-foreground">
            <div className="ff-dash-ambient" aria-hidden="true" />
            <DashboardSidebar
                roleLabel="Owner"
                groups={OWNER_NAV}
                view={view}
                onNav={setView}
                top={<OwnerSidebarTop activeBranch={branchId} onSelectBranch={setBranchId} />}
                footerDetail={<p className="text-[11px] text-muted-foreground">All Branches</p>}
                badges={{ stock: pendingRestockCount }}
                mobileOpen={mobileNavOpen}
                onCloseMobile={() => setMobileNavOpen(false)}
            />

            <main className="relative min-h-screen flex-1 overflow-y-auto bg-background">
                {/* Top bar */}
                <div className="sticky top-0 z-40 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5 bg-background/85 px-7 py-2.5 backdrop-blur-md max-sm:px-4 sm:flex sm:h-[76px] sm:justify-between sm:py-0">
                    <div className="contents sm:flex sm:items-center sm:gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="col-start-1 row-start-1 lg:hidden"
                            onClick={() => setMobileNavOpen(true)}
                            aria-label="Open navigation"
                        >
                            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                                <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                        </Button>
                        <div className="contents sm:block">
                            <h1 className="col-start-2 row-start-1 truncate text-[28px] text-foreground max-sm:text-[24px]">{VIEW_TITLES[view]}</h1>
                            <p className="col-span-2 col-start-1 row-start-2 mt-px truncate text-[11px] text-muted-foreground sm:mt-0.5">{branch.name} · {today}</p>
                        </div>
                    </div>
                    <div className="contents sm:flex sm:items-center sm:gap-2.5">
                        <div className="col-start-3 row-start-1 flex justify-end">
                        <NotificationBell />
                        </div>
                        <button
                            onClick={() => navigate("home")}
                            className="neu-btn-primary col-start-3 row-start-2 cursor-pointer whitespace-nowrap rounded-xl px-4 py-2 text-[13px] font-semibold sm:text-xs"
                        >
                            View site ↗
                        </button>
                    </div>
                </div>

                <div className="px-8 py-7 max-md:px-4">
                    {apiError && (
                        <div className="mb-[18px] flex items-center gap-3 rounded-2xl neu-inset px-5 py-4">
                            <p className="text-[13px] font-medium text-red-700">{apiError}</p>
                            <button
                                onClick={() => setApiError(null)}
                                className="ml-auto cursor-pointer bg-transparent p-1 text-red-400 hover:text-red-700"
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
                        {view === "overview" && <OwnerOverview branchId={branch.id} branchName={branch.name} onNav={setView} />}
                        {view === "appts" && <AppointmentsPanel />}
                        {view === "staff" && <OwnerStaff />}
                        {view === "barbers" && <BarbersPanel />}
                        {view === "revenue" && <OwnerRevenue monthLabel={monthLabel} />}
                        {view === "commission" && <BarberCommissionPanel allowBranchFilter />}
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
                                    onAddItem={(input) => void addItem(input)}
                                    onRemove={(item) => removeItem(item)}
                                    onEdit={(item) => editItem(item)}
                                />
                            ))}
                        {view === "loyalty" && <OwnerLoyalty />}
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
