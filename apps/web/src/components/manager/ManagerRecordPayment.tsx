import { useEffect, useId, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, Modal } from "@/components/dashboard/primitives"
import { Cell, HeaderRow, Table } from "@/components/dashboard/table"
import { BOOKABLE_OUTDOOR_SERVICES, BOOKABLE_SERVICES } from "@/constants/services"
import { formatMk } from "@/components/dashboard/dashboard-data"
import type { InventoryItem } from "@/lib/inventory"
import {
    METHOD_REF_LABEL,
    PAYMENT_METHODS,
    deletePaymentApi,
    fetchDeletePreview,
    isToday,
    priceToAmount,
    recordPaymentApi,
    sumAmount,
    type DeletePreview,
    type Payment,
    type PaymentMethod,
    type PaymentType,
} from "@/lib/payments"
import { ApiRequestError } from "@/lib/api"
import { fetchServices, formatServicePrice, type ApiService } from "@/lib/services"
import { toast } from "@/lib/toast"
import type { StaffMember } from "@/components/manager/manager-data"
import { formatAmount, formatMK } from "@/lib/money"
import { useDraft } from "@/lib/use-draft"
import { formatDateTime } from "@/lib/dates"

/** The unsent form, kept across view changes and refresh. */
interface PaymentDraft {
    mode: PaymentType
    customer: string
    method: PaymentMethod
    reference: string
    notes: string
    selectedServices: string[]
    barber: string
    servicePrice: string
    product: string
    quantity: string
}

const EMPTY_DRAFT: PaymentDraft = {
    mode: "service",
    customer: "",
    method: "Mpamba",
    reference: "",
    notes: "",
    selectedServices: [],
    barber: "",
    servicePrice: "",
    product: "",
    quantity: "1",
}

/**
 * Price bounds of the selected services, mirroring the API: fixed services cost their list price,
 * ranged ones (priceMax) add up to a range, quoted ones (price 0, no max) have no upper bound (max null).
 * Before the API list loads, the constants' prices are treated as fixed.
 */
function servicePriceBounds(names: string[], apiServices: ApiService[] | null): { min: number; max: number | null } {
    let min = 0
    let max: number | null = 0
    for (const name of names) {
        const found = apiServices?.find((s) => s.name === name)
        if (!found) {
            const fallback = priceFor(name) ?? 0
            min += fallback
            if (max !== null) max += fallback
            continue
        }
        min += found.price
        if (found.price === 0 && found.priceMax === null) max = null
        else if (max !== null) max += found.priceMax ?? found.price
    }
    return { min, max }
}

/** Display price of a service, parsed to a number ("MK10,000" → 10000). */
function priceFor(serviceName: string): number | null {
    const price = [...BOOKABLE_SERVICES, ...BOOKABLE_OUTDOOR_SERVICES].find((s) => s.name === serviceName)?.price
    return price ? priceToAmount(price) : null
}

const inputClass =
    "w-full rounded-md border border-border bg-card px-3 py-2.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary disabled:bg-muted disabled:text-muted-foreground"

function FieldLabel({ children, htmlFor, id }: { children: React.ReactNode; htmlFor?: string; id?: string }) {
    const className = "mb-[5px] block text-xs font-medium text-muted-foreground"
    // A real <label> when it names a single control, so screen readers announce it. A group of controls
    // gets a <p> with an id that the group's aria-labelledby points to.
    return htmlFor ? <label htmlFor={htmlFor} className={className}>{children}</label> : <p id={id} className={className}>{children}</p>
}

// Below xl there is too little room for nine columns, so each payment stacks as a card.
const TABLE_GRID =
    "grid grid-cols-[56px_74px_1.1fr_1.3fr_0.9fr_0.9fr_0.9fr_1fr_56px] items-center gap-2 max-xl:grid-cols-2 max-xl:gap-x-3 max-xl:gap-y-1.5"

