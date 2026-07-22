import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { useRoute, type Route } from "@/lib/router"
import { goToTarget, type NavTarget } from "@/components/landing/nav-targets"
import freshFadesLogo from "@/assets/freshfades-logo.png"

interface NavLink {
    label: string
    target: NavTarget
    /** Route this link is highlighted for; "home" links highlight on the home page. */
    activeOn?: Route
}

const NAV_LINKS: NavLink[] = [
    { label: "Experience", target: { section: "top" }, activeOn: "home" },
    { label: "Services", target: { route: "services" }, activeOn: "services" },
    { label: "Gallery", target: { route: "gallery" }, activeOn: "gallery" },
    { label: "Locations", target: { route: "locations" }, activeOn: "locations" },
    { label: "Try-On", target: { section: "tryon" } },
    { label: "Shop", target: { route: "shop" }, activeOn: "shop" },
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
                    <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-10 w-auto object-contain shrink-0" />
                    <div>
                        <span className="font-display text-base font-bold tracking-[1.5px] text-foreground">FRESHFADES</span>
                        <p className="mt-0.5 text-[8px] tracking-[2px] text-foreground/40">
                            <span className="font-serif italic tracking-widest text-primary">Shaves</span>
                            <span className="text-foreground/40 mx-1">&</span>
                            <span className="font-serif italic tracking-widest text-primary">Cuts</span>
                        </p>
                    </div>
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
                    className="relative ml-auto flex cursor-pointer flex-col items-center justify-center gap-[5px] p-1.5 md:hidden before:absolute before:-inset-x-[5px] before:-inset-y-2 before:content-['']"
                >
                    <span className="block h-0.5 w-[22px] rounded-[1px] bg-foreground" />
                    <span className="block h-0.5 w-[22px] rounded-[1px] bg-foreground" />
                    <span className="block h-0.5 w-[22px] rounded-[1px] bg-foreground" />
                </button>

                <button
                    onClick={() => navigate({ route: "book" })}
                    className="shrink-0 cursor-pointer rounded-[4px] bg-primary px-[22px] py-2.5 text-xs font-bold tracking-[1.5px] text-primary-foreground transition-[filter] duration-150 hover:brightness-110 active:brightness-90"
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
                            onClick={() => navigate({ route: "book" })}
                            className="mt-3 cursor-pointer rounded-[4px] bg-primary p-4 text-sm font-bold tracking-[1.5px] text-primary-foreground transition-[filter] duration-150 hover:brightness-110 active:brightness-90"
                        >
                            BOOK NOW
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}
