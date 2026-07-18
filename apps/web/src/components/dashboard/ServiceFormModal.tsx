import { useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { ApiRequestError } from "@/lib/api"
import { createService, updateService, type ApiService } from "@/lib/services"
import { useEscapeClose } from "@/lib/use-escape"

const inputClass =
    "mb-[22px] w-full rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

export function ServiceFormModal({
    service,
    onClose,
    onSaved,
}: {
    /** When present, the modal edits this service (PATCH); otherwise it creates a new one (POST). */
    service?: ApiService
    onClose: () => void
    onSaved: () => void
}) {
    useEscapeClose(onClose)
    const [name, setName] = useState(service?.name ?? "")
    const [price, setPrice] = useState(service ? String(service.price) : "")
    const [maxPrice, setMaxPrice] = useState(service?.priceMax ? String(service.priceMax) : "")
    const [description, setDescription] = useState(service?.description ?? "")
    const [category, setCategory] = useState<"in-shop" | "outdoor">(service?.category ?? "in-shop")
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const priceValue = Number(price)
    const maxPriceValue = maxPrice.trim() === "" ? null : Number(maxPrice)

    const nameOk = name.trim().length > 0
    const priceOk = price.trim() !== "" && Number.isFinite(priceValue) && priceValue >= 0
    const maxPriceOk = maxPriceValue === null || (Number.isFinite(maxPriceValue) && maxPriceValue > priceValue)

    // Missing name/price just keep submit disabled (like the other modals); only the
    // non-obvious max-price rule gets an inline message.
    const validationError = !maxPriceOk ? "Max price must be greater than the price." : null

    const canSubmit = nameOk && priceOk && maxPriceOk && !submitting

    const submit = async () => {
        if (!canSubmit) return
        setSubmitting(true)
        setError(null)
        try {
            if (service) {
                // Send explicit nulls so clearing the range/description fields actually clears them.
                await updateService(service.id, {
                    name: name.trim(),
                    price: priceValue,
                    priceMax: maxPriceValue,
                    description: description.trim() || null,
                    category,
                })
            } else {
                await createService({
                    name: name.trim(),
                    price: priceValue,
                    ...(maxPriceValue !== null ? { priceMax: maxPriceValue } : {}),
                    ...(description.trim() ? { description: description.trim() } : {}),
                    category,
                })
            }
            onSaved()
            onClose()
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Something went wrong — try again.")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
                className="fixed inset-0 z-[1100] bg-black/70"
            />
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed left-1/2 top-1/2 z-[1101] w-[min(480px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-[18px] border border-primary/25 bg-popover p-8 shadow-[0_32px_80px_rgba(0,0,0,0.6)]"
            >
                <div className="mb-1.5 flex items-center justify-between">
                    <h3 className="font-serif text-2xl text-foreground">{service ? "Edit Service" : "Add Service"}</h3>
                    <button
                        title="Close"
                        aria-label="Close"
                        onClick={onClose}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/5 text-[15px] leading-none text-muted-foreground hover:text-foreground"
                    >
                        ✕
                    </button>
                </div>
                <p className="mb-6 text-[13px] text-muted-foreground">
                    {service ? "Update this service's details." : "Add a new service to the public price list."}
                </p>

                {error && (
                    <div className="mb-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">NAME</p>
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Haircut & Shave"
                    className={inputClass}
                />

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">PRICE (MK)</p>
                <input
                    type="number"
                    min="0"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    placeholder="e.g. 10000"
                    className={inputClass}
                />

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">MAX PRICE (MK, OPTIONAL)</p>
                <input
                    type="number"
                    min="0"
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(event.target.value)}
                    placeholder="For a price range, e.g. 20000"
                    className={inputClass}
                />

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">DESCRIPTION (OPTIONAL)</p>
                <input
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="e.g. From MK10,000"
                    className={inputClass}
                />

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">CATEGORY</p>
                <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value as "in-shop" | "outdoor")}
                    className={`${inputClass} cursor-pointer`}
                >
                    <option value="in-shop">In-Shop</option>
                    <option value="outdoor">Outdoor / Mobile</option>
                </select>

                {validationError && <p className="-mt-4 mb-[22px] text-xs text-destructive">{validationError}</p>}

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 cursor-pointer rounded-full border border-white/[0.13] bg-white/[0.04] p-4 font-sans text-[13px] font-bold tracking-[2px] text-muted-foreground hover:text-foreground"
                    >
                        CANCEL
                    </button>
                    <button
                        disabled={!canSubmit}
                        onClick={() => void submit()}
                        className={cn(
                            "flex-1 rounded-full border-none p-4 font-sans text-[13px] font-bold tracking-[2px] transition-all duration-200",
                            canSubmit
                                ? "cursor-pointer bg-primary text-primary-foreground hover:brightness-110 active:brightness-90"
                                : "cursor-not-allowed bg-white/[0.07] text-muted-foreground/60",
                        )}
                    >
                        {submitting ? "SAVING…" : service ? "SAVE" : "ADD SERVICE"}
                    </button>
                </div>
            </motion.div>
        </>
    )
}
