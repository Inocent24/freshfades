import { useEffect, useState } from "react"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { OwnerSidebar } from "@/components/owner/OwnerSidebar"
import { OwnerOverview } from "@/components/owner/OwnerOverview"
import { OwnerAppointments } from "@/components/owner/OwnerAppointments"
import { OwnerStaff } from "@/components/owner/OwnerStaff"
import { OwnerRevenue } from "@/components/owner/OwnerRevenue"
import { OwnerLoyalty } from "@/components/owner/OwnerLoyalty"
import { OwnerBranchStock } from "@/components/owner/OwnerBranchStock"
import { OwnerExports } from "@/components/owner/OwnerExports"
import { InventoryPanel } from "@/components/dashboard/InventoryPanel"
import { AuditLogPanel } from "@/components/dashboard/AuditLogPanel"
import { loadInventory } from "@/components/dashboard/dashboard-data"
import { loadAllAudit } from "@/lib/audit"
import type { InventoryItem } from "@/lib/inventory"

export type OwnerView = "overview" | "appts" | "staff" | "revenue" | "inventory" | "loyalty" | "stock" | "audit" | "exports"

const VIEW_TITLES: Record<OwnerView, string> = {
    overview: "Overview",
    appts: "Appointments",
    staff: "Staff",
    revenue: "Revenue",
    inventory: "Inventory",
    loyalty: "Loyalty Programme",
    stock: "Branch Stock",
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

    const branch = BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0]

    useEffect(() => {
        if (!localStorage.getItem("ff_role")) navigate("login")
        else if (localStorage.getItem("ff_must_change") === "1") navigate("change-password")
    }, [])

    useEffect(() => {
        localStorage.setItem("ff_inventory_owner", JSON.stringify(inventory))
    }, [inventory])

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

    const now = new Date()
    const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    const monthLabel = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })

    return (
        <div className="flex min-h-screen bg-background font-sans text-foreground">
            <OwnerSidebar activeBranch={branchId} onSelectBranch={setBranchId} view={view} onNav={setView} />

            <main className="min-h-screen flex-1 overflow-y-auto">
                {/* Top bar */}
                <div className="sticky top-0 z-40 flex h-[60px] items-center justify-between border-b border-border bg-card px-7">
                    <div>
                        <h1 className="font-serif text-base font-bold text-foreground">{VIEW_TITLES[view]}</h1>
                        <p className="mt-px text-[11px] text-muted-foreground">{branch.name} · {today}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <div className="relative cursor-pointer">
                            <div className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-border bg-background">
                                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                                    <path
                                        d="M8 2a5 5 0 0 1 5 5v2l1 2H2l1-2V7a5 5 0 0 1 5-5zM6.5 13a1.5 1.5 0 0 0 3 0"
                                        className="stroke-muted-foreground"
                                        strokeWidth="1.4"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            </div>
                            <div className="absolute -right-[3px] -top-[3px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary">
                                <span className="text-[8px] font-bold text-primary-foreground">3</span>
                            </div>
                        </div>
                        <button
                            onClick={() => navigate("home")}
                            className="cursor-pointer whitespace-nowrap rounded-[4px] border-none bg-foreground px-4 py-2 text-[11px] font-semibold tracking-[1px] text-primary"
                        >
                            VIEW SITE ↗
                        </button>
                    </div>
                </div>

                <div className="px-7 py-6 max-md:px-4">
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
                    {view === "stock" && <OwnerBranchStock />}
                    {view === "audit" && <AuditLogPanel entries={loadAllAudit()} allowBranchFilter />}
                    {view === "exports" && <OwnerExports />}
                </div>
            </main>
        </div>
    )
}
