import { useState } from "react"
import { cn } from "@/lib/utils"
import { Modal } from "@/components/dashboard/primitives"
import { ApiRequestError } from "@/lib/api"
import { createRestockRequestApi } from "@/lib/restock"
import type { InventoryItem } from "@/lib/inventory"

const inputClass =
    "w-full rounded-md border border-border bg-card px-2.5 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"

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
        <Modal title="Request restock" onClose={onClose}>
            <div className="mb-4 flex flex-col gap-1">
                <p className="text-xs font-medium text-muted-foreground">Product</p>
                <p className="text-[13px] font-semibold text-foreground">{item.name}</p>
                <p className="text-[12px] text-muted-foreground">Currently {item.stock} in stock</p>
            </div>

            <div className="flex flex-col gap-3.5">
                <div>
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Quantity to request</p>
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
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Reason (optional)</p>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="e.g. Running low ahead of the weekend rush"
                        rows={3}
                        className={cn(inputClass, "resize-none")}
                    />
                </div>

                {error && <p className="text-[12px] font-medium text-destructive">{error}</p>}

                <div className="flex gap-2.5">
                    <button
                        onClick={() => void submit()}
                        disabled={submitting}
                        className="neu-btn-primary flex-1 cursor-pointer rounded-xl p-3 text-[12px] font-bold disabled:opacity-60"
                    >
                        {submitting ? "Submitting…" : "Submit"}
                    </button>
                    <button
                        onClick={onClose}
                        className="neu-btn flex-1 cursor-pointer rounded-xl p-3 text-[12px] font-semibold text-muted-foreground"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </Modal>
    )
}
