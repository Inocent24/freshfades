import { ContactModal } from "@/components/landing/ContactModal"
import { goToTarget, type NavTarget } from "@/components/landing/nav-targets"
import { BRANCHES } from "@/constants/branches"
import { SOCIAL_LINKS } from "@/constants/social"
import { navigate, useRoute, type Route } from "@/lib/router"
import { cn } from "@/lib/utils"
import { useEffect, useRef, useState } from "react"
import foam900 from "@/assets/footer/wordmark-foam-900.webp"
import foam1800 from "@/assets/footer/wordmark-foam-1800.webp"
import chrome900 from "@/assets/footer/wordmark-chrome-900.webp"
import chrome1800 from "@/assets/footer/wordmark-chrome-1800.webp"
import pole900 from "@/assets/footer/wordmark-pole-900.webp"
import pole1800 from "@/assets/footer/wordmark-pole-1800.webp"
import pomade900 from "@/assets/footer/wordmark-pomade-900.webp"
import pomade1800 from "@/assets/footer/wordmark-pomade-1800.webp"
import hair900 from "@/assets/footer/wordmark-hair-900.webp"
import hair1800 from "@/assets/footer/wordmark-hair-1800.webp"

// The footer's sign-off: FRESHFADES in shaving foam, clipper chrome, barber-pole stripes, pomade and fresh-cut
// hair, melting from one to the next. Same frame in every image, so the letters stay put while the material changes.
const WORDMARK_MATERIALS = [
    { small: foam900, large: foam1800 },
    { small: chrome900, large: chrome1800 },
    { small: pole900, large: pole1800 },
    { small: pomade900, large: pomade1800 },
    { small: hair900, large: hair1800 },
]

function FooterWordmark() {
    const ref = useRef<HTMLDivElement>(null)
    const [playing, setPlaying] = useState(false)

    // Only animate while the footer is on screen.
    useEffect(() => {
        const element = ref.current
        if (!element) return
        const observer = new IntersectionObserver(([entry]) => setPlaying(entry.isIntersecting))
        observer.observe(element)
        return () => observer.disconnect()
    }, [])

    return (
        <div
            ref={ref}
            role="img"
            aria-label="FreshFades"
            data-playing={playing || undefined}
            className="ff-wordmark relative aspect-[1800/340] w-full"
        >
            {WORDMARK_MATERIALS.map((material, index) => (
                <img
                    key={material.large}
                    src={material.small}
                    srcSet={`${material.small} 900w, ${material.large} 1800w`}
                    sizes="(min-width: 1400px) 1304px, 100vw"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{ animationDelay: `${index * 3 - 0.6}s` }}
                    className="ff-wordmark-layer absolute inset-0 h-full w-full"
                />
            ))}
        </div>
    )
}

const FOOTER_LINKS: { label: string; target: NavTarget }[] = [
    { label: "Home", target: { section: "top" } },
    { label: "Services & Prices", target: { route: "services" } },
    { label: "Locations", target: { route: "locations" } },
    { label: "Gallery", target: { route: "gallery" } },
    { label: "Try a Style", target: { section: "tryon" } },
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
                <div className="grid grid-cols-4 gap-x-8 gap-y-12 max-lg:grid-cols-2 max-sm:gap-x-4 max-sm:gap-y-10">
                    <nav aria-label="Footer" className="max-sm:row-span-2">
                        <h4 className={LABEL}>Explore</h4>
                        <div className="flex flex-col gap-2.5">
                            {FOOTER_LINKS.map((link) => (
                                <button
                                    key={link.label}
                                    onClick={() => goToTarget(link.target)}
                                    className={cn(LINK_BASE, COLUMN_LINK, LINK_IDLE)}
                                >
                                    {link.label}
                                </button>
                            ))}
                        </div>
                    </nav>

                    <div>
                        <h4 className={LABEL}>Shop</h4>
                        <div className="flex flex-col gap-2.5">
                            <button
                                onClick={() => navigate("about")}
                                className={cn(LINK_BASE, COLUMN_LINK, route === "about" ? LINK_ACTIVE : LINK_IDLE)}
                            >
                                About Us
                            </button>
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

                    <div className="max-sm:col-span-2">
                        <h4 className={LABEL}>Visit</h4>
                        <div className="flex flex-col gap-6">
                            {BRANCHES.map((branch) => (
                                <address key={branch.id} className="text-[15px] not-italic leading-relaxed text-ff-porcelain/85">
                                    <span className="block text-ff-porcelain">{branch.name}</span>
                                    {branch.teaserAddress.map((line) => (
                                        <span key={line} className="block text-ff-beige/70">
                                            {line}
                                        </span>
                                    ))}
                                </address>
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
                            <button
                                key={link.label}
                                onClick={() => navigate(link.route)}
                                className={cn(LINK_BASE, LEGAL_LINK, link.route === route ? LINK_ACTIVE : LINK_IDLE)}
                            >
                                {link.label}
                            </button>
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
