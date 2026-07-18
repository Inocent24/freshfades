import { useEffect } from "react"

/**
 * Closes an overlay on Escape. Pass `active: false` while the overlay is
 * hidden so background components don't steal the key.
 */
export function useEscapeClose(onClose: () => void, active = true) {
    useEffect(() => {
        if (!active) return
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose()
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [onClose, active])
}
