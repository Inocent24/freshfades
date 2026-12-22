import { ContactModal } from "@/components/landing/ContactModal"
import { goToTarget, targetRoute, type NavTarget } from "@/components/landing/nav-targets"
import { RouteLink } from "@/components/RouteLink"
import { SOCIAL_LINKS } from "@/constants/social"
import { useRoute, type Route } from "@/lib/router"
import { cn } from "@/lib/utils"
import freshFadesLogo from "@/assets/freshfades-logo.webp"
import freshFadesLogoSmall from "@/assets/freshfades-logo-small.webp"

// The footer's sign-off, after the reference: the logo mark as a flat one-colour silhouette, then the
// name in Anton across the rest of the width. Sizes are in container units so the pair scales as one.
function FooterWordmark() {
    return (
        <div className="@container w-full">
            <div className="flex items-end justify-between gap-[3cqi]" role="img" aria-label="FreshFades">
                <img
                    sizes="min(25vw, 326px)"
                    srcSet={`${freshFadesLogoSmall} 258w, ${freshFadesLogo} 912w`}
                    src={freshFadesLogo}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-[25cqi] shrink-0 brightness-0 invert-[0.96]"
                />
                <span
                    aria-hidden
                    className="font-condensed text-[15.6cqi] uppercase leading-[0.78] text-ff-porcelain"
                >
                    FRESHFADES
                </span>
            </div>
        </div>
    )
}

const FOOTER_LINKS: { label: string; target: NavTarget }[] = [
    { label: "Home", target: { section: "top" } },
    { label: "Services & Prices", target: { route: "services" } },
    { label: "Locations", target: { route: "locations" } },
    { label: "Gallery", target: { route: "gallery" } },
    { label: "Shop", target: { route: "shop" } },
]

// Footer links take the button colour (Hyper Cobalt) on hover/focus as a highlight behind porcelain
// text: cobalt as text on ink is only ~2.3:1, so it is used as a background instead. -mx-2/px-2
// keeps the label aligned with the column while giving the highlight some breathing room.
const LINK_BASE =
    "relative -mx-2 -my-0.5 w-fit cursor-pointer rounded-[8px] bg-transparent px-2 py-0.5 text-left transition-colors duration-150 before:absolute before:-top-2 before:-bottom-2 before:inset-x-0 before:content-['']"
const LINK_IDLE =
    "text-ff-porcelain/90 hover:bg-ff-cobalt hover:text-ff-porcelain focus-visible:bg-ff-cobalt focus-visible:text-ff-porcelain"
const LINK_ACTIVE = "bg-ff-cobalt text-ff-porcelain"
const COLUMN_LINK = "text-[17px] leading-snug"
const LEGAL_LINK = "text-sm"

// Small monospaced column labels, as in the editorial reference layout.
const LABEL = "mb-5 font-mono text-[13px] tracking-wide text-ff-beige/60"

const LEGAL_LINKS: { label: string; route: Route }[] = [
    { label: "Privacy Policy", route: "privacy-policy" },
    { label: "Terms of Service", route: "terms" },
]

export function Footer() {
    const route = useRoute()

    return (
        <footer className="relative isolate overflow-hidden bg-ff-obsidian px-12 pb-8 pt-20 max-md:px-6 max-md:pt-14">
            {/* Soft gold-to-cobalt glow rising behind the wordmark. Plain radial gradients, no blur filter. */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[70%]"
                style={{
                    background:
                        "radial-gradient(60% 70% at 12% 100%, rgba(255,91,31,0.20), transparent 70%)," +
                        "radial-gradient(55% 75% at 50% 105%, rgba(201,168,76,0.20), transparent 70%)," +
                        "radial-gradient(50% 70% at 88% 100%, rgba(0,56,255,0.22), transparent 70%)",
                }}
            />

            <div className="mx-auto max-w-[1304px]">
                <div className="grid grid-cols-3 gap-x-8 gap-y-10 max-sm:grid-cols-2 max-sm:gap-x-4">
                    <nav aria-label="Footer" className="max-sm:row-span-2">
                        <h4 className={LABEL}>Explore</h4>
                        <div className="flex flex-col gap-2.5">
                            {FOOTER_LINKS.map((link) => (
                                <RouteLink
                                    key={link.label}
                                    route={targetRoute(link.target)}
                                    onNavigate={() => goToTarget(link.target)}
                                    className={cn(LINK_BASE, COLUMN_LINK, LINK_IDLE)}
                                >
                                    {link.label}
                                </RouteLink>
                            ))}
                        </div>
                    </nav>

                    <div>
                        <h4 className={LABEL}>Shop</h4>
                        <div className="flex flex-col gap-2.5">
                            <RouteLink
                                route="about"
                                className={cn(LINK_BASE, COLUMN_LINK, route === "about" ? LINK_ACTIVE : LINK_IDLE)}
                            >
                                About Us
                            </RouteLink>
                            <ContactModal className={cn(LINK_BASE, COLUMN_LINK, LINK_IDLE)} />
                        </div>
                    </div>

                    <div>
                        <h4 className={LABEL}>Connect</h4>
                        <div className="flex flex-col gap-2.5">
                            {SOCIAL_LINKS.map((link) => (
                                <a
                                    key={link.label}
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={cn(LINK_BASE, COLUMN_LINK, LINK_IDLE)}
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                    </div>

                </div>

                <div className="mt-28 max-md:mt-16">
                    <FooterWordmark />
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <div className="flex flex-wrap gap-x-8 gap-y-2">
                        {LEGAL_LINKS.map((link) => (
                            <RouteLink
                                key={link.label}
                                route={link.route}
                                className={cn(LINK_BASE, LEGAL_LINK, link.route === route ? LINK_ACTIVE : LINK_IDLE)}
                            >
                                {link.label}
                            </RouteLink>
                        ))}
                    </div>
                    <p className="font-mono text-[13px] tracking-wide text-ff-beige/70">
                        © 2026 FreshFades · Developed by Centalis
                    </p>
                </div>
            </div>
        </footer>
    )
}
