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
    return (
        <Modal title={title} onClose={onCancel}>
            <p className="text-[13px] leading-relaxed text-muted-foreground">{message}</p>
            <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
                    {confirmLabel}
                </Button>
            </div>
        </Modal>
    )
}
