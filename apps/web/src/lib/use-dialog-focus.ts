import { useEffect, useRef, type RefObject } from "react"

// Shared focus handling for modal surfaces (dashboard Modal, the mobile sidebar drawer): move focus in, trap
// Tab, let Escape close only the topmost surface, make everything outside inert, then give focus back.

/** Open surfaces, oldest first; only the last one reacts to Escape and Tab. */
const openSurfaces: symbol[] = []

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Anything inside an element with this attribute stays interactive while a dialog is open (e.g. toasts). */
export const KEEP_ACTIVE_ATTRIBUTE = "data-keep-active"

/** Marks every element outside `container`'s ancestor chain inert; returns a function that undoes exactly that. */
function inertOutside(container: HTMLElement): () => void {
    const changed: HTMLElement[] = []
    let node: HTMLElement | null = container
    while (node && node !== document.body) {
        const parent: HTMLElement | null = node.parentElement
        if (!parent) break
        for (const sibling of Array.from(parent.children)) {
            if (sibling === node || !(sibling instanceof HTMLElement)) continue
            if (sibling.inert || sibling.hasAttribute(KEEP_ACTIVE_ATTRIBUTE)) continue
            if (sibling.tagName === "SCRIPT" || sibling.tagName === "STYLE") continue
            sibling.inert = true
            changed.push(sibling)
        }
        node = parent
    }
    return () => {
        for (const element of changed) element.inert = false
    }
}

function focusPageHeading() {
    const heading = document.querySelector("h1")
    if (!heading) return
    if (!heading.hasAttribute("tabindex")) heading.tabIndex = -1
    heading.focus()
}

/**
 * While `containerRef`'s element is mounted: saves the focused element, moves focus to `initialFocusRef` (or the
 * container itself, which needs `tabIndex={-1}`), traps Tab, calls `onClose` on Escape when topmost, and marks the
 * rest of the page inert. On unmount focus returns to the saved element, or the page heading if it is gone.
 */
export function useDialogFocus({
    containerRef,
    onClose,
    initialFocusRef,
}: {
    containerRef: RefObject<HTMLElement | null>
    onClose: () => void
    initialFocusRef?: RefObject<HTMLElement | null>
}) {
    const onCloseRef = useRef(onClose)
    useEffect(() => {
        onCloseRef.current = onClose
    })

    useEffect(() => {
        const container = containerRef.current
        if (!container) return
        const id = Symbol("dialog")
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
        openSurfaces.push(id)
        const restoreInert = inertOutside(container)
        ;(initialFocusRef?.current ?? container).focus()

        const onKeyDown = (event: KeyboardEvent) => {
            if (openSurfaces[openSurfaces.length - 1] !== id) return
            if (event.key === "Escape") {
                event.preventDefault()
                onCloseRef.current()
                return
            }
            if (event.key !== "Tab") return
            const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
                (element) => element.getClientRects().length > 0,
            )
            if (focusable.length === 0) {
                event.preventDefault()
                container.focus()
                return
            }
            const first = focusable[0]
            const last = focusable[focusable.length - 1]
            const active = document.activeElement
            if (event.shiftKey && (active === first || active === container || !container.contains(active))) {
                event.preventDefault()
                last.focus()
            } else if (!event.shiftKey && (active === last || !container.contains(active))) {
                event.preventDefault()
                first.focus()
            }
        }
        document.addEventListener("keydown", onKeyDown)

        return () => {
            document.removeEventListener("keydown", onKeyDown)
            openSurfaces.splice(openSurfaces.indexOf(id), 1)
            restoreInert()
            if (previous && document.contains(previous)) previous.focus()
            else focusPageHeading()
        }
    }, [containerRef, initialFocusRef])
}
