import { AnimatePresence, motion } from "motion/react"

/**
 * Responsive shell for the owner/manager sidebars: the existing fixed desktop
 * aside (unchanged) plus a mobile slide-in drawer, both rendering the same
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
            <aside className="sticky top-0 z-10 flex h-screen w-60 shrink-0 flex-col overflow-y-auto bg-background shadow-[6px_0_18px_var(--neu-shade)] max-lg:hidden">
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
                        className="fixed inset-0 z-[70] bg-[rgb(27_26_46/0.35)] lg:hidden"
                        onClick={onCloseMobile}
                    />
                )}
                {mobileOpen && (
                    <motion.aside
                        key="drawer"
                        initial={{ x: "-100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "-100%" }}
                        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                        className="fixed inset-y-0 left-0 z-[71] flex w-72 flex-col overflow-y-auto bg-background neu-raised lg:hidden"
                    >
                        {children}
                    </motion.aside>
                )}
            </AnimatePresence>
        </>
    )
}