export function ManagerRecordPayment({
    branchId,
    staff,
    payments,
    onChange,
    inventory,
    onInventoryRefresh,
}: {
    branchId: string
    staff: StaffMember[]
    payments: Payment[]
    onChange: (payments: Payment[]) => void
    /** Branch stock — product sales deduct from it. The API enforces stock server-side. */
    inventory: InventoryItem[]
    /** Called after a product sale or delete so the parent can refetch stock. */
    onInventoryRefresh: () => void
}) {
    const fieldId = useId()
    const [draft, setDraft, clearDraft, restoreDraft] = useDraft(`payment:${branchId}`, EMPTY_DRAFT)
    const { mode, customer, method, reference, notes, product, quantity } = draft
    // Only used when a selected service is ranged or quoted; fixed services are priced from the list.
    const { servicePrice } = draft
    const update = (changes: Partial<PaymentDraft>) => setDraft((current) => ({ ...current, ...changes }))
    const [nowLabel, setNowLabel] = useState(() => formatDateTime(new Date()))

    // Delete flow: fetch the server's preview, confirm in a modal, then delete.
    const [loadingDeleteId, setLoadingDeleteId] = useState<string | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<{ payment: Payment; preview: DeletePreview } | null>(null)
    const [deleting, setDeleting] = useState(false)
    const cancelDeleteRef = useRef<HTMLButtonElement>(null)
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

    // A restored draft may name a service or barber that is no longer offered.
    const selectedServices = apiServices
        ? draft.selectedServices.filter((name) => apiServices.some((s) => s.name === name))
        : draft.selectedServices
    const barber = staff.some((member) => member.name === draft.barber) ? draft.barber : ""

    const refLabel = METHOD_REF_LABEL[method]
    const referenceOk = refLabel === null || reference.trim().length > 0

    // Service-mode derived values: the price comes from the list; only ranged/quoted services take an entered price.
    const priceBounds = servicePriceBounds(selectedServices, apiServices)
    const needsEnteredPrice = priceBounds.max === null || priceBounds.min !== priceBounds.max
    const enteredPrice = parseInt(servicePrice, 10)
    const enteredPriceOk =
        Number.isInteger(enteredPrice) &&
        enteredPrice >= priceBounds.min &&
        (priceBounds.max === null || enteredPrice <= priceBounds.max)
    const listPrice = needsEnteredPrice ? (enteredPriceOk ? enteredPrice : 0) : priceBounds.min
    const serviceReady =
        selectedServices.length > 0 &&
        barber !== "" &&
        (needsEnteredPrice ? enteredPriceOk : listPrice > 0) &&
        referenceOk

    // Product-mode derived values
    // Priced from this branch's live inventory — the same source the API validates against.
    const selectedItem = inventory.find((item) => item.name === product)
    const unitPrice = selectedItem?.price ?? 0
    const stock = selectedItem?.stock ?? 0
    const quantityValue = parseInt(quantity, 10) || 0
    const total = quantityValue * unitPrice
    const productReady = product !== "" && quantityValue >= 1 && quantityValue <= stock && referenceOk

    const ready = mode === "service" ? serviceReady : productReady

    // Service checkbox options: API-sourced when available, else the constants-based fallback lists.
    const inShopOptions = apiServices
        ? apiServices.filter((s) => s.category === "in-shop").map((s) => ({ name: s.name, price: formatServicePrice(s) }))
        : BOOKABLE_SERVICES.map((s) => ({ name: s.name, price: s.price }))
    const outdoorOptions = apiServices
        ? apiServices.filter((s) => s.category === "outdoor").map((s) => ({ name: s.name, price: formatServicePrice(s) }))
        : BOOKABLE_OUTDOOR_SERVICES.map((s) => ({ name: s.name, price: s.price }))

    const toggleService = (name: string) => {
        const next = selectedServices.includes(name)
            ? selectedServices.filter((s) => s !== name)
            : [...selectedServices, name]
        update({ selectedServices: next, servicePrice: "" })
    }

    const selectProduct = (name: string) => {
        update({ product: name, quantity: "1" })
    }

    const record = async () => {
        if (!ready || saving) return
        setSaving(true)
        // Drop the stored copy while saving, so leaving and coming back cannot record the same entry twice.
        clearDraft()
        const base = {
            branchId,
            customer: customer.trim(),
            method,
            reference: refLabel === null ? "" : reference.trim(),
            notes: notes.trim(),
        }
        const input: Omit<Payment, "id" | "timestamp"> =
            mode === "service"
                ? { ...base, type: "service", service: selectedServices.join(" + "),
                      barber,
                      amount: listPrice,
                      servicePrice: needsEnteredPrice ? enteredPrice : undefined,
                  }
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
            toast.success(`${payment.type === "product" ? "Product sale" : "Payment"} recorded — ${formatMk(payment.amount)}`)
            // Reset for the next entry (the Service / Product Sale choice stays)
            setDraft((current) => ({ ...EMPTY_DRAFT, mode: current.mode }))
            clearDraft()
            setNowLabel(formatDateTime(new Date()))
        } catch (error) {
            restoreDraft()
            toast.error(error instanceof ApiRequestError ? error.message : "Could not record the payment — try again.")
        } finally {
            setSaving(false)
        }
    }

    const startDelete = async (payment: Payment) => {
        setLoadingDeleteId(payment.id)
        try {
            setDeleteTarget({ payment, preview: await fetchDeletePreview(payment.id) })
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not check what deleting this would do — try again.")
        } finally {
            setLoadingDeleteId(null)
        }
    }

    const confirmDelete = async () => {
        if (!deleteTarget || deleting) return
        const { payment, preview } = deleteTarget
        setDeleting(true)
        try {
            await deletePaymentApi(payment.id)
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not delete the payment — try again.")
            setDeleting(false)
            setDeleteTarget(null)
            return
        }
        // The server removes every payment listed in the preview (a whole order, if it belongs to one) and audits it.
        const removed = new Set(preview.payments.map((p) => String(p.id)))
        onChange(payments.filter((p) => !removed.has(p.id)))
        if (preview.stock.some((line) => line.restored)) onInventoryRefresh()
        setDeleting(false)
        setDeleteTarget(null)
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
                        <h2 className="mb-1 font-sans text-sm font-bold text-foreground">Record payment</h2>
                        <p className="text-[12px] text-muted-foreground">
                            Customers pay after grooming via Mpamba, Airtel Money, bank transfer, or cash — record each payment here.
                        </p>
                    </div>
                    {/* Payment type toggle */}
                    <div role="group" aria-label="Payment type" className="flex rounded-lg border border-border bg-muted p-1">
                        {(["service", "product"] as const).map((option) => (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={mode === option}
                                onClick={() => update({ mode: option })}
                                className={cn(
                                    "cursor-pointer rounded-md border-none px-4 py-2 text-xs font-semibold max-md:min-h-11",
                                    mode === option
                                        ? "bg-card text-foreground neu-raised-sm"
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
                        <FieldLabel htmlFor={`${fieldId}-customer-name`}>Customer name (optional)</FieldLabel>
                        <input id={`${fieldId}-customer-name`}
                            value={customer}
                            onChange={(event) => update({ customer: event.target.value })}
                            placeholder="e.g. Chisomo Banda"
                            className={inputClass}
                        />
                    </div>

                    {mode === "service" ? (
                        <>
                            <div>
                                <FieldLabel id={`${fieldId}-services-label`}>Services rendered</FieldLabel>
                                <div role="group" aria-labelledby={`${fieldId}-services-label`} className="max-h-[220px] overflow-y-auto rounded-xl neu-inset bg-card">
                                    <p className="border-b border-border bg-muted px-3 py-1.5 text-[12px] font-bold text-foreground">
                                        In-shop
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
                                                    className="size-6 shrink-0 accent-primary"
                                                />
                                                {option.name}
                                            </span>
                                            <span className="whitespace-nowrap text-xs text-muted-foreground">{option.price}</span>
                                        </label>
                                    ))}
                                    <p className="border-b border-t border-border bg-muted px-3 py-1.5 text-[12px] font-bold text-foreground">
                                        Outdoor / mobile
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
                                                    className="size-6 shrink-0 accent-primary"
                                                />
                                                {option.name}
                                            </span>
                                            <span className="whitespace-nowrap text-xs text-muted-foreground">{option.price}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <FieldLabel htmlFor={`${fieldId}-barber`}>Barber</FieldLabel>
                                <select id={`${fieldId}-barber`} value={barber} onChange={(event) => update({ barber: event.target.value })} className={cn(inputClass, "cursor-pointer")}>
                                    <option value="" disabled>Select a barber…</option>
                                    {staff.map((member) => (
                                        <option key={member.id} value={member.name}>{member.name}</option>
                                    ))}
                                </select>
                            </div>
                            {needsEnteredPrice ? (
                                <div>
                                    <FieldLabel htmlFor={`${fieldId}-service-price`}>Service price (MK)</FieldLabel>
                                    <input id={`${fieldId}-service-price`}
                                        type="number"
                                        min={priceBounds.min}
                                        max={priceBounds.max ?? undefined}
                                        value={servicePrice}
                                        onChange={(event) => update({ servicePrice: event.target.value })}
                                        className={inputClass}
                                    />
                                    <p className="mt-1 text-[12px] text-muted-foreground">
                                        {priceBounds.max === null
                                            ? `At least ${formatMK(priceBounds.min)}`
                                            : `Between ${formatMK(priceBounds.min)} and ${formatMK(priceBounds.max)}`}
                                    </p>
                                </div>
                            ) : (
                                <div>
                                    <FieldLabel htmlFor={`${fieldId}-service-price`}>Service price (MK)</FieldLabel>
                                    <input id={`${fieldId}-service-price`}
                                        value={selectedServices.length > 0 ? formatAmount(priceBounds.min) : ""}
                                        readOnly
                                        className={cn(inputClass, "bg-muted text-muted-foreground")}
                                    />
                                    <p className="mt-1 text-[12px] text-muted-foreground">From the price list</p>
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <div>
                                <FieldLabel htmlFor={`${fieldId}-product`}>Product</FieldLabel>
                                <select id={`${fieldId}-product`} value={product} onChange={(event) => selectProduct(event.target.value)} className={cn(inputClass, "cursor-pointer")}>
                                    <option value="" disabled>Select a product…</option>
                                    {inventory.map((option) => (
                                        <option key={option.id} value={option.name}>{option.name} — {formatMk(option.price)}</option>
                                    ))}
                                </select>
                                {product && (
                                    <p className={cn("mt-1 text-[12px]", stock > 0 ? "text-muted-foreground" : "font-semibold text-destructive")}>
                                        {stock > 0 ? `${stock} in stock at this branch` : "Out of stock at this branch"}
                                    </p>
                                )}
                            </div>
                            <div>
                                <FieldLabel htmlFor={`${fieldId}-quantity`}>Quantity</FieldLabel>
                                <input id={`${fieldId}-quantity`}
                                    type="number"
                                    min="1"
                                    max={Math.max(1, stock)}
                                    value={quantity}
                                    onChange={(event) => update({ quantity: event.target.value })}
                                    disabled={product === "" || stock === 0}
                                    className={inputClass}
                                />
                                {quantityValue > stock && stock > 0 && (
                                    <p className="mt-1 text-[12px] font-semibold text-destructive">Only {stock} in stock</p>
                                )}
                            </div>
                            <div>
                                <FieldLabel htmlFor={`${fieldId}-unit-price`}>Unit price (MK)</FieldLabel>
                                <input id={`${fieldId}-unit-price`} value={product ? formatAmount(unitPrice) : ""} readOnly className={cn(inputClass, "bg-muted text-muted-foreground")} />
                            </div>
                            <div>
                                <FieldLabel htmlFor={`${fieldId}-total-amount`}>Total amount (MK)</FieldLabel>
                                <input id={`${fieldId}-total-amount`}
                                    value={product ? formatAmount(total) : ""}
                                    readOnly
                                    className={cn(inputClass, "bg-muted font-bold text-foreground")}
                                />
                                <p className="mt-1 text-[12px] text-muted-foreground">Quantity × unit price</p>
                            </div>
                        </>
                    )}

                    <div>
                        <FieldLabel id={`${fieldId}-method-label`}>Payment method</FieldLabel>
                        <div role="group" aria-labelledby={`${fieldId}-method-label`} className="flex flex-wrap gap-2">
                            {PAYMENT_METHODS.map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    aria-pressed={method === option}
                                    onClick={() => update({ method: option })}
                                    className={cn(
                                        "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold",
                                        method === option
                                            ? "neu-btn-primary"
                                            : "neu-btn text-muted-foreground",
                                    )}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>
                    {refLabel !== null && (
                        <div>
                            <FieldLabel htmlFor={`${fieldId}-reference`}>{refLabel}</FieldLabel>
                            <input id={`${fieldId}-reference`}
                                value={reference}
                                onChange={(event) => update({ reference: event.target.value })}
                                placeholder="Transaction reference"
                                className={inputClass}
                            />
                        </div>
                    )}
                    <div className={refLabel === null ? "" : "col-span-2 max-md:col-span-1"}>
                        <FieldLabel htmlFor={`${fieldId}-notes`}>Notes (optional)</FieldLabel>
                        <textarea id={`${fieldId}-notes`}
                            value={notes}
                            onChange={(event) => update({ notes: event.target.value })}
                            placeholder="Any remarks…"
                            className={cn(inputClass, "h-[42px] resize-none")}
                        />
                    </div>
                    <div>
                        <FieldLabel htmlFor={`${fieldId}-timestamp`}>Timestamp</FieldLabel>
                        <input id={`${fieldId}-timestamp`} value={nowLabel} readOnly className={cn(inputClass, "bg-muted text-muted-foreground")} />
                        <p className="mt-1 text-[12px] text-muted-foreground">Captured automatically at submission</p>
                    </div>
                </div>

                <button
                    onClick={() => void record()}
                    disabled={!ready || saving}
                    className={cn(
                        "mt-5 rounded-xl border-none px-8 py-3 text-xs font-bold max-md:min-h-11",
                        ready && !saving
                            ? "neu-btn-primary cursor-pointer"
                            : "cursor-not-allowed bg-border text-muted-foreground",
                    )}
                >
                    {saving ? "Recording…" : mode === "service" ? "Record payment" : "Record product sale"}
                </button>
            </Card>

            {/* Today's payments */}
            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
                    <h2 className="font-sans text-sm font-bold text-foreground">Today's payments</h2>
                    <div className="flex items-baseline gap-2">
                        <span className="text-xs font-medium text-muted-foreground">Daily total</span>
                        <span className="font-sans text-xl font-semibold tabular-nums tracking-[-0.02em] text-primary">{formatMk(sumAmount(todays))}</span>
                    </div>
                </div>
                <Table label="Today's payments">
                    <HeaderRow
                        headers={["Time", "Type", "Customer", "Item", "Barber", "Amount", "Method", "Reference", { srOnly: "Actions" }]}
                        className={cn(TABLE_GRID, "border-b border-border bg-muted px-5 py-3 max-xl:sr-only")}
                    />
                    {todays.map((payment) => (
                        <div key={payment.id} role="row" className={cn(TABLE_GRID, "border-b border-muted px-5 py-3 last:border-b-0")}>
                            <Cell className="text-xs font-semibold tabular-nums text-foreground">
                                {new Date(payment.timestamp).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                            </Cell>
                            <Cell className="max-xl:justify-self-end">
                                <Badge tone={payment.type === "product" ? "gold" : "blue"}>
                                    {payment.type === "product" ? "Product" : "Service"}
                                </Badge>
                            </Cell>
                            <Cell className="text-[13px] font-semibold text-foreground max-xl:col-span-2 max-xl:break-words xl:truncate">
                                <span title={payment.notes || undefined}>{payment.customer || "—"}</span>
                            </Cell>
                            <Cell className="text-xs text-muted-foreground max-xl:col-span-2 max-xl:break-words xl:truncate">
                                {payment.type === "product" && payment.quantity ? `${payment.quantity}× ` : ""}
                                {payment.service}
                            </Cell>
                            <Cell className="text-xs text-muted-foreground max-xl:break-words xl:truncate">
                                <span className="xl:hidden">Barber: </span>
                                {payment.barber || "—"}
                            </Cell>
                            <Cell className="text-[13px] font-bold tabular-nums text-foreground max-xl:justify-self-end">
                                {formatMk(payment.amount)}
                            </Cell>
                            <Cell className="text-xs text-muted-foreground xl:truncate">{payment.method}</Cell>
                            <Cell className="text-xs tabular-nums text-muted-foreground max-xl:min-w-0 max-xl:justify-self-end max-xl:break-all xl:truncate">
                                <span className="xl:hidden">Ref: </span>
                                {payment.reference || "—"}
                            </Cell>
                            <Cell as="div" className="flex justify-center max-xl:col-span-2 max-xl:justify-end">
                                <button
                                    type="button"
                                    onClick={() => void startDelete(payment)}
                                    disabled={loadingDeleteId === payment.id}
                                    title="Delete entry"
                                    aria-label={`Delete ${payment.service} payment of ${formatMk(payment.amount)}${payment.customer ? ` for ${payment.customer}` : ""}`}
                                    className="flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded-[4px] bg-transparent p-1 text-base text-muted-foreground hover:text-destructive disabled:opacity-50 max-xl:min-h-9 max-xl:min-w-9 max-md:min-h-11 max-md:min-w-11"
                                >
                                    <span aria-hidden="true">✕</span>
                                </button>
                            </Cell>
                        </div>
                    ))}
                </Table>
                {todays.length === 0 && (
                    <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">
                        No payments recorded today yet.
                    </p>
                )}
            </Card>

            {deleteTarget && (
                <Modal title="Delete payment" onClose={() => setDeleteTarget(null)} initialFocusRef={cancelDeleteRef}>
                    <p className="mb-3 text-[13px] leading-relaxed text-muted-foreground">
                        {deleteTarget.preview.orderId !== null
                            ? `This payment belongs to order #${deleteTarget.preview.orderId}. Deleting it reverses the whole order and sets it back to pending.`
                            : "This payment will be deleted."}
                    </p>
                    <p className="mb-1 text-[12px] font-bold uppercase tracking-wide text-muted-foreground">Payments to be deleted</p>
                    <ul className="mb-3 space-y-1 text-[13px] text-foreground">
                        {deleteTarget.preview.payments.map((p) => (
                            <li key={p.id} className="flex justify-between gap-3">
                                <span className="truncate">
                                    #{p.id} · {p.quantity ? `${p.quantity}× ` : ""}
                                    {p.productName ?? p.serviceName ?? "Payment"}
                                </span>
                                <span className="font-bold tabular-nums">{formatMk(p.totalAmount)}</span>
                            </li>
                        ))}
                    </ul>
                    {deleteTarget.preview.stock.length > 0 && (
                        <>
                            <p className="mb-1 text-[12px] font-bold uppercase tracking-wide text-muted-foreground">Stock</p>
                            <ul className="mb-3 space-y-1 text-[13px] text-foreground">
                                {deleteTarget.preview.stock.map((line) => (
                                    <li key={`${line.inventoryItemId ?? "none"}-${line.name}`}>
                                        {line.restored ? (
                                            <>
                                                +{line.quantity} {line.name} returned to stock
                                            </>
                                        ) : (
                                            <span className="font-semibold text-destructive">
                                                Stock will not be restored for {line.name} — adjust it manually in Inventory.
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                    <div className="mt-5 flex justify-end gap-2">
                        <button
                            ref={cancelDeleteRef}
                            onClick={() => setDeleteTarget(null)}
                            className="neu-btn cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-muted-foreground"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={() => void confirmDelete()}
                            disabled={deleting}
                            className="neu-btn cursor-pointer rounded-xl px-4 py-2 text-xs font-bold text-destructive disabled:opacity-50"
                        >
                            {deleting ? "Deleting…" : deleteTarget.preview.payments.length > 1 ? `Delete ${deleteTarget.preview.payments.length} payments` : "Delete payment"}
                        </button>
                    </div>
                </Modal>
            )}
        </div>
    )
}
