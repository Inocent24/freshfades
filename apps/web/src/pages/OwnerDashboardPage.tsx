import { useEffect, useState } from "react"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { Button } from "@/components/ui/button"
import { OwnerSidebar } from "@/components/owner/OwnerSidebar"
import { OwnerOverview } from "@/components/owner/OwnerOverview"
import { OwnerAppointments } from "@/components/owner/OwnerAppointments"
import { OwnerStaff } from "@/components/owner/OwnerStaff"
import { OwnerRevenue } from "@/components/owner/OwnerRevenue"
import { OwnerLoyalty } from "@/components/owner/OwnerLoyalty"
import { OwnerBranchStock } from "@/components/owner/OwnerBranchStock"
import { OwnerRestockRequests } from "@/components/owner/OwnerRestockRequests"
import { OwnerBranchSettings } from "@/components/owner/OwnerBranchSettings"
import { OwnerExports } from "@/components/owner/OwnerExports"
import { InventoryPanel } from "@/components/dashboard/InventoryPanel"
import { GalleryManagementPanel } from "@/components/dashboard/GalleryManagementPanel"
import { AuditLogPanel } from "@/components/dashboard/AuditLogPanel"
import { NotificationBell } from "@/components/dashboard/NotificationBell"
import { loadInventory } from "@/components/dashboard/dashboard-data"
import { loadAllAudit } from "@/lib/audit"
import { ApiRequestError } from "@/lib/api"
import type { InventoryItem } from "@/lib/inventory"
import { fetchRestockRequests, reviewRestockRequestApi, type RestockRequest } from "@/lib/restock"

export type OwnerView = "overview" | "appts" | "staff" | "revenue" | "inventory" | "loyalty" | "stock" | "gallery" | "settings" | "audit" | "exports"

const VIEW_TITLES: Record<OwnerView, string> = {
    overview: "Overview",
    appts: "Appointments",
    staff: "Staff",
    revenue: "Revenue",
    inventory: "Inventory",
    loyalty: "Loyalty Programme",
    stock: "Branch Stock",
    gallery: "Gallery",
    settings: "Branch Settings",
    audit: "Audit Log",
    exports: "Export Reports",
}

