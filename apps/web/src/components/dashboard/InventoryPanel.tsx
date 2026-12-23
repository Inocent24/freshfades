import { useEffect, useId, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, Modal } from "@/components/dashboard/primitives"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { STOCK_CATEGORIES, formatMk, stockStatus } from "@/components/dashboard/dashboard-data"
import { assetUrl, ApiRequestError } from "@/lib/api"
import { uploadInventoryImage, type InventoryItem } from "@/lib/inventory"
import { toast } from "@/lib/toast"

const GRID = "grid grid-cols-[2fr_1fr_120px_1fr_1fr_120px] items-center gap-2"
/** Each item on phones: product + status on one line, stepper / price / actions on the next. */
const ROW_PHONE = "max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:gap-y-2"

const MAX_FILE_BYTES = 20 * 1024 * 1024

const inputClass =
    "w-full rounded-md border border-border bg-card px-2.5 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"

function StepperButton({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="neu-btn flex h-8 w-8 cursor-pointer max-md:min-h-11 max-md:min-w-11 items-center justify-center rounded-xl text-sm leading-none text-muted-foreground hover:text-foreground"
        >
            {label}
        </button>
    )
}

/** Stroke-based "product" glyph placeholder, matching the dashed empty-state icon style used elsewhere. */
function ProductPlaceholder({ className }: { className?: string }) {
    return (
        <div className={cn("flex shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted text-muted-foreground", className)}>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path
                    d="M3 9.5L12 4l9 5.5M3 9.5V18a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 18V9.5M3 9.5l4.5 3M21 9.5l-4.5 3M7.5 12.5h9"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </div>
    )
}

