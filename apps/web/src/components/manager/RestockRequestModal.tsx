import { useState } from "react"
import { Modal } from "@/components/dashboard/primitives"
import { ApiRequestError } from "@/lib/api"
import { createRestockRequestApi } from "@/lib/restock"
import type { InventoryItem } from "@/lib/inventory"

const inputClass =
    "w-full rounded-md border border-border bg-card px-2.5 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

export function RestockRequestModal({
    item,
    onClose,
    onSubmitted,
}: {
    item: InventoryItem
    onClose: () => void
    /** Called with the newly created request so the parent can prepend it to its list. */
    onSubmitted: (request: Awaited<ReturnType<typeof createRestockRequestApi>>) => void
}) {
    const [quantity, setQuantity] = useState("")
    const [reason, setReason] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const submit = async () => {
        const parsed = Number(quantity)
        if (!Number.isFinite(parsed) || parsed < 1) {
            setError("Enter a quantity of at least 1.")
            return
        }
        setSubmitting(true)
        setError(null)
        try {
            const request = await createRestockRequestApi({
                productName: item.name,
                requestedQuantity: Math.round(parsed),
                reason: reason.trim() || undefined,
            })
            onSubmitted(request)
            onClose()
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Could not submit the restock request.")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Modal title="Request Restock" onClose={onClose}>
            <div className="mb-4 flex flex-col gap-1">
                <p className="text-[10px] font-semibold text-muted-foreground">PRODUCT</p>
                <p className="text-[13px] font-semibold text-foreground">{item.name}</p>
                <p className="text-[11px] text-muted-foreground">Currently {item.stock} in stock</p>
            </div>

            <div className="flex flex-col gap-3.5">
                <div>
                    <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">QUANTITY TO REQUEST</p>
                    <input
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="e.g. 20"
                        className={inputClass}
                    />
                </div>
                <div>
                    <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">REASON (OPTIONAL)</p>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="e.g. Running low ahead of the weekend rush"
                        rows={3}
                        className={`${inputClass} resize-none`}
                    />
                </div>

                {error && <p className="text-[12px] font-medium text-red-600">{error}</p>}

                <div className="flex gap-2.5">
                    <button
                        onClick={() => void submit()}
                        disabled={submitting}
                        className="flex-1 cursor-pointer rounded-md border-none bg-foreground p-3 text-[12px] font-bold tracking-[1px] text-primary disabled:opacity-60"
                    >
                        {submitting ? "SUBMITTING…" : "SUBMIT"}
                    </button>
                    <button
                        onClick={onClose}
                        className="flex-1 cursor-pointer rounded-md border border-border bg-transparent p-3 text-[12px] font-semibold text-muted-foreground"
                    >
                        CANCEL
                    </button>
                </div>
            </div>
        </Modal>
    )
}