export default function OwnerDashboardPage() {
    const [view, setView] = useState<OwnerView>("overview")
    const [branchId, setBranchId] = useState(BRANCHES[0].id)
    // Owner "warehouse" view — stays local (out of scope for the API-backed branch inventories).
    const [inventory, setInventory] = useState<InventoryItem[]>(() =>
        loadInventory("ff_inventory_owner").map((item, index) => ({ id: index, branchId: "owner", ...item })),
    )
    const [restockRequests, setRestockRequests] = useState<RestockRequest[]>([])
    const [apiError, setApiError] = useState<string | null>(null)
    const [mobileNavOpen, setMobileNavOpen] = useState(false)

    const branch = BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0]

    useEffect(() => {
        if (!localStorage.getItem("ff_role")) navigate("login")
        else if (localStorage.getItem("ff_must_change") === "1") navigate("change-password")
    }, [])

    useEffect(() => {
        localStorage.setItem("ff_inventory_owner", JSON.stringify(inventory))
    }, [inventory])

    /** 401 bounces to login (stale/expired token); everything else surfaces as the error banner. */
    function handleLoadError(error: unknown, fallback: string) {
        if (error instanceof ApiRequestError && error.status === 401) {
            navigate("login")
            return
        }
        setApiError(error instanceof ApiRequestError ? error.message : fallback)
    }

    useEffect(() => {
        fetchRestockRequests()
            .then(setRestockRequests)
            .catch((error: unknown) => handleLoadError(error, "Could not load restock requests."))
    }, [])

    const adjustOwnerStock = (item: InventoryItem, delta: number) => {
        setInventory((current) =>
            current.map((entry) => (entry.id === item.id ? { ...entry, stock: Math.max(0, entry.stock + delta) } : entry)),
        )
    }

    const addOwnerItem = (input: { name: string; category: string; stock: number; price: number }) => {
        setInventory((current) => [
            ...current,
            { ...input, id: current.length ? Math.max(...current.map((entry) => entry.id)) + 1 : 0, branchId: "owner" },
        ])
    }

    const removeOwnerItem = (item: InventoryItem) => {
        setInventory((current) => current.filter((entry) => entry.id !== item.id))
    }

    const reviewRestockRequest = async (request: RestockRequest, status: "approved" | "rejected", reviewNote?: string) => {
        const updated = await reviewRestockRequestApi(request.id, status, reviewNote)
        setRestockRequests((current) => current.map((r) => (r.id === updated.id ? updated : r)))
    }

    const pendingRestockCount = restockRequests.filter((r) => r.status === "pending").length

    const now = new Date()
    const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    const monthLabel = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })

    return (
        <div className="flex min-h-screen bg-background font-sans text-foreground">
            <OwnerSidebar
                activeBranch={branchId}
                onSelectBranch={setBranchId}
                view={view}
                onNav={setView}
                pendingRestockCount={pendingRestockCount}
                mobileOpen={mobileNavOpen}
                onCloseMobile={() => setMobileNavOpen(false)}
            />

            <main className="min-h-screen flex-1 overflow-y-auto">
                {/* Top bar */}
                <div className="sticky top-0 z-40 flex h-[60px] items-center justify-between border-b border-border bg-card px-7">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="lg:hidden"
                            onClick={() => setMobileNavOpen(true)}
                            aria-label="Open navigation"
                        >
                            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                                <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                        </Button>
                        <div>
                            <h1 className="font-serif text-base font-bold text-foreground">{VIEW_TITLES[view]}</h1>
                            <p className="mt-px text-[11px] text-muted-foreground">{branch.name} · {today}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <NotificationBell />
                        <button
                            onClick={() => navigate("home")}
                            className="cursor-pointer whitespace-nowrap rounded-[4px] border-none bg-foreground px-4 py-2 text-[11px] font-semibold tracking-[1px] text-primary"
                        >
                            VIEW SITE ↗
                        </button>
                    </div>
                </div>

                <div className="px-7 py-6 max-md:px-4">
                    {apiError && (
                        <div className="mb-[18px] flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-50 px-5 py-4">
                            <p className="text-[13px] font-medium text-red-700">{apiError}</p>
                            <button
                                onClick={() => setApiError(null)}
                                className="ml-auto cursor-pointer bg-transparent p-1 text-red-400 hover:text-red-700"
                            >
                                ✕
                            </button>
                        </div>
                    )}
                    {view === "overview" && <OwnerOverview branchId={branch.id} branchName={branch.name} onNav={setView} />}
                    {view === "appts" && <OwnerAppointments />}
                    {view === "staff" && <OwnerStaff />}
                    {view === "revenue" && <OwnerRevenue monthLabel={monthLabel} />}
                    {view === "inventory" && (
                        <InventoryPanel
                            inventory={inventory}
                            onAdjust={adjustOwnerStock}
                            onAddItem={addOwnerItem}
                            onRemove={removeOwnerItem}
                        />
                    )}
                    {view === "loyalty" && <OwnerLoyalty />}
                    {view === "stock" && (
                        <>
                            <OwnerRestockRequests
                                requests={restockRequests}
                                onReview={(r, s, n) => void reviewRestockRequest(r, s, n)}
                            />
                            <OwnerBranchStock />
                        </>
                    )}
                    {view === "gallery" && <GalleryManagementPanel />}
                    {view === "settings" && <OwnerBranchSettings key={branch.id} branchId={branch.id} branchName={branch.name} />}
                    {view === "audit" && <AuditLogPanel entries={loadAllAudit()} allowBranchFilter />}
                    {view === "exports" && <OwnerExports />}
                </div>
            </main>
        </div>
    )
}
