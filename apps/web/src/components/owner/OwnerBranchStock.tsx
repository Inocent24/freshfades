import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { stockStatus } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { fetchInventory, type InventoryItem } from "@/lib/inventory"

const FLAGS_KEY = "ff_restock_flags"
const LOW_THRESHOLD = 3

function loadFlags(): string[] {
    try {
        return JSON.parse(localStorage.getItem(FLAGS_KEY) ?? "[]") as string[]
    } catch {
        return []
    }
}

const flagKey = (branchId: string, item: string) => `${branchId}|${item}`

export function OwnerBranchStock() {
    // Every branch's stock, from GET /api/inventory (owner token → all branches).
    const [items, setItems] = useState<InventoryItem[] | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [flags, setFlags] = useState<string[]>(loadFlags)

    useEffect(() => {
        fetchInventory()
            .then(setItems)
            .catch((err: unknown) =>
                setError(err instanceof ApiRequestError ? err.message : "Could not load branch stock."),
            )
    }, [])

    const toggleFlag = (branchId: string, item: string) => {
        const key = flagKey(branchId, item)
        const next = flags.includes(key) ? flags.filter((f) => f !== key) : [...flags, key]
        setFlags(next)
        localStorage.setItem(FLAGS_KEY, JSON.stringify(next))
    }

    const grid = "grid grid-cols-[1.6fr_1fr_1fr_1fr_0.7fr] items-center gap-2"
    const flaggedCount = flags.length

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p className="text-[13px] font-medium text-destructive">{error}</p>
            </Card>
        )
    }
    if (!items) {
        return (
            <Card className="px-5 py-8 text-center">
                <p className="text-[13px] text-muted-foreground">Loading branch stock…</p>
            </Card>
        )
    }

    const inventories = BRANCHES.map((branch) => ({
        branch,
        items: items.filter((item) => item.branchId === branch.id),
    }))

    // Union of item names across branches, preserving first-seen order.
    const names = inventories
        .flatMap(({ items: branchItems }) => branchItems.map((item) => item.name))
        .filter((name, index, all) => all.indexOf(name) === index)

    return (
        <div>
            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
                    <div>
                        <h2 className="font-sans text-sm font-bold text-foreground">Stock across branches</h2>
                        <p className="mt-0.5 text-[12px] text-muted-foreground">
                            Low-stock rows highlighted · click the flag on a branch cell to request a restock
                        </p>
                    </div>
                    <span className="text-[12px] text-muted-foreground">
                        {flaggedCount} restock {flaggedCount === 1 ? "request" : "requests"} flagged
                    </span>
                </div>
                <div className={cn(grid, "border-b border-border bg-muted px-5 py-3 max-md:hidden")}>
                    <span className="text-xs font-medium text-muted-foreground">Product</span>
                    {BRANCHES.map((branch) => (
                        <span key={branch.id} className="text-xs font-medium text-muted-foreground">
                            {branch.name}
                        </span>
                    ))}
                    <span className="text-xs font-medium text-muted-foreground">Total</span>
                </div>
                {names.map((name) => {
                    const stocks = inventories.map(({ branch, items: branchItems }) => ({
                        branch,
                        item: branchItems.find((item) => item.name === name) ?? null,
                    }))
                    const total = stocks.reduce((sum, { item }) => sum + (item?.stock ?? 0), 0)
                    const isLow = stocks.some(({ item }) => item !== null && item.stock <= LOW_THRESHOLD)
                    return (
                        <div key={name} className={cn(`${grid} border-b border-muted px-5 py-3 last:border-b-0 max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-1`, isLow && "bg-warn-soft")}>
                            <span className="text-[13px] font-semibold text-foreground max-md:break-words md:truncate">{name}</span>
                            {stocks.map(({ branch, item }) => {
                                const flagged = flags.includes(flagKey(branch.id, name))
                                return (
                                    <span key={branch.id} className="flex items-center gap-1.5 max-md:order-1 max-md:col-span-2 max-md:min-h-11">
                                        <span className="mr-auto text-[13px] text-muted-foreground md:hidden">{branch.name}</span>
                                        {item === null ? (
                                            <span className="text-xs text-muted-foreground">—</span>
                                        ) : (
                                            <span className={cn("text-[13px] font-bold tabular-nums", stockStatus(item.stock).textClass)}>
                                                {item.stock}
                                            </span>
                                        )}
                                        {item !== null && (
                                            <button
                                                onClick={() => toggleFlag(branch.id, name)}
                                                title={flagged ? "Restock requested — click to clear" : "Flag for restock"}
                                                aria-label={flagged ? `Clear restock flag: ${name}` : `Flag ${name} for restock`}
                                                aria-pressed={flagged}
                                                className={cn(
                                                    "inline-flex min-h-6 min-w-6 max-md:min-h-11 max-md:min-w-11 cursor-pointer items-center justify-center rounded-[4px] border-none px-1.5 py-0.5 text-[12px] font-bold",
                                                    flagged
                                                        ? "bg-warn text-white"
                                                        : "bg-muted text-foreground hover:text-warn",
                                                )}
                                            >
                                                ⚑
                                            </button>
                                        )}
                                    </span>
                                )
                            })}
                            <span className="text-[13px] font-bold tabular-nums text-foreground">
                                <span className="md:hidden">Total </span>
                                {total}
                            </span>
                        </div>
                    )
                })}
            </Card>
        </div>
    )
}
