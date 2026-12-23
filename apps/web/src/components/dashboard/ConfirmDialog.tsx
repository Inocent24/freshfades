import { useRef } from "react"
import { Modal } from "@/components/dashboard/primitives"
import { Button } from "@/components/ui/button"

/** Reusable confirmation dialog built on the dependency-free Modal primitive. */
export function ConfirmDialog({
    title,
    message,
    confirmLabel = "Confirm",
    onConfirm,
    onCancel,
    destructive = false,
}: {
    title: string
    message: string
    confirmLabel?: string
    onConfirm: () => void
    onCancel: () => void
    destructive?: boolean
}) {
    // Cancel takes focus first so a stray Enter never confirms a destructive action.
    const cancelRef = useRef<HTMLButtonElement>(null)
    return (
        <Modal title={title} onClose={onCancel} initialFocusRef={cancelRef}>
            <p className="text-[13px] leading-relaxed text-muted-foreground">{message}</p>
            <div className="mt-5 flex justify-end gap-2">
                <Button className="max-md:min-h-11" ref={cancelRef} variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button className="max-md:min-h-11" variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
                    {confirmLabel}
                </Button>
            </div>
        </Modal>
    )
}
