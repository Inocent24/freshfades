import { useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { BOOKABLE_OUTDOOR_SERVICES, BOOKABLE_SERVICES } from "@/constants/services"
import { formatMk } from "@/components/dashboard/dashboard-data"
import {
    METHOD_REF_LABEL,
    PAYMENT_METHODS,
    isToday,
    priceToAmount,
    sumAmount,
    type Payment,
    type PaymentMethod,
} from "@/lib/payments"
import type { StaffMember } from "@/components/manager/manager-data"

const inputClass =
    "w-full rounded-md border border-border bg-card px-3 py-2.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary disabled:bg-muted disabled:text-muted-foreground"

function FieldLabel({ children }: { children: React.ReactNode }) {
    return <p className="mb-[5px] text-[10px] font-semibold tracking-[1px] text-muted-foreground">{children}</p>
}

const TABLE_GRID = "grid grid-cols-[64px_1.2fr_1.2fr_1fr_0.9fr_0.9fr_1fr_60px] items-center gap-2"

export function ManagerRecordPayment({
    branchId,
    staff,
    payments,
    onChange,
}: {
    branchId: string
    staff: StaffMember[]
    payments: Payment[]
    onChange: (payments: Payment[]) => void
}) {
    const [customer, setCustomer] = useState("")
    const [walkIn, setWalkIn] = useState(false)
    const [service, setService] = useState("")
    const [barber, setBarber] = useState("")
    const [amount, setAmount] = useState("")
    const [method, setMethod] = useState<PaymentMethod>("Mpamba")
    const [reference, setReference] = useState("")
    const [notes, setNotes] = useState("")
    const [nowLabel, setNowLabel] = useState(() => new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }))
    const [lastSaved, setLastSaved] = useState<Payment | null>(null)
    const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null)

    const refLabel = METHOD_REF_LABEL[method]
    const amountValue = parseInt(amount, 10) || 0
    const ready =
        (walkIn || customer.trim().length > 0) &&
        service !== "" &&
        barber !== "" &&
        amountValue > 0 &&
        (refLabel === null || reference.trim().length > 0)

    const selectService = (name: string) => {
        setService(name)
        const price = [...BOOKABLE_SERVICES, ...BOOKABLE_OUTDOOR_SERVICES].find((s) => s.name === name)?.price
        const parsed = price ? priceToAmount(price) : null
        if (parsed !== null) setAmount(String(parsed))
    }

    const toggleWalkIn = (checked: boolean) => {
        setWalkIn(checked)
        if (checked) setCustomer("")
    }

    const record = () => {
        if (!ready) return
        const payment: Payment = {
            id: crypto.randomUUID(),
            branchId,
            customer: walkIn ? "Walk-in" : customer.trim(),
            service,
            barber,
            amount: amountValue,
            method,
            reference: refLabel === null ? "" : reference.trim(),
            notes: notes.trim(),
            timestamp: new Date().toISOString(),
        }
        onChange([...payments, payment])
        setLastSaved(payment)
        // Reset for the next entry
        setCustomer("")
        setWalkIn(false)
        setService("")
        setBarber("")
        setAmount("")
        setMethod("Mpamba")
        setReference("")
        setNotes("")
        setNowLabel(new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }))
    }

    const todays = payments
        .filter((payment) => isToday(payment.timestamp))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))

    return (
        <div>
            {lastSaved && (
                <div className="mb-[18px] flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-50 px-5 py-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-500/15">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M3 8.5L6.5 12L13 4.5" className="stroke-green-600" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </div>
                    <p className="text-[13px] font-medium text-green-900">
                        Payment recorded — <strong>{formatMk(lastSaved.amount)}</strong> · {lastSaved.service} · {lastSaved.customer} ·{" "}
                        {lastSaved.method}
                        {lastSaved.reference && ` (${lastSaved.reference})`}
                    </p>
                    <button
                        onClick={() => setLastSaved(null)}
                        className="ml-auto cursor-pointer bg-transparent p-1 text-green-700/60 hover:text-green-900"
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Payment form */}
            <Card className="mb-[18px] p-6">
                <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Record Payment</h3>
                <p className="mb-5 text-[11px] text-muted-foreground">
                    Customers pay after grooming via Mpamba, Airtel Money, bank transfer, or cash — record each payment here.
                </p>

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
                    <div>
                        <FieldLabel>SERVICE RENDERED</FieldLabel>
                        <select value={service} onChange={(event) => selectService(event.target.value)} className={`${inputClass} cursor-pointer`}>
                            <option value="" disabled>Select a service…</option>
                            <optgroup label="In-Shop">
                                {BOOKABLE_SERVICES.map((option) => (
                                    <option key={option.name} value={option.name}>{option.name} — {option.price}</option>
                                ))}
                            </optgroup>
                            <optgroup label="Outdoor / Mobile">
                                {BOOKABLE_OUTDOOR_SERVICES.map((option) => (
                                    <option key={`outdoor-${option.name}`} value={option.name}>{option.name} — {option.price}</option>
                                ))}
                            </optgroup>
                        </select>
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
                    onClick={record}
                    disabled={!ready}
                    className={cn(
                        "mt-5 rounded-md border-none px-8 py-3 text-xs font-bold tracking-[1.5px]",
                        ready
                            ? "cursor-pointer bg-primary text-primary-foreground hover:brightness-110 active:brightness-90"
                            : "cursor-not-allowed bg-border text-muted-foreground",
                    )}
                >
                    RECORD PAYMENT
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
                    {["TIME", "CUSTOMER", "SERVICE", "BARBER", "AMOUNT", "METHOD", "REFERENCE", ""].map((header, index) => (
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
                        <span className="truncate text-[13px] font-semibold text-foreground" title={payment.notes || undefined}>
                            {payment.customer}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">{payment.service}</span>
                        <span className="truncate text-xs text-muted-foreground">{payment.barber}</span>
                        <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(payment.amount)}</span>
                        <span className="truncate text-xs text-muted-foreground">{payment.method}</span>
                        <span className="truncate text-xs tabular-nums text-muted-foreground">{payment.reference || "—"}</span>
                        {confirmingDelete === payment.id ? (
                            <span className="flex gap-1">
                                <button
                                    onClick={() => {
                                        onChange(payments.filter((p) => p.id !== payment.id))
                                        setConfirmingDelete(null)
                                    }}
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
