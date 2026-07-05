import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { loadInventory, stockStatus, type StockItem } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"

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
    const inventories = useMemo(
        () => BRANCHES.map((branch) => ({ branch, items: loadInventory(`ff_inventory_${branch.id}`) })),
        [],
    )
    const [flags, setFlags] = useState<string[]>(loadFlags)

    const toggleFlag = (branchId: string, item: string) => {
        const key = flagKey(branchId, item)
        const next = flags.includes(key) ? flags.filter((f) => f !== key) : [...flags, key]
        setFlags(next)
        localStorage.setItem(FLAGS_KEY, JSON.stringify(next))
    }

    // Union of item names across branches, preserving first-seen order.
    const names = inventories.flatMap(({ items }) => items.map((item) => item.name))
        .filter((name, index, all) => all.indexOf(name) === index)

    const grid = "grid grid-cols-[1.6fr_1fr_1fr_1fr_0.7fr] items-center gap-2"
    const flaggedCount = flags.length

    return (
        <div>
            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
                    <div>
                        <h3 className="font-sans text-sm font-bold text-foreground">Stock Across Branches</h3>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Low-stock rows highlighted · click the flag on a branch cell to request a restock
                        </p>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                        {flaggedCount} restock {flaggedCount === 1 ? "request" : "requests"} flagged
                    </span>
                </div>
                <div className={`${grid} border-b border-border bg-muted px-5 py-3`}>
                    <span className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">PRODUCT</span>
                    {BRANCHES.map((branch) => (
                        <span key={branch.id} className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">
                            {branch.name.toUpperCase()}
                        </span>
                    ))}
                    <span className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">TOTAL</span>
                </div>
                {names.map((name) => {
                    const stocks = inventories.map(({ branch, items }) => ({
                        branch,
                        item: items.find((item: StockItem) => item.name === name) ?? null,
                    }))
                    const total = stocks.reduce((sum, { item }) => sum + (item?.stock ?? 0), 0)
                    const isLow = stocks.some(({ item }) => item !== null && item.stock <= LOW_THRESHOLD)
                    return (
                        <div key={name} className={cn(`${grid} border-b border-muted px-5 py-3 last:border-b-0`, isLow && "bg-amber-50/60")}>
                            <span className="truncate text-[13px] font-semibold text-foreground">{name}</span>
                            {stocks.map(({ branch, item }) => {
                                const flagged = flags.includes(flagKey(branch.id, name))
                                return (
                                    <span key={branch.id} className="flex items-center gap-1.5">
                                        {item === null ? (
                                            <span className="text-xs text-muted-foreground/50">—</span>
                                        ) : (
                                            <span className={cn("text-[13px] font-bold tabular-nums", stockStatus(item.stock).textClass)}>
                                                {item.stock}
                                            </span>
                                        )}
                                        {item !== null && (
                                            <button
                                                onClick={() => toggleFlag(branch.id, name)}
                                                title={flagged ? "Restock requested — click to clear" : "Flag for restock"}
                                                className={cn(
                                                    "cursor-pointer rounded-[4px] border-none px-1.5 py-0.5 text-[10px] font-bold",
                                                    flagged
                                                        ? "bg-amber-500 text-white"
                                                        : "bg-muted text-muted-foreground/50 hover:text-amber-600",
                                                )}
                                            >
                                                ⚑
                                            </button>
                                        )}
                                    </span>
                                )
                            })}
                            <span className="text-[13px] font-bold tabular-nums text-foreground">{total}</span>
                        </div>
                    )
                })}
            </Card>
        </div>
    )
}
