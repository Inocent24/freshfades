import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card } from "@/components/dashboard/primitives"
import { BOOKABLE_OUTDOOR_SERVICES, BOOKABLE_SERVICES } from "@/constants/services"
import { formatMk } from "@/components/dashboard/dashboard-data"
import type { InventoryItem } from "@/lib/inventory"
import {
    METHOD_REF_LABEL,
    PAYMENT_METHODS,
    deletePaymentApi,
    isToday,
    priceToAmount,
    recordPaymentApi,
    sumAmount,
    type Payment,
    type PaymentMethod,
    type PaymentType,
} from "@/lib/payments"
import { ApiRequestError } from "@/lib/api"
import { fetchServices, formatServicePrice, type ApiService } from "@/lib/services"
import { logAudit } from "@/lib/audit"
import { toast } from "@/lib/toast"
import type { StaffMember } from "@/components/manager/manager-data"

/** Display price of a service, parsed to a number ("MK10,000" → 10000). */
function priceFor(serviceName: string): number | null {
    const price = [...BOOKABLE_SERVICES, ...BOOKABLE_OUTDOOR_SERVICES].find((s) => s.name === serviceName)?.price
    return price ? priceToAmount(price) : null
}

const inputClass =
    "w-full rounded-md border border-border bg-card px-3 py-2.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary disabled:bg-muted disabled:text-muted-foreground"

function FieldLabel({ children }: { children: React.ReactNode }) {
    return <p className="mb-[5px] text-[10px] font-semibold tracking-[1px] text-muted-foreground">{children}</p>
}

const TABLE_GRID = "grid grid-cols-[56px_74px_1.1fr_1.3fr_0.9fr_0.9fr_0.9fr_1fr_56px] items-center gap-2"

function nowDisplay() {
    return new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
}

