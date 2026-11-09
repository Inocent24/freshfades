import { useRef } from "react"
import { AnimatePresence, motion } from "motion/react"
import { useDialogFocus } from "@/lib/use-dialog-focus"

/** The mobile drawer: a modal dialog, so focus moves in, Tab is trapped, Escape closes and focus returns. */
function MobileDrawer({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
    const drawerRef = useRef<HTMLElement>(null)
    useDialogFocus({ containerRef: drawerRef, onClose })

    return (
        <motion.aside
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="fixed inset-y-0 left-0 z-[71] flex w-72 flex-col overflow-y-auto rounded-r-[24px] outline-none ff-side ff-glass lg:hidden"
        >
            {children}
        </motion.aside>
    )
}

/**
 * Responsive shell for the owner/manager sidebars: the floating glass desktop
 * aside plus a mobile slide-in drawer, both rendering the same
 * children (nav content is identical either way).
 */
export function SidebarShell({
    mobileOpen,
    onCloseMobile,
    children,
}: {
    mobileOpen: boolean
    onCloseMobile: () => void
    children: React.ReactNode
}) {
    return (
        <>
            {/* Desktop — fixed sidebar */}
            <aside className="sticky top-3 z-10 m-3 flex h-[calc(100vh-24px)] w-60 shrink-0 flex-col overflow-y-auto rounded-[24px] ff-side ff-glass max-lg:hidden">
                {children}
            </aside>

            {/* Mobile — backdrop + slide-in drawer */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        key="backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: { duration: 0.18 } }}
                        exit={{ opacity: 0, transition: { duration: 0.14 } }}
                        data-keep-active
                        className="fixed inset-0 z-[70] bg-[rgb(27_26_46/0.35)] lg:hidden"
                        onClick={onCloseMobile}
                    />
                )}
                {mobileOpen && (
                    <MobileDrawer key="drawer" onClose={onCloseMobile}>
                        {children}
                    </MobileDrawer>
                )}
            </AnimatePresence>
        </>
    )
}
