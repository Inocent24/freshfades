import { useState } from "react"
import { Badge, Card } from "@/components/dashboard/primitives"
import { STOCK_CATEGORIES, formatMk, stockStatus, type StockItem } from "@/components/dashboard/dashboard-data"

const GRID = "grid grid-cols-[2fr_1fr_120px_1fr_1fr_60px] items-center gap-2"

const inputClass =
    "w-full rounded-md border border-border bg-card px-2.5 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

function StepperButton({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="flex h-[22px] w-[22px] cursor-pointer items-center justify-center rounded-[4px] border border-border bg-card text-sm leading-none text-muted-foreground hover:text-foreground"
        >
            {label}
        </button>
    )
}

export function InventoryPanel({
    inventory,
    onChange,
    canRequestRestock = false,
    onAudit,
}: {
    inventory: StockItem[]
    onChange: (inventory: StockItem[]) => void
    /** Managers get a "request restock from owner" action on the low-stock banner. */
    canRequestRestock?: boolean
    /** Called with a description on every stock change, for the audit log. */
    onAudit?: (description: string) => void
}) {
    const [showAdd, setShowAdd] = useState(false)
    const [newName, setNewName] = useState("")
    const [newCategory, setNewCategory] = useState(STOCK_CATEGORIES[0])
    const [newStock, setNewStock] = useState("")
    const [newPrice, setNewPrice] = useState("")

    const lowCount = inventory.filter((item) => item.stock <= 3).length

    const adjustStock = (index: number, delta: number) => {
        const item = inventory[index]
        const next = Math.max(0, item.stock + delta)
        if (next !== item.stock) onAudit?.(`${item.name}: stock ${item.stock} → ${next}`)
        onChange(inventory.map((entry, i) => (i === index ? { ...entry, stock: next } : entry)))
    }

    const toggleAdd = () => {
        setShowAdd((open) => !open)
        setNewName("")
        setNewCategory(STOCK_CATEGORIES[0])
        setNewStock("")
        setNewPrice("")
    }

    const addItem = () => {
        if (!newName.trim() || !newStock || !newPrice) return
        const item = {
            name: newName.trim(),
            category: newCategory,
            stock: Math.max(0, parseInt(newStock) || 0),
            price: parseInt(newPrice.replace(/[^0-9]/g, "")) || 0,
        }
        onAudit?.(`Item added: ${item.name} (${item.stock} in stock @ MK${item.price.toLocaleString()})`)
        onChange([...inventory, item])
        toggleAdd()
    }

    return (
        <div>
            {lowCount > 0 && (
                <div className="mb-[18px] flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-50 px-5 py-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 2L14 13H2L8 2Z" className="stroke-amber-500" strokeWidth="1.5" strokeLinejoin="round" />
                            <path d="M8 7v3M8 11.5v.5" className="stroke-amber-500" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                    </div>
                    <p className="text-[13px] font-medium text-amber-900">
                        <strong>{lowCount} {lowCount === 1 ? "item" : "items"}</strong>{" "}
                        {canRequestRestock
                            ? "running low — request restocking from owner."
                            : "are running low and need restocking soon."}
                    </p>
                    {canRequestRestock && (
                        <button className="ml-auto cursor-pointer rounded-md border-none bg-amber-500 px-4 py-2 text-[11px] font-bold tracking-[0.5px] text-foreground">
                            REQUEST RESTOCK
                        </button>
                    )}
                </div>
            )}

            <Card>
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                    <h3 className="font-sans text-sm font-bold text-foreground">Stock Items</h3>
                    <button
                        onClick={toggleAdd}
                        className="cursor-pointer rounded-md border-none bg-primary px-4 py-[7px] text-[11px] font-bold tracking-[1px] text-primary-foreground"
                    >
                        + ADD ITEM
                    </button>
                </div>
                <div className={`${GRID} border-b border-border bg-muted px-5 py-3`}>
                    {["PRODUCT", "CATEGORY", "IN STOCK", "SELL PRICE", "STATUS", ""].map((header, index) => (
                        <span key={index} className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {inventory.map((item, index) => {
                    const status = stockStatus(item.stock)
                    return (
                        <div key={`${item.name}-${index}`} className={`${GRID} border-b border-muted px-5 py-3`}>
                            <span className="truncate text-[13px] font-semibold text-foreground">{item.name}</span>
                            <span className="text-xs text-muted-foreground">{item.category}</span>
                            <div className="flex items-center gap-1.5">
                                <StepperButton label="−" onClick={() => adjustStock(index, -1)} />
                                <span className={`min-w-5 text-center text-[13px] font-bold ${status.textClass}`}>{item.stock}</span>
                                <StepperButton label="+" onClick={() => adjustStock(index, 1)} />
                            </div>
                            <span className="text-[13px] tabular-nums text-foreground">{formatMk(item.price)}</span>
                            <span>
                                <Badge tone={status.tone}>{status.label}</Badge>
                            </span>
                            <button
                                onClick={() => {
                                    onAudit?.(`Item removed: ${item.name}`)
                                    onChange(inventory.filter((_, i) => i !== index))
                                }}
                                title="Remove"
                                className="flex cursor-pointer items-center justify-center rounded-[4px] bg-transparent p-1 text-base text-muted-foreground/40 hover:text-red-500"
                            >
                                ✕
                            </button>
                        </div>
                    )
                })}
                {showAdd && (
                    <div className="border-t-2 border-dashed border-border bg-muted/50 px-5 py-[18px]">
                        <p className="mb-3.5 text-[10px] font-bold tracking-[1.5px] text-muted-foreground">NEW ITEM</p>
                        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] items-end gap-2.5 max-md:grid-cols-2">
                            <div>
                                <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">PRODUCT NAME</p>
                                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Hair Pomade" className={inputClass} />
                            </div>
                            <div>
                                <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">CATEGORY</p>
                                <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={`${inputClass} cursor-pointer`}>
                                    {STOCK_CATEGORIES.map((category) => (
                                        <option key={category}>{category}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">IN STOCK</p>
                                <input value={newStock} onChange={(e) => setNewStock(e.target.value)} type="number" placeholder="0" className={inputClass} />
                            </div>
                            <div>
                                <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">PRICE (MK)</p>
                                <input value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="e.g. 15000" className={inputClass} />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={addItem}
                                    className="cursor-pointer whitespace-nowrap rounded-md border-none bg-foreground px-[18px] py-[9px] text-[11px] font-bold text-primary"
                                >
                                    SAVE
                                </button>
                                <button
                                    onClick={toggleAdd}
                                    className="cursor-pointer rounded-md border border-border bg-transparent px-3 py-[9px] text-[13px] text-muted-foreground"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    )
}
