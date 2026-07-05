import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { useRoute, type Route } from "@/lib/router"
import { goToTarget, type NavTarget } from "@/components/landing/nav-targets"

interface NavLink {
    label: string
    target: NavTarget
    /** Route this link is highlighted for; "home" links highlight on the home page. */
    activeOn?: Route
}

// Gallery and Shop lead to pages that aren't built yet — their targets
// stay null (no-op) until those routes exist.
const NAV_LINKS: NavLink[] = [
    { label: "Experience", target: { section: "top" }, activeOn: "home" },
    { label: "Services", target: { route: "services" }, activeOn: "services" },
    { label: "Gallery", target: null },
    { label: "Locations", target: { route: "locations" }, activeOn: "locations" },
    { label: "Try-On", target: { section: "tryon" } },
    { label: "Shop", target: null },
]

export function Navbar() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const route = useRoute()

    const navigate = (target: NavTarget) => {
        setMobileMenuOpen(false)
        goToTarget(target)
    }

    return (
        <>
            <nav className="fixed inset-x-0 top-0 z-[1000] flex h-[68px] items-center gap-5 border-b border-primary/10 bg-background/95 px-8 backdrop-blur-xl">
                <div
                    className="flex shrink-0 cursor-pointer items-center gap-[11px]"
                    onClick={() => navigate({ section: "top" })}
                >
                    <svg viewBox="0 0 56 68" className="h-10 w-[33px]">
                        <defs><filter id="sh"><feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#00000055" /></filter></defs>
                        <path d="M28 3L53 12L53 40Q53 62 28 66Q3 62 3 40L3 12Z" fill="white" filter="url(#sh)" />
                        <circle cx="15" cy="16" r="5.5" fill="none" stroke="#910006" strokeWidth="2.2" />
                        <circle cx="21" cy="25" r="4.5" fill="none" stroke="#910006" strokeWidth="2.2" />
                        <line x1="15" y1="21" x2="21" y2="22" stroke="#910006" strokeWidth="1.8" strokeLinecap="round" />
                        <line x1="24" y1="28" x2="40" y2="47" stroke="#910006" strokeWidth="2.5" strokeLinecap="round" />
                        <circle cx="41" cy="16" r="5.5" fill="none" stroke="#29ABE2" strokeWidth="2.2" />
                        <circle cx="35" cy="25" r="4.5" fill="none" stroke="#29ABE2" strokeWidth="2.2" />
                        <line x1="41" y1="21" x2="35" y2="22" stroke="#29ABE2" strokeWidth="1.8" strokeLinecap="round" />
                        <line x1="32" y1="28" x2="16" y2="47" stroke="#29ABE2" strokeWidth="2.5" strokeLinecap="round" />
                        <circle cx="28" cy="37" r="2.5" fill="#777" stroke="white" strokeWidth=".5" />
                        <text x="28" y="61" textAnchor="middle" fontFamily="Georgia,serif" fontSize="7" fontStyle="italic" fill="#04002F">Fresh Fades</text>
                    </svg>
                    <span className="font-display text-base font-bold tracking-[1.5px] text-foreground">FRESHFADES</span>
                </div>

                <div className="hidden flex-1 items-center justify-center gap-6 md:flex">
                    {NAV_LINKS.map((link) => (
                        <button
                            key={link.label}
                            onClick={() => navigate(link.target)}
                            className={cn(
                                "cursor-pointer whitespace-nowrap border-b-[1.5px] py-1 text-sm tracking-[0.4px] transition-colors",
                                link.activeOn === route
                                    ? "border-primary text-primary"
                                    : "border-transparent text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {link.label}
                        </button>
                    ))}
                </div>

                <button
                    aria-label="Toggle menu"
                    onClick={() => setMobileMenuOpen((open) => !open)}
                    className="ml-auto flex cursor-pointer flex-col items-center justify-center gap-[5px] p-1.5 md:hidden"
                >
                    <span className="block h-0.5 w-[22px] rounded-[1px] bg-foreground" />
                    <span className="block h-0.5 w-[22px] rounded-[1px] bg-foreground" />
                    <span className="block h-0.5 w-[22px] rounded-[1px] bg-foreground" />
                </button>

                {/* No-op until the booking flow page exists */}
                <button
                    onClick={() => navigate(null)}
                    className="shrink-0 cursor-pointer rounded-[4px] bg-primary px-[22px] py-2.5 text-xs font-bold tracking-[1.5px] text-primary-foreground hover:brightness-110 active:brightness-90"
                >
                    BOOK NOW
                </button>
            </nav>

            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-x-0 bottom-0 top-[68px] z-[999] flex flex-col gap-5 bg-background/[0.98] p-8 md:hidden"
                    >
                        {NAV_LINKS.map((link) => (
                            <button
                                key={link.label}
                                onClick={() => navigate(link.target)}
                                className="cursor-pointer border-b border-white/5 py-3 text-left font-serif text-lg text-foreground"
                            >
                                {link.label}
                            </button>
                        ))}
                        <button
                            onClick={() => navigate(null)}
                            className="mt-3 cursor-pointer rounded-[4px] bg-primary p-4 text-sm font-bold tracking-[1.5px] text-primary-foreground"
                        >
                            BOOK NOW
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}