export function ManagerRecordPayment({
    branchId,
    staff,
    payments,
    onChange,
    inventory,
    onInventoryRefresh,
    initial,
}: {
    branchId: string
    staff: StaffMember[]
    payments: Payment[]
    onChange: (payments: Payment[]) => void
    /** Branch stock — product sales deduct from it. The API enforces stock server-side. */
    inventory: InventoryItem[]
    /** Called after a product sale or delete so the parent can refetch stock. */
    onInventoryRefresh: () => void
    /** Pre-fill from a seated walk-in (remount with a new key to apply). */
    initial?: { customer: string; service: string; barber: string }
}) {
    const [mode, setMode] = useState<PaymentType>("service")
    // Shared fields
    const [customer, setCustomer] = useState(initial && initial.customer !== "Walk-in" ? initial.customer : "")
    const [walkIn, setWalkIn] = useState(initial?.customer === "Walk-in")
    const [method, setMethod] = useState<PaymentMethod>("Mpamba")
    const [reference, setReference] = useState("")
    const [notes, setNotes] = useState("")
    const [nowLabel, setNowLabel] = useState(nowDisplay)
    // Service sale
    const [selectedServices, setSelectedServices] = useState<string[]>(initial?.service ? [initial.service] : [])
    const [barber, setBarber] = useState(initial?.barber ?? "")
    const [amount, setAmount] = useState(() => {
        const parsed = initial?.service ? priceFor(initial.service) : null
        return parsed !== null ? String(parsed) : ""
    })
    // Product sale
    const [product, setProduct] = useState("")
    const [quantity, setQuantity] = useState("1")

    const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    // Service list, sourced from the API; falls back to the constants-based lists on fetch failure.
    const [apiServices, setApiServices] = useState<ApiService[] | null>(null)

    useEffect(() => {
        fetchServices()
            .then(setApiServices)
            .catch(() => {
                // Fetch failed — keep apiServices null so the form falls back to constants.
            })
    }, [])

    const refLabel = METHOD_REF_LABEL[method]
    const customerOk = walkIn || customer.trim().length > 0
    const referenceOk = refLabel === null || reference.trim().length > 0

    // Service-mode derived values
    const amountValue = parseInt(amount, 10) || 0
    const serviceReady = customerOk && selectedServices.length > 0 && barber !== "" && amountValue > 0 && referenceOk

    // Product-mode derived values
    // Priced from this branch's live inventory — the same source the API validates against.
    const selectedItem = inventory.find((item) => item.name === product)
    const unitPrice = selectedItem?.price ?? 0
    const stock = selectedItem?.stock ?? 0
    const quantityValue = parseInt(quantity, 10) || 0
    const total = quantityValue * unitPrice
    const productReady = customerOk && product !== "" && quantityValue >= 1 && quantityValue <= stock && referenceOk

    const ready = mode === "service" ? serviceReady : productReady

    // Service checkbox options: API-sourced when available, else the constants-based fallback lists.
    const inShopOptions = apiServices
        ? apiServices.filter((s) => s.category === "in-shop").map((s) => ({ name: s.name, price: formatServicePrice(s) }))
        : BOOKABLE_SERVICES.map((s) => ({ name: s.name, price: s.price }))
    const outdoorOptions = apiServices
        ? apiServices.filter((s) => s.category === "outdoor").map((s) => ({ name: s.name, price: formatServicePrice(s) }))
        : BOOKABLE_OUTDOOR_SERVICES.map((s) => ({ name: s.name, price: s.price }))

    /** Numeric price for a service name — API price when available, else the constants-based fallback. */
    const amountFor = (name: string): number => {
        if (apiServices) {
            const found = apiServices.find((s) => s.name === name)
            if (found) return found.price
        }
        return priceFor(name) ?? 0
    }

    /** Toggling a service recomputes the amount to the sum of all selected services' prices — the amount stays manually editable afterward. */
    const toggleService = (name: string) => {
        const next = selectedServices.includes(name)
            ? selectedServices.filter((s) => s !== name)
            : [...selectedServices, name]
        setSelectedServices(next)
        setAmount(String(next.reduce((total, n) => total + amountFor(n), 0)))
    }

    const selectProduct = (name: string) => {
        setProduct(name)
        setQuantity("1")
    }

    const toggleWalkIn = (checked: boolean) => {
        setWalkIn(checked)
        if (checked) setCustomer("")
    }

    const record = async () => {
        if (!ready || saving) return
        setSaving(true)
        const base = {
            branchId,
            customer: walkIn ? "Walk-in" : customer.trim(),
            method,
            reference: refLabel === null ? "" : reference.trim(),
            notes: notes.trim(),
        }
        const input: Omit<Payment, "id" | "timestamp"> =
            mode === "service"
                ? { ...base, type: "service", service: selectedServices.join(" + "), barber, amount: amountValue }
                : {
                      ...base,
                      type: "product",
                      service: product,
                      barber: "",
                      amount: total,
                      quantity: quantityValue,
                      unitPrice,
                  }
        try {
            const payment = await recordPaymentApi(input)
            onChange([...payments, payment])
            if (mode === "product") onInventoryRefresh()
            logAudit(
                branchId,
                payment.type === "product" ? "product_sale_recorded" : "payment_recorded",
                `${formatMk(payment.amount)} · ${payment.quantity ? `${payment.quantity}× ` : ""}${payment.service}${payment.barber ? ` · ${payment.barber}` : ""} · ${payment.method} — ${payment.customer}`,
            )
            toast.success(`${payment.type === "product" ? "Product sale" : "Payment"} recorded — ${formatMk(payment.amount)}`)
            // Reset for the next entry
            setCustomer("")
            setWalkIn(false)
            setSelectedServices([])
            setBarber("")
            setAmount("")
            setProduct("")
            setQuantity("1")
            setMethod("Mpamba")
            setReference("")
            setNotes("")
            setNowLabel(nowDisplay())
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not record the payment — try again.")
        } finally {
            setSaving(false)
        }
    }

    const deletePayment = async (payment: Payment) => {
        try {
            await deletePaymentApi(payment.id)
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not delete the payment — try again.")
            setConfirmingDelete(null)
            return
        }
        onChange(payments.filter((p) => p.id !== payment.id))
        // A deleted product sale puts the sold quantity back into branch stock (server-side).
        if (payment.type === "product" && payment.quantity) onInventoryRefresh()
        logAudit(
            branchId,
            "payment_deleted",
            `Deleted ${payment.type} payment ${formatMk(payment.amount)} · ${payment.service} — ${payment.customer}${payment.type === "product" && payment.quantity ? ` (stock restored +${payment.quantity})` : ""}`,
        )
        setConfirmingDelete(null)
    }

    const todays = payments
        .filter((payment) => isToday(payment.timestamp))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))

    return (
        <div>
            {/* Payment form */}
            <Card className="mb-[18px] p-6">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Record Payment</h3>
                        <p className="text-[11px] text-muted-foreground">
                            Customers pay after grooming via Mpamba, Airtel Money, bank transfer, or cash — record each payment here.
                        </p>
                    </div>
                    {/* Payment type toggle */}
                    <div className="flex rounded-lg border border-border bg-muted p-1">
                        {(["service", "product"] as const).map((option) => (
                            <button
                                key={option}
                                onClick={() => setMode(option)}
                                className={cn(
                                    "cursor-pointer rounded-md border-none px-4 py-2 text-xs font-semibold",
                                    mode === option
                                        ? "bg-card text-foreground shadow-sm"
                                        : "bg-transparent text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {option === "service" ? "Service" : "Product Sale"}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
                    <div>
                        <div className="mb-[5px] flex items-center justify-between">
                            <FieldLabel>CUSTOMER NAME</FieldLabel>
                            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                                <input
                                    type="checkbox"
                                    checked={walkIn}
                                    onChange={(event) => toggleWalkIn(event.target.checked)}
                                    className="accent-primary"
                                />
                                Walk-in
                            </label>
                        </div>
                        <input
                            value={customer}
                            disabled={walkIn}
                            onChange={(event) => setCustomer(event.target.value)}
                            placeholder={walkIn ? "Walk-in customer" : "e.g. Chisomo Banda"}
                            className={inputClass}
                        />
                    </div>

                    {mode === "service" ? (
                        <>
                            <div>
                                <FieldLabel>SERVICES RENDERED</FieldLabel>
                                <div className="max-h-[220px] overflow-y-auto rounded-md border border-border bg-card">
                                    <p className="border-b border-border bg-muted px-3 py-1.5 text-[10px] font-bold tracking-[1px] text-muted-foreground">
                                        IN-SHOP
                                    </p>
                                    {inShopOptions.map((option) => (
                                        <label
                                            key={option.name}
                                            className="flex cursor-pointer items-center justify-between gap-2 border-b border-muted px-3 py-2 last:border-b-0 hover:bg-muted/50"
                                        >
                                            <span className="flex items-center gap-2 text-[13px] text-foreground">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedServices.includes(option.name)}
                                                    onChange={() => toggleService(option.name)}
                                                    className="accent-primary"
                                                />
                                                {option.name}
                                            </span>
                                            <span className="whitespace-nowrap text-xs text-muted-foreground">{option.price}</span>
                                        </label>
                                    ))}
                                    <p className="border-b border-t border-border bg-muted px-3 py-1.5 text-[10px] font-bold tracking-[1px] text-muted-foreground">
                                        OUTDOOR / MOBILE
                                    </p>
                                    {outdoorOptions.map((option) => (
                                        <label
                                            key={`outdoor-${option.name}`}
                                            className="flex cursor-pointer items-center justify-between gap-2 border-b border-muted px-3 py-2 last:border-b-0 hover:bg-muted/50"
                                        >
                                            <span className="flex items-center gap-2 text-[13px] text-foreground">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedServices.includes(option.name)}
                                                    onChange={() => toggleService(option.name)}
                                                    className="accent-primary"
                                                />
                                                {option.name}
                                            </span>
                                            <span className="whitespace-nowrap text-xs text-muted-foreground">{option.price}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <FieldLabel>BARBER</FieldLabel>
                                <select value={barber} onChange={(event) => setBarber(event.target.value)} className={`${inputClass} cursor-pointer`}>
                                    <option value="" disabled>Select a barber…</option>
                                    {staff.map((member) => (
                                        <option key={member.id} value={member.name}>{member.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <FieldLabel>AMOUNT PAID (MK)</FieldLabel>
                                <input
                                    type="number"
                                    min="0"
                                    value={amount}
                                    onChange={(event) => setAmount(event.target.value)}
                                    placeholder="Auto-fills from service price"
                                    className={inputClass}
                                />
                                <p className="mt-1 text-[10px] text-muted-foreground/60">Editable for tips or discounts</p>
                            </div>
                        </>
                    ) : (
                        <>
                            <div>
                                <FieldLabel>PRODUCT</FieldLabel>
                                <select value={product} onChange={(event) => selectProduct(event.target.value)} className={`${inputClass} cursor-pointer`}>
                                    <option value="" disabled>Select a product…</option>
                                    {inventory.map((option) => (
                                        <option key={option.id} value={option.name}>{option.name} — {formatMk(option.price)}</option>
                                    ))}
                                </select>
                                {product && (
                                    <p className={cn("mt-1 text-[10px]", stock > 0 ? "text-muted-foreground/60" : "font-semibold text-red-500")}>
                                        {stock > 0 ? `${stock} in stock at this branch` : "Out of stock at this branch"}
                                    </p>
                                )}
                            </div>
                            <div>
                                <FieldLabel>QUANTITY</FieldLabel>
                                <input
                                    type="number"
                                    min="1"
                                    max={Math.max(1, stock)}
                                    value={quantity}
                                    onChange={(event) => setQuantity(event.target.value)}
                                    disabled={product === "" || stock === 0}
                                    className={inputClass}
                                />
                                {quantityValue > stock && stock > 0 && (
                                    <p className="mt-1 text-[10px] font-semibold text-red-500">Only {stock} in stock</p>
                                )}
                            </div>
                            <div>
                                <FieldLabel>UNIT PRICE (MK)</FieldLabel>
                                <input value={product ? unitPrice.toLocaleString() : ""} readOnly className={`${inputClass} bg-muted text-muted-foreground`} />
                            </div>
                            <div>
                                <FieldLabel>TOTAL AMOUNT (MK)</FieldLabel>
                                <input
                                    value={product ? total.toLocaleString() : ""}
                                    readOnly
                                    className={`${inputClass} bg-muted font-bold text-foreground`}
                                />
                                <p className="mt-1 text-[10px] text-muted-foreground/60">Quantity × unit price</p>
                            </div>
                        </>
                    )}

                    <div>
                        <FieldLabel>PAYMENT METHOD</FieldLabel>
                        <div className="flex flex-wrap gap-2">
                            {PAYMENT_METHODS.map((option) => (
                                <button
                                    key={option}
                                    onClick={() => setMethod(option)}
                                    className={cn(
                                        "cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold",
                                        method === option
                                            ? "border-none bg-primary text-primary-foreground"
                                            : "border border-border bg-card text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>
                    {refLabel !== null && (
                        <div>
                            <FieldLabel>{refLabel.toUpperCase()}</FieldLabel>
                            <input
                                value={reference}
                                onChange={(event) => setReference(event.target.value)}
                                placeholder="Transaction reference"
                                className={inputClass}
                            />
                        </div>
                    )}
                    <div className={refLabel === null ? "" : "col-span-2 max-md:col-span-1"}>
                        <FieldLabel>NOTES (OPTIONAL)</FieldLabel>
                        <textarea
                            value={notes}
                            onChange={(event) => setNotes(event.target.value)}
                            placeholder="Any remarks…"
                            className={`${inputClass} h-[42px] resize-none`}
                        />
                    </div>
                    <div>
                        <FieldLabel>TIMESTAMP</FieldLabel>
                        <input value={nowLabel} readOnly className={`${inputClass} bg-muted text-muted-foreground`} />
                        <p className="mt-1 text-[10px] text-muted-foreground/60">Captured automatically at submission</p>
                    </div>
                </div>

                <button
                    onClick={() => void record()}
                    disabled={!ready || saving}
                    className={cn(
                        "mt-5 rounded-md border-none px-8 py-3 text-xs font-bold tracking-[1.5px]",
                        ready && !saving
                            ? "cursor-pointer bg-primary text-primary-foreground hover:brightness-110 active:brightness-90"
                            : "cursor-not-allowed bg-border text-muted-foreground",
                    )}
                >
                    {saving ? "RECORDING…" : mode === "service" ? "RECORD PAYMENT" : "RECORD PRODUCT SALE"}
                </button>
            </Card>

            {/* Today's payments */}
            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
                    <h3 className="font-sans text-sm font-bold text-foreground">Today's Payments</h3>
                    <div className="flex items-baseline gap-2">
                        <span className="text-[10px] font-semibold tracking-[1.5px] text-muted-foreground">DAILY TOTAL</span>
                        <span className="font-serif text-xl font-bold tabular-nums text-primary">{formatMk(sumAmount(todays))}</span>
                    </div>
                </div>
                <div className={`${TABLE_GRID} border-b border-border bg-muted px-5 py-3`}>
                    {["TIME", "TYPE", "CUSTOMER", "ITEM", "BARBER", "AMOUNT", "METHOD", "REFERENCE", ""].map((header, index) => (
                        <span key={index} className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {todays.map((payment) => (
                    <div key={payment.id} className={`${TABLE_GRID} border-b border-muted px-5 py-3 last:border-b-0`}>
                        <span className="text-xs font-semibold tabular-nums text-foreground">
                            {new Date(payment.timestamp).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span>
                            <Badge tone={payment.type === "product" ? "gold" : "blue"}>
                                {payment.type === "product" ? "PRODUCT" : "SERVICE"}
                            </Badge>
                        </span>
                        <span className="truncate text-[13px] font-semibold text-foreground" title={payment.notes || undefined}>
                            {payment.customer}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                            {payment.type === "product" && payment.quantity ? `${payment.quantity}× ` : ""}
                            {payment.service}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">{payment.barber || "—"}</span>
                        <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(payment.amount)}</span>
                        <span className="truncate text-xs text-muted-foreground">{payment.method}</span>
                        <span className="truncate text-xs tabular-nums text-muted-foreground">{payment.reference || "—"}</span>
                        {confirmingDelete === payment.id ? (
                            <span className="flex gap-1">
                                <button
                                    onClick={() => void deletePayment(payment)}
                                    className="cursor-pointer rounded-[4px] border-none bg-red-500 px-2 py-1 text-[10px] font-bold text-white"
                                >
                                    YES
                                </button>
                                <button
                                    onClick={() => setConfirmingDelete(null)}
                                    className="cursor-pointer rounded-[4px] border border-border bg-transparent px-2 py-1 text-[10px] text-muted-foreground"
                                >
                                    NO
                                </button>
                            </span>
                        ) : (
                            <button
                                onClick={() => setConfirmingDelete(payment.id)}
                                title="Delete entry"
                                className="flex cursor-pointer items-center justify-center rounded-[4px] bg-transparent p-1 text-base text-muted-foreground/40 hover:text-red-500"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                ))}
                {todays.length === 0 && (
                    <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
                        No payments recorded today yet.
                    </p>
                )}
            </Card>
        </div>
    )
}
