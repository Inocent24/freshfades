// Dependency-free toast store: a module-level array + subscriber callbacks.
// No React context needed — components subscribe directly via useEffect.

export type ToastVariant = "success" | "error" | "warning" | "info"

export interface ToastItem {
    id: string
    variant: ToastVariant
    message: string
}

type Listener = (toasts: ToastItem[]) => void

let toasts: ToastItem[] = []
const listeners = new Set<Listener>()

function notify() {
    for (const listener of listeners) listener(toasts)
}

function push(variant: ToastVariant, message: string) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    toasts = [...toasts, { id, variant, message }]
    notify()
    setTimeout(() => dismiss(id), 3000)
}

/** Manually remove a toast before its auto-dismiss timer fires. */
export function dismiss(id: string) {
    toasts = toasts.filter((item) => item.id !== id)
    notify()
}

/** Subscribe to toast list changes. Returns an unsubscribe function. */
export function subscribe(listener: Listener): () => void {
    listeners.add(listener)
    listener(toasts)
    return () => {
        listeners.delete(listener)
    }
}

export const toast = {
    success: (message: string) => push("success", message),
    error: (message: string) => push("error", message),
    warning: (message: string) => push("warning", message),
    info: (message: string) => push("info", message),
}
