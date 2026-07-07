import { useState } from "react"
import { BranchStep } from "@/components/booking/BranchStep"
import { CollectionTimeStep } from "@/components/checkout/CollectionTimeStep"
import { CustomerDetailsStep } from "@/components/checkout/CustomerDetailsStep"
import { OrderSummaryStep } from "@/components/checkout/OrderSummaryStep"
import { OrderConfirmation } from "@/components/checkout/OrderConfirmation"
import { createOrderApi, slotToIso, type ProductOrder } from "@/lib/orders"
import { ApiRequestError } from "@/lib/api"
import { priceToNumber } from "@/constants/products"
import type { Branch } from "@/constants/branches"
import type { CartItem } from "@/components/shop/CartDrawer"

type StepId = "branch" | "time" | "details" | "summary"
const FLOW: StepId[] = ["branch", "time", "details", "summary"]

export function CheckoutFlow({
    open,
    items,
    onClose,
    onSuccess,
}: {
    open: boolean
    items: CartItem[]
    onClose: () => void
    /** Called after a successful order submission, so ShopPage can clear the cart. */
    onSuccess: () => void
}) {
    if (!open) return null
    return <CheckoutFlowInner items={items} onClose={onClose} onSuccess={onSuccess} />
}

function CheckoutFlowInner({ items, onClose, onSuccess }: { items: CartItem[]; onClose: () => void; onSuccess: () => void }) {
    const [stepIndex, setStepIndex] = useState(0)
    const [branch, setBranch] = useState<Branch | null>(null)
    const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
    const [slot, setSlot] = useState<string | null>(null)
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [order, setOrder] = useState<ProductOrder | null>(null)

    const goTo = (index: number) => setStepIndex(index)
    const back = () => goTo(stepIndex - 1)
    const next = () => goTo(stepIndex + 1)

    const total = items.reduce((sum, item) => sum + priceToNumber(item.product.price) * item.qty, 0)
    const contextLine = branch ? `${branch.name} · MK${total.toLocaleString()}` : ""
    const collectionLabel =
        slot && date
            ? new Date(slotToIso(date, slot)).toLocaleString("en-GB", {
                  weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
              })
            : ""

    const submitOrder = async () => {
        if (!branch || !slot || submitting) return
        setSubmitting(true)
        setSubmitError(null)
        try {
            const created = await createOrderApi({
                branchId: branch.id,
                customerName: name.trim(),
                customerPhone: phone.trim(),
                items: items.map((item) => ({ name: item.product.name, quantity: item.qty })),
                collectionTime: slotToIso(date, slot),
            })
            setOrder(created)
            onSuccess()
        } catch (error) {
            setSubmitError(
                error instanceof ApiRequestError ? error.message : "Something went wrong — please try again.",
            )
        } finally {
            setSubmitting(false)
        }
    }

    if (order && branch) {
        return (
            <div className="fixed inset-0 z-[1200] overflow-y-auto bg-background">
                <OrderConfirmation order={order} branch={branch} onClose={onClose} />
            </div>
        )
    }

    const current = FLOW[stepIndex]

    return (
        <div className="fixed inset-0 z-[1200] overflow-y-auto bg-background">
            {current === "branch" && (
                <BranchStep selected={branch} onSelect={setBranch} onContinue={next} onCancel={onClose} />
            )}
            {current === "time" && branch && (
                <CollectionTimeStep
                    contextLine={contextLine}
                    date={date}
                    onDateChange={setDate}
                    slot={slot}
                    onSlotSelect={setSlot}
                    onBack={back}
                    onContinue={next}
                    onCancel={onClose}
                />
            )}
            {current === "details" && (
                <CustomerDetailsStep
                    contextLine={contextLine}
                    name={name}
                    phone={phone}
                    onNameChange={setName}
                    onPhoneChange={setPhone}
                    onBack={back}
                    onContinue={next}
                    onCancel={onClose}
                />
            )}
            {current === "summary" && branch && (
                <OrderSummaryStep
                    branch={branch}
                    collectionLabel={collectionLabel}
                    customerName={name}
                    customerPhone={phone}
                    items={items}
                    onBack={back}
                    onConfirm={() => void submitOrder()}
                    submitting={submitting}
                    error={submitError}
                    onCancel={onClose}
                />
            )}
        </div>
    )
}