export function InventoryPanel({
    inventory,
    onAdjust,
    onAddItem,
    onRemove,
    onEdit,
    canRequestRestock = false,
    onRequestRestock,
}: {
    inventory: InventoryItem[]
    onAdjust: (item: InventoryItem, delta: number) => void
    /** Returns whether the item was added — the form only clears and closes on true. */
    onAddItem: (input: { name: string; category: string; stock: number; price: number; imageUrl?: string }) => Promise<boolean>
    /** Returns whether the removal succeeded — the panel only toasts/closes on true. */
    onRemove: (item: InventoryItem) => Promise<boolean>
    /** Returns whether the edit succeeded — the panel only toasts/closes on true. */
    onEdit: (item: InventoryItem) => Promise<boolean>
    /** Managers get a "request restock from owner" action on the low-stock banner. */
    canRequestRestock?: boolean
    /** Per-row restock trigger — only the manager's dashboard passes this. */
    onRequestRestock?: (item: InventoryItem) => void
}) {
    const fieldId = useId()
    const newNameRef = useRef<HTMLInputElement>(null)
    const [showAdd, setShowAdd] = useState(false)
    const [newName, setNewName] = useState("")
    const [newCategory, setNewCategory] = useState(STOCK_CATEGORIES[0])
    const [newStock, setNewStock] = useState("")
    const [newPrice, setNewPrice] = useState("")
    const [newImageFile, setNewImageFile] = useState<File | null>(null)
    const [newImagePreview, setNewImagePreview] = useState<string | null>(null)
    const [newImageError, setNewImageError] = useState<string | null>(null)
    const [addSaving, setAddSaving] = useState<"uploading" | "saving" | null>(null)

    const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null)

    const [editTarget, setEditTarget] = useState<InventoryItem | null>(null)
    const [editName, setEditName] = useState("")
    const [editCategory, setEditCategory] = useState("")
    const [editPrice, setEditPrice] = useState("")
    const [editImageFile, setEditImageFile] = useState<File | null>(null)
    const [editImagePreview, setEditImagePreview] = useState<string | null>(null)
    const [editImageError, setEditImageError] = useState<string | null>(null)
    const [editSaving, setEditSaving] = useState(false)

    // Revoke object URLs when they change or the component unmounts.
    useEffect(() => {
        return () => {
            if (newImagePreview) URL.revokeObjectURL(newImagePreview)
        }
    }, [newImagePreview])
    useEffect(() => {
        return () => {
            if (editImagePreview) URL.revokeObjectURL(editImagePreview)
        }
    }, [editImagePreview])

    useEffect(() => {
        if (showAdd) newNameRef.current?.focus()
    }, [showAdd])

    const lowCount = inventory.filter((item) => item.stock <= 3).length

    const toggleAdd = () => {
        setShowAdd((open) => !open)
        setNewName("")
        setNewCategory(STOCK_CATEGORIES[0])
        setNewStock("")
        setNewPrice("")
        setNewImageFile(null)
        setNewImagePreview(null)
        setNewImageError(null)
    }

    const onNewFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0] ?? null
        setNewImageError(null)
        if (!selected) {
            setNewImageFile(null)
            setNewImagePreview(null)
            return
        }
        if (selected.size > MAX_FILE_BYTES) {
            setNewImageError("That image is larger than 20MB — please choose a smaller file.")
            setNewImageFile(null)
            setNewImagePreview(null)
            return
        }
        setNewImageFile(selected)
        setNewImagePreview(URL.createObjectURL(selected))
    }

    const addItem = async () => {
        if (addSaving || !newName.trim() || !newStock || !newPrice) return

        let imageUrl: string | undefined
        if (newImageFile) {
            setAddSaving("uploading")
            try {
                imageUrl = await uploadInventoryImage(newImageFile)
            } catch (error) {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not upload the image.")
                setAddSaving(null)
                return
            }
        }

        setAddSaving("saving")
        const ok = await onAddItem({
            name: newName.trim(),
            category: newCategory,
            stock: Math.max(0, parseInt(newStock) || 0),
            price: parseInt(newPrice.replace(/[^0-9]/g, "")) || 0,
            ...(imageUrl ? { imageUrl } : {}),
        })
        setAddSaving(null)
        if (ok) toggleAdd()
    }

    const openEdit = (item: InventoryItem) => {
        setEditTarget(item)
        setEditName(item.name)
        setEditCategory(item.category)
        setEditPrice(String(item.price))
        setEditImageFile(null)
        setEditImagePreview(null)
        setEditImageError(null)
    }

    const closeEdit = () => setEditTarget(null)

    const confirmRemove = async () => {
        if (!deleteTarget) return
        const ok = await onRemove(deleteTarget)
        if (ok) toast.success("Item removed")
        setDeleteTarget(null)
    }

    const onEditFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0] ?? null
        setEditImageError(null)
        if (!selected) {
            setEditImageFile(null)
            setEditImagePreview(null)
            return
        }
        if (selected.size > MAX_FILE_BYTES) {
            setEditImageError("That image is larger than 20MB — please choose a smaller file.")
            setEditImageFile(null)
            setEditImagePreview(null)
            return
        }
        setEditImageFile(selected)
        setEditImagePreview(URL.createObjectURL(selected))
    }

    const saveEdit = async () => {
        if (!editTarget || !editName.trim() || !editPrice) return

        let imageUrl = editTarget.imageUrl
        setEditSaving(true)
        if (editImageFile) {
            try {
                imageUrl = await uploadInventoryImage(editImageFile)
            } catch (error) {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not upload the image.")
                setEditSaving(false)
                return
            }
        }

        const ok = await onEdit({
            ...editTarget,
            name: editName.trim(),
            category: editCategory,
            price: parseInt(editPrice.replace(/[^0-9]/g, "")) || 0,
            imageUrl,
        })
        setEditSaving(false)
        if (ok) {
            toast.success("Item updated")
            setEditTarget(null)
        }
    }

    return (
        <div>
            {lowCount > 0 && (
                <div className="mb-[18px] flex items-center gap-3 rounded-xl border border-warn/30 bg-warn-soft px-5 py-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warn-soft">
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 2L14 13H2L8 2Z" className="stroke-amber-500" strokeWidth="1.5" strokeLinejoin="round" />
                            <path d="M8 7v3M8 11.5v.5" className="stroke-amber-500" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                    </div>
                    <p className="text-[13px] font-medium text-warn">
                        <strong>{lowCount} {lowCount === 1 ? "item" : "items"}</strong>{" "}
                        {canRequestRestock
                            ? "running low — request restocking from owner."
                            : "are running low and need restocking soon."}
                    </p>
                </div>
            )}

            <Card>
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                    <h2 className="font-sans text-sm font-bold text-foreground">Stock items</h2>
                    <button
                        onClick={toggleAdd}
                        disabled={addSaving !== null}
                        aria-expanded={showAdd}
                        className="neu-btn-primary cursor-pointer rounded-xl px-4 py-[7px] text-[12px] font-bold"
                    >
                        Add item
                    </button>
                </div>
                {showAdd && (
                    <div className="border-b-2 border-dashed border-border bg-muted/50 px-5 py-[18px]">
                        <p className="mb-3.5 text-xs font-medium text-muted-foreground">New item</p>
                        <div className="mb-3.5 flex items-center gap-3">
                            {newImagePreview ? (
                                <img src={newImagePreview} alt="" className="h-12 w-12 rounded-md object-cover" />
                            ) : (
                                <ProductPlaceholder className="h-12 w-12" />
                            )}
                            <label className="neu-btn cursor-pointer rounded-xl px-3 py-[7px] text-[12px] font-semibold text-muted-foreground hover:text-foreground">
                                Choose image…
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={onNewFileChange}
                                    className="hidden"
                                />
                            </label>
                            {newImageError && <p className="text-xs text-destructive">{newImageError}</p>}
                        </div>
                        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] items-end gap-2.5 max-md:grid-cols-2">
                            <div>
                                <label htmlFor={`${fieldId}-name`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Product name</label>
                                <input ref={newNameRef} id={`${fieldId}-name`} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Hair Pomade" className={inputClass} />
                            </div>
                            <div>
                                <label htmlFor={`${fieldId}-category`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Category</label>
                                <select id={`${fieldId}-category`} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                                    {STOCK_CATEGORIES.map((category) => (
                                        <option key={category}>{category}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor={`${fieldId}-stock`} className="mb-[5px] block text-xs font-medium text-muted-foreground">In stock</label>
                                <input id={`${fieldId}-stock`} value={newStock} onChange={(e) => setNewStock(e.target.value)} type="number" placeholder="0" className={inputClass} />
                            </div>
                            <div>
                                <label htmlFor={`${fieldId}-price`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Price (MK)</label>
                                <input id={`${fieldId}-price`} value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="e.g. 15000" className={inputClass} />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => void addItem()}
                                    disabled={addSaving !== null}
                                    className="neu-btn-primary cursor-pointer whitespace-nowrap rounded-xl px-[18px] py-[9px] text-[12px] font-bold disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {addSaving === "uploading" ? "Uploading…" : "Save"}
                                </button>
                                <button
                                    onClick={toggleAdd}
                                    disabled={addSaving !== null}
                                    className="neu-btn cursor-pointer rounded-xl px-3 py-[9px] text-[13px] text-muted-foreground"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                <div className={cn(GRID, "border-b border-border bg-muted px-5 py-3 max-md:hidden")}>
                    {["Product", "Category", "In stock", "Sell price", "Status", ""].map((header, index) => (
                        <span key={index} className="text-xs font-medium text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {inventory.map((item) => {
                    const status = stockStatus(item.stock)
                    return (
                        <div key={item.id} className={cn(GRID, ROW_PHONE, "border-b border-muted px-5 py-3")}>
                            <span className="flex min-w-0 items-center gap-2.5 max-md:order-1 max-md:flex-1">
                                {item.imageUrl ? (
                                    <img src={assetUrl(item.imageUrl)} alt="" className="h-8 w-8 shrink-0 rounded-md object-cover" />
                                ) : (
                                    <ProductPlaceholder className="h-8 w-8" />
                                )}
                                <span className="min-w-0">
                                    <span className="block text-[13px] font-semibold text-foreground md:truncate max-md:break-words">{item.name}</span>
                                    <span className="block text-xs text-muted-foreground md:hidden">{item.category}</span>
                                </span>
                            </span>
                            <span className="text-xs text-muted-foreground max-md:hidden">{item.category}</span>
                            <div className="flex items-center gap-1.5 max-md:order-4">
                                <StepperButton label="−" onClick={() => onAdjust(item, -1)} />
                                <span className={cn("min-w-5 text-center text-[13px] font-bold", status.textClass)}>{item.stock}</span>
                                <StepperButton label="+" onClick={() => onAdjust(item, 1)} />
                            </div>
                            <span className="text-[13px] tabular-nums text-foreground max-md:order-5 max-md:mr-auto">{formatMk(item.price)}</span>
                            <span className="max-md:order-2 max-md:shrink-0">
                                <Badge tone={status.tone}>{status.label}</Badge>
                            </span>
                            <span aria-hidden="true" className="order-3 hidden h-0 basis-full max-md:block" />
                            <span className="flex items-center gap-1 max-md:order-6 max-md:gap-0.5">
                                {onRequestRestock && (
                                    <button
                                        onClick={() => onRequestRestock(item)}
                                        title="Request restock"
                                        aria-label={`Request restock: ${item.name}`}
                                        className="flex min-h-7 min-w-7 max-md:min-h-11 max-md:min-w-11 cursor-pointer items-center justify-center rounded-[4px] bg-transparent p-1 text-sm text-muted-foreground hover:text-primary"
                                    >
                                        ↑
                                    </button>
                                )}
                                <button
                                    onClick={() => openEdit(item)}
                                    title="Edit"
                                    aria-label={`Edit ${item.name}`}
                                    className="flex min-h-7 min-w-7 max-md:min-h-11 max-md:min-w-11 cursor-pointer items-center justify-center rounded-[4px] bg-transparent p-1 text-muted-foreground hover:text-foreground"
                                >
                                    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none">
                                        <path
                                            d="M11.3 2.3a1.5 1.5 0 0 1 2.1 2.1L5.5 12.3l-2.9.7.7-2.9 7.9-7.8Z"
                                            stroke="currentColor"
                                            strokeWidth="1.3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </button>
                                <button
                                    onClick={() => setDeleteTarget(item)}
                                    title="Remove"
                                    aria-label={`Remove ${item.name}`}
                                    className="flex min-h-7 min-w-7 max-md:min-h-11 max-md:min-w-11 cursor-pointer items-center justify-center rounded-[4px] bg-transparent p-1 text-base text-muted-foreground hover:text-destructive"
                                >
                                    ✕
                                </button>
                            </span>
                        </div>
                    )
                })}
            </Card>

            {editTarget && (
                <Modal title="Edit item" onClose={closeEdit}>
                    <div className="space-y-3.5">
                        <div>
                            <p className="mb-[5px] text-xs font-medium text-muted-foreground">Image</p>
                            <div className="flex items-center gap-3">
                                {editImagePreview ? (
                                    <img src={editImagePreview} alt="" className="h-14 w-14 rounded-md object-cover" />
                                ) : editTarget.imageUrl ? (
                                    <img src={assetUrl(editTarget.imageUrl)} alt="" className="h-14 w-14 rounded-md object-cover" />
                                ) : (
                                    <ProductPlaceholder className="h-14 w-14" />
                                )}
                                <label className="neu-btn cursor-pointer rounded-xl px-3 py-[7px] text-[12px] font-semibold text-muted-foreground hover:text-foreground">
                                    Choose image…
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={onEditFileChange}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                            {editImageError && <p className="mt-1.5 text-xs text-destructive">{editImageError}</p>}
                        </div>
                        <div>
                            <p className="mb-[5px] text-xs font-medium text-muted-foreground">Product name</p>
                            <input value={editName} onChange={(e) => setEditName(e.target.value)} className={inputClass} />
                        </div>
                        <div>
                            <p className="mb-[5px] text-xs font-medium text-muted-foreground">Category</p>
                            <select aria-label="Category" value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                                {STOCK_CATEGORIES.map((category) => (
                                    <option key={category}>{category}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <p className="mb-[5px] text-xs font-medium text-muted-foreground">Price (MK)</p>
                            <input value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className={inputClass} />
                        </div>
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                        <Button className="max-md:min-h-11" variant="outline" onClick={closeEdit}>
                            Cancel
                        </Button>
                        <Button className="max-md:min-h-11" onClick={() => void saveEdit()} disabled={editSaving}>
                            {editSaving ? "Saving…" : "Save"}
                        </Button>
                    </div>
                </Modal>
            )}

            {deleteTarget && (
                <ConfirmDialog
                    title="Remove item?"
                    message={`Remove "${deleteTarget.name}" from inventory? This cannot be undone.`}
                    confirmLabel="Remove"
                    destructive
                    onConfirm={() => void confirmRemove()}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    )
}
