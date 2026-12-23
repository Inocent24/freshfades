import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { useRoute, type Route } from "@/lib/router"
import { goToTarget, targetRoute, type NavTarget } from "@/components/landing/nav-targets"
import { RouteLink } from "@/components/RouteLink"
import { ContactModal } from "@/components/landing/ContactModal"
import freshFadesLogo from "@/assets/freshfades-logo-small.webp"

interface NavLink {
    label: string
    target: NavTarget
    /** Route this link is highlighted for; "home" links highlight on the home page. */
    activeOn?: Route
}

const NAV_LINKS: NavLink[] = [
    { label: "Home", target: { section: "top" }, activeOn: "home" },
    { label: "Services", target: { route: "services" }, activeOn: "services" },
    { label: "Gallery", target: { route: "gallery" }, activeOn: "gallery" },
    { label: "Locations", target: { route: "locations" }, activeOn: "locations" },
    { label: "Shop", target: { route: "shop" }, activeOn: "shop" },
]

/** Outlined companion to BOOK NOW, used in the top bar and the phone menu. */
const CONTACT_BUTTON =
    "min-h-[44px] cursor-pointer rounded-[14px] border-2 border-ff-ink bg-transparent font-condensed text-base uppercase tracking-[0.06em] text-foreground transition-transform duration-150 hover:-translate-y-0.5"

export function Navbar() {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const route = useRoute()
    const menuButtonRef = useRef<HTMLButtonElement>(null)

    // Escape closes the mobile menu and hands focus back to the button that opened it.
    useEffect(() => {
        if (!mobileMenuOpen) return
        const onKeyDown = (event: KeyboardEvent) => {
            // defaultPrevented: the contact window already used this press to close itself.
            if (event.key !== "Escape" || event.defaultPrevented) return
            setMobileMenuOpen(false)
            menuButtonRef.current?.focus()
        }
        document.addEventListener("keydown", onKeyDown)
        return () => document.removeEventListener("keydown", onKeyDown)
    }, [mobileMenuOpen])

    // The skip link moves focus itself, so the address stays as it is.
    const skipToContent = (event: React.MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault()
        const main = document.getElementById("main-content")
        main?.focus({ preventScroll: true })
        main?.scrollIntoView()
    }

    const navigate = (target: NavTarget) => {
        setMobileMenuOpen(false)
        goToTarget(target)
    }

    return (
        <>
            <a
                href="#main-content"
                onClick={skipToContent}
                className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[1100] focus:rounded-[14px] focus:bg-ff-ink focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-ff-beige"
            >
                Skip to main content
            </a>
            <nav aria-label="Primary" className="fixed inset-x-0 top-0 z-[1000] h-[68px] border-b-2 border-ff-ink bg-background">
                <div className="mx-auto flex h-full w-full max-w-[1400px] items-center gap-5 px-6 lg:px-12 md:max-lg:gap-3 max-[409px]:gap-3 max-[384px]:gap-2.5 max-[384px]:px-5 max-[359px]:gap-2 max-[359px]:px-4">
                <RouteLink
                    route="home"
                    aria-label="FreshFades Shaves & Cuts, home"
                    className="flex shrink-0 cursor-pointer items-center gap-[11px] text-left max-[359px]:gap-2"
                    onNavigate={() => navigate({ section: "top" })}
                >
                    <img src={freshFadesLogo} alt="" loading="eager" className="h-10 w-auto object-contain shrink-0 max-[384px]:h-9 max-[359px]:h-7" />
                    <span className="block">
                        <span className="block font-condensed text-lg uppercase tracking-[0.06em] text-foreground max-[359px]:text-[15px]">FRESHFADES</span>
                        <span className="mt-0.5 block text-[13px] leading-none text-muted-foreground max-[359px]:text-[12px]">
                            <span className="text-foreground">Shaves</span>
                            <span className="text-muted-foreground mx-1">&</span>
                            <span className="text-foreground">Cuts</span>
                        </span>
                    </span>
                </RouteLink>

                <div className="hidden flex-1 items-center justify-end gap-3 md:flex lg:gap-6">
                    {NAV_LINKS.map((link) => (
                        <RouteLink
                            key={link.label}
                            route={targetRoute(link.target)}
                            aria-current={link.activeOn === route ? "page" : undefined}
                            onNavigate={() => navigate(link.target)}
                            className={cn(
                                "cursor-pointer whitespace-nowrap border-b-2 py-1 text-sm transition-colors",
                                link.activeOn === route
                                    ? "border-ff-ink text-foreground"
                                    : "border-transparent text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {link.label}
                        </RouteLink>
                    ))}
                </div>

                <button
                    ref={menuButtonRef}
                    type="button"
                    aria-label="Toggle menu"
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-menu"
                    onClick={() => setMobileMenuOpen((open) => !open)}
                    className="relative ml-auto flex cursor-pointer rounded-[14px] flex-col items-center justify-center gap-[5px] p-1.5 md:hidden before:absolute before:-inset-x-[5px] before:-inset-y-2 before:content-['']"
                >
                    <span className="block h-0.5 w-[22px] rounded-full bg-foreground" />
                    <span className="block h-0.5 w-[22px] rounded-full bg-foreground" />
                    <span className="block h-0.5 w-[22px] rounded-full bg-foreground" />
                </button>

                <ContactModal
                    label="Contact"
                    className={cn(CONTACT_BUTTON, "hidden shrink-0 whitespace-nowrap px-[22px] py-2 md:block md:max-lg:px-3.5")}
                />

                <button
                    onClick={() => navigate({ route: "book" })}
                    className="shrink-0 cursor-pointer min-h-[44px] rounded-[14px] bg-ff-cobalt px-[22px] py-2.5 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap md:max-lg:px-3.5 max-[409px]:px-[18px] max-[384px]:px-3.5 max-[359px]:px-3 max-[359px]:text-sm"
                >
                    BOOK NOW
                </button>
                </div>
            </nav>

            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        id="mobile-menu"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-x-0 bottom-0 top-[68px] z-[999] flex flex-col gap-5 overflow-y-auto bg-ff-paper p-8 md:hidden"
                    >
                        {NAV_LINKS.map((link) => (
                            <RouteLink
                                key={link.label}
                                route={targetRoute(link.target)}
                                aria-current={link.activeOn === route ? "page" : undefined}
                                onNavigate={() => navigate(link.target)}
                                className="cursor-pointer py-3 text-left font-condensed text-xl uppercase tracking-[0.04em] text-foreground"
                            >
                                {link.label}
                            </RouteLink>
                        ))}
                        <ContactModal label="Contact" className={cn(CONTACT_BUTTON, "mt-3 shrink-0 p-3.5")} />
                        <button
                            onClick={() => navigate({ route: "book" })}
                            className="shrink-0 min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt p-4 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
                        >
                            BOOK NOW
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    )
}
