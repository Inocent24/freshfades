import { useCallback, useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { Card, Skeleton } from "@/components/dashboard/primitives"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { EmptyState, TableRow } from "@/components/dashboard/table"
import { STOCK_CATEGORIES, formatMk } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { todayInBlantyre } from "@/lib/bookings"
import {
    EXPENSE_CATEGORIES,
    createExpense,
    deleteExpense,
    fetchExpenseSummary,
    fetchExpenses,
    type Expense,
    type ExpenseCategory,
    type ExpenseSummary,
} from "@/lib/expenses"
import { fetchInventory, type InventoryItem } from "@/lib/inventory"
import { toast } from "@/lib/toast"
import { formatDate } from "@/lib/dates"

const inputClass =
    "w-full rounded-md border border-border bg-card px-3 py-[9px] text-[13px] text-foreground outline-none focus:border-primary"

const NEW_PRODUCT = "new"

/** First and last day of a YYYY-MM month as YYYY-MM-DD. */
function monthRange(month: string): { from: string; to: string } {
    const [year, mon] = month.split("-").map(Number)
    const last = new Date(year, mon, 0).getDate()
    return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` }
}

function parseWhole(value: string): number | null {
    if (!/^\d+$/.test(value.trim())) return null
    return Number(value.trim())
}

function describe(expense: Expense): string {
    if (expense.category === "Product Purchase" && expense.productName) {
        const base = `${expense.quantity ?? ""} × ${expense.productName}`
        return expense.description ? `${base} — ${expense.description}` : base
    }
    return expense.description ?? "—"
}

export function OwnerExpenses() {
    const today = todayInBlantyre()
    const [branchFilter, setBranchFilter] = useState<"all" | string>("all")
    const [month, setMonth] = useState(today.slice(0, 7))
    const [expenses, setExpenses] = useState<Expense[] | null>(null)
    const [summary, setSummary] = useState<ExpenseSummary | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    // Add form
    const [showForm, setShowForm] = useState(false)
    const [formBranch, setFormBranch] = useState(BRANCHES[0].id)
    const [formDate, setFormDate] = useState(today)
    const [category, setCategory] = useState<ExpenseCategory>("Rent")
    const [amount, setAmount] = useState("")
    const [description, setDescription] = useState("")
    const [productChoice, setProductChoice] = useState("")
    const [newName, setNewName] = useState("")
    const [newCategory, setNewCategory] = useState(STOCK_CATEGORIES[0])
    const [newPrice, setNewPrice] = useState("")
    const [quantity, setQuantity] = useState("")
    const [unitCost, setUnitCost] = useState("")
    const [saving, setSaving] = useState(false)
    const [inventory, setInventory] = useState<InventoryItem[]>([])

    const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null)

    const isPurchase = category === "Product Purchase"

    useEffect(() => {
        let cancelled = false
        const { from, to } = monthRange(month)
        const filters = { branchId: branchFilter === "all" ? undefined : branchFilter, from, to }
        Promise.all([fetchExpenses(filters), fetchExpenseSummary(filters)])
            .then(([list, sum]) => {
                if (cancelled) return
                setExpenses(list)
                setSummary(sum)
                setError(null)
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof ApiRequestError ? err.message : "Could not load expenses.")
            })
        return () => {
            cancelled = true
        }
    }, [branchFilter, month, reloadKey])

    // The product picker lists the chosen branch's inventory.
    useEffect(() => {
        if (!showForm || !isPurchase) return
        let cancelled = false
        fetchInventory(formBranch)
            .then((items) => {
                if (!cancelled) setInventory(items.filter((item) => item.branchId === formBranch))
            })
            .catch(() => {
                if (!cancelled) setInventory([])
            })
        return () => {
            cancelled = true
        }
    }, [showForm, isPurchase, formBranch, reloadKey])

    const reload = useCallback(() => setReloadKey((key) => key + 1), [])

    const quantityNum = parseWhole(quantity)
    const unitCostNum = parseWhole(unitCost)
    const purchaseTotal = quantityNum !== null && unitCostNum !== null ? quantityNum * unitCostNum : 0

    const openForm = () => {
        if (branchFilter !== "all") setFormBranch(branchFilter)
        setShowForm(true)
    }

    const resetForm = () => {
        setAmount("")
        setDescription("")
        setProductChoice("")
        setNewName("")
        setNewPrice("")
        setQuantity("")
        setUnitCost("")
    }

    const submit = async () => {
        if (!formDate) return toast.error("Choose a date")
        setSaving(true)
        try {
            if (isPurchase) {
                if (!productChoice) return toast.error("Choose a product")
                if (quantityNum === null || quantityNum <= 0) return toast.error("Enter a quantity of at least 1")
                if (unitCostNum === null) return toast.error("Enter the unit cost")
                if (purchaseTotal <= 0) return toast.error("The total must be more than MK0")
                let purchase
                if (productChoice === NEW_PRODUCT) {
                    const price = parseWhole(newPrice)
                    if (!newName.trim()) return toast.error("Enter the product name")
                    if (price === null) return toast.error("Enter the selling price")
                    purchase = {
                        newProduct: { name: newName.trim(), category: newCategory, price },
                        quantity: quantityNum,
                        unitCost: unitCostNum,
                    }
                } else {
                    purchase = { inventoryItemId: Number(productChoice), quantity: quantityNum, unitCost: unitCostNum }
                }
                await createExpense({
                    branchId: formBranch,
                    category,
                    expenseDate: formDate,
                    description: description.trim() || undefined,
                    purchase,
                })
            } else {
                const value = parseWhole(amount)
                if (value === null || value <= 0) return toast.error("Enter an amount greater than zero")
                await createExpense({
                    branchId: formBranch,
                    category,
                    expenseDate: formDate,
                    description: description.trim() || undefined,
                    amount: value,
                })
            }
            toast.success("Expense added")
            resetForm()
            reload()
        } catch (err) {
            toast.error(err instanceof ApiRequestError ? err.message : "Could not add the expense")
        } finally {
            setSaving(false)
        }
    }

    const confirmDelete = async () => {
        if (!deleteTarget) return
        try {
            await deleteExpense(deleteTarget.id)
            toast.success("Expense removed")
            reload()
        } catch (err) {
            toast.error(err instanceof ApiRequestError ? err.message : "Could not remove the expense")
        } finally {
            setDeleteTarget(null)
        }
    }

    const branchName = (id: string) => BRANCHES.find((b) => b.id === id)?.name ?? id
    const topCategories = useMemo(() => (summary?.byCategory ?? []).slice(0, 4), [summary])
    const maxCategory = Math.max(1, ...topCategories.map((row) => row.total))
    const monthText = new Date(`${month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })

    return (
        <div>
            <Card className="mb-[18px] flex flex-wrap items-center gap-3 px-5 py-4">
                <select
                    aria-label="Branch"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="min-w-0 max-w-full cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                >
                    <option value="all">All Branches</option>
                    {BRANCHES.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>
                <input
                    aria-label="Month"
                    type="month"
                    value={month}
                    onChange={(e) => e.target.value && setMonth(e.target.value)}
                    className="min-w-0 max-w-full rounded-md border border-border bg-card px-3 py-[6px] text-[13px] text-foreground outline-none focus:border-primary"
                />
                <button
                    onClick={() => (showForm ? setShowForm(false) : openForm())}
                    className="neu-btn-primary ml-auto cursor-pointer whitespace-nowrap rounded-xl px-[18px] py-[9px] text-[12px] font-bold"
                >
                    {showForm ? "Close" : "Add expense"}
                </button>
            </Card>

            {error && (
                <Card className="mb-[18px] px-5 py-4">
                    <p role="alert" className="text-[13px] font-medium text-destructive">{error}</p>
                </Card>
            )}

            <div className="mb-[18px] grid grid-cols-[1fr_2fr] gap-3.5 max-md:grid-cols-1">
                <Card className="p-5">
                    <p className="mb-2.5 text-xs font-medium text-muted-foreground">Total spent — {monthText}</p>
                    {summary === null ? (
                        <Skeleton className="h-8 w-32" />
                    ) : (
                        <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">
                            {formatMk(summary.total)}
                        </p>
                    )}
                    <p className="mt-1.5 text-[12px] text-muted-foreground">
                        {branchFilter === "all" ? "All branches" : branchName(branchFilter)}
                    </p>
                </Card>
                <Card className="p-5">
                    <p className="mb-3 text-xs font-medium text-muted-foreground">Top categories</p>
                    {summary === null ? (
                        <Skeleton className="h-16 w-full" />
                    ) : topCategories.length === 0 ? (
                        <p className="text-[13px] text-muted-foreground">No expenses recorded for this period.</p>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {topCategories.map((row) => (
                                <div key={row.category}>
                                    <div className="mb-1 flex justify-between">
                                        <span className="text-[13px] font-semibold text-foreground">{row.category}</span>
                                        <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(row.total)}</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-[5px] bg-muted">
                                        <div
                                            className="h-full rounded-[5px] bg-primary"
                                            style={{ width: `${Math.round((row.total / maxCategory) * 100)}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>

            {showForm && (
                <Card className="mb-[18px] p-5">
                    <h2 className="mb-4 font-sans text-sm font-bold text-foreground">Add expense</h2>
                    <div className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
                        <div>
                            <label htmlFor="exp-branch" className="mb-[5px] block text-xs font-medium text-muted-foreground">Branch</label>
                            <select id="exp-branch" value={formBranch} onChange={(e) => { setFormBranch(e.target.value); setProductChoice("") }} className={cn(inputClass, "cursor-pointer")}>
                                {BRANCHES.map((b) => (
                                    <option key={b.id} value={b.id}>{b.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="exp-date" className="mb-[5px] block text-xs font-medium text-muted-foreground">Date</label>
                            <input id="exp-date" type="date" value={formDate} onChange={(e) => setFormDate(e.target.value)} className={inputClass} />
                        </div>
                        <div>
                            <label htmlFor="exp-category" className="mb-[5px] block text-xs font-medium text-muted-foreground">Category</label>
                            <select id="exp-category" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className={cn(inputClass, "cursor-pointer")}>
                                {EXPENSE_CATEGORIES.map((c) => (
                                    <option key={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        {isPurchase ? (
                            <>
                                <div>
                                    <label htmlFor="exp-product" className="mb-[5px] block text-xs font-medium text-muted-foreground">Product</label>
                                    <select id="exp-product" value={productChoice} onChange={(e) => setProductChoice(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                                        <option value="">Choose a product…</option>
                                        {inventory.map((item) => (
                                            <option key={item.id} value={item.id}>{item.name} ({item.stock} in stock)</option>
                                        ))}
                                        <option value={NEW_PRODUCT}>New product…</option>
                                    </select>
                                </div>
                                {productChoice === NEW_PRODUCT && (
                                    <>
                                        <div>
                                            <label htmlFor="exp-new-name" className="mb-[5px] block text-xs font-medium text-muted-foreground">Product name</label>
                                            <input id="exp-new-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Hair Pomade" className={inputClass} />
                                        </div>
                                        <div>
                                            <label htmlFor="exp-new-category" className="mb-[5px] block text-xs font-medium text-muted-foreground">Product category</label>
                                            <select id="exp-new-category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                                                {STOCK_CATEGORIES.map((c) => (
                                                    <option key={c}>{c}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label htmlFor="exp-new-price" className="mb-[5px] block text-xs font-medium text-muted-foreground">Selling price (MK)</label>
                                            <input id="exp-new-price" inputMode="numeric" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="e.g. 15000" className={inputClass} />
                                        </div>
                                    </>
                                )}
                                <div>
                                    <label htmlFor="exp-qty" className="mb-[5px] block text-xs font-medium text-muted-foreground">Quantity</label>
                                    <input id="exp-qty" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 12" className={inputClass} />
                                </div>
                                <div>
                                    <label htmlFor="exp-unit" className="mb-[5px] block text-xs font-medium text-muted-foreground">Unit cost (MK)</label>
                                    <input id="exp-unit" inputMode="numeric" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="e.g. 6000" className={inputClass} />
                                </div>
                                <div className="flex items-end">
                                    <p className="pb-[9px] text-[13px] font-semibold tabular-nums text-foreground">Total: {formatMk(purchaseTotal)}</p>
                                </div>
                            </>
                        ) : (
                            <div>
                                <label htmlFor="exp-amount" className="mb-[5px] block text-xs font-medium text-muted-foreground">Amount (MK)</label>
                                <input id="exp-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 50000" className={inputClass} />
                            </div>
                        )}
                        <div className={isPurchase ? "col-span-3 max-md:col-span-1" : "col-span-2 max-md:col-span-1"}>
                            <label htmlFor="exp-desc" className="mb-[5px] block text-xs font-medium text-muted-foreground">Description (optional)</label>
                            <input id="exp-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} className={inputClass} />
                        </div>
                    </div>
                    {isPurchase && (
                        <p className="mt-3 text-[12px] text-muted-foreground">
                            Stock is added to this branch's inventory and shows in the shop.
                        </p>
                    )}
                    <div className="mt-4 flex gap-2">
                        <button
                            onClick={() => void submit()}
                            disabled={saving}
                            className="neu-btn-primary cursor-pointer whitespace-nowrap rounded-xl px-[18px] py-[9px] text-[12px] font-bold disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? "Saving…" : "Save expense"}
                        </button>
                    </div>
                </Card>
            )}

            <Card className="overflow-hidden">
                <div className="border-b border-border px-5 py-4">
                    <h2 className="font-sans text-sm font-bold text-foreground">Expenses — {monthText}</h2>
                </div>
                {expenses === null ? (
                    <div className="space-y-2.5 p-5">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <Skeleton key={index} className="h-10 w-full" />
                        ))}
                    </div>
                ) : expenses.length === 0 ? (
                    <EmptyState message="No expenses recorded for this period." />
                ) : (
                    expenses.map((expense, index) => (
                        <TableRow key={expense.id} index={index} className="flex flex-wrap items-center gap-x-4 gap-y-1 max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:gap-x-1.5">
                            {/* One run of text on phones; `contents` keeps the two desktop columns. */}
                            <span className="contents max-md:order-3 max-md:col-span-2 max-md:block max-md:min-w-0 max-md:text-xs max-md:text-muted-foreground">
                                <span className="w-24 shrink-0 text-xs tabular-nums text-muted-foreground">{formatDate(expense.expenseDate)}</span>{" "}
                                <span className="w-24 shrink-0 text-[13px] text-foreground max-md:text-xs max-md:text-muted-foreground max-md:before:mr-1.5 max-md:before:content-['·']">{branchName(expense.branchId)}</span>
                            </span>
                            <span className="w-40 shrink-0 text-[13px] font-semibold text-foreground max-md:order-1 max-md:col-span-2 max-md:w-auto">{expense.category}</span>
                            <span className={cn("min-w-0 flex-1 text-[13px] text-muted-foreground max-md:order-5 max-md:col-span-2 max-md:col-start-1 max-md:break-words", describe(expense) === "—" && "max-md:hidden")}>{describe(expense)}</span>
                            <span className="shrink-0 text-[13px] font-bold tabular-nums text-foreground max-md:order-2 max-md:justify-self-end">{formatMk(expense.amount)}</span>
                            <button
                                onClick={() => setDeleteTarget(expense)}
                                aria-label={`Delete ${expense.category} expense of ${formatMk(expense.amount)}`}
                                className="neu-btn cursor-pointer rounded-xl px-3 py-[6px] text-[12px] font-semibold text-destructive max-md:col-start-3 max-md:row-span-2 max-md:row-start-2 max-md:justify-self-end"
                            >
                                Delete
                            </button>
                        </TableRow>
                    ))
                )}
            </Card>

            {deleteTarget && (
                <ConfirmDialog
                    title="Delete expense"
                    message={
                        deleteTarget.category === "Product Purchase"
                            ? "This removes the purchase and takes the purchased quantity back out of the branch's stock."
                            : `Remove this ${deleteTarget.category} expense of ${formatMk(deleteTarget.amount)}?`
                    }
                    confirmLabel="Delete"
                    destructive
                    onConfirm={() => void confirmDelete()}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    )
}
