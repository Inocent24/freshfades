import { ContactModal } from "@/components/landing/ContactModal"
import { goToTarget, type NavTarget } from "@/components/landing/nav-targets"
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
            className="ff-wordmark relative mx-auto mb-10 aspect-[1800/340] w-full max-w-[1304px]"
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
    "relative -mx-2 -my-0.5 w-fit cursor-pointer rounded-[8px] bg-transparent px-2 py-0.5 text-left text-sm transition-colors duration-150 before:absolute before:-top-3 before:-bottom-3 before:inset-x-0 before:content-['']"
const LINK_IDLE =
    "text-ff-beige/80 hover:bg-ff-cobalt hover:text-ff-porcelain focus-visible:bg-ff-cobalt focus-visible:text-ff-porcelain"
const LINK_ACTIVE = "bg-ff-cobalt text-ff-porcelain"

const LEGAL_LINKS: { label: string; route: Route }[] = [
    { label: "Privacy Policy", route: "privacy-policy" },
    { label: "Terms of Service", route: "terms" },
]

export function Footer() {
    const route = useRoute()

    return (
        <footer className="bg-ff-obsidian px-12 pb-8 pt-14 max-md:px-6">
            <div className="mx-auto mb-12 grid max-w-[1304px] grid-cols-[repeat(auto-fit,minmax(180px,1fr))] items-stretch gap-6">
                <div className="flex flex-col">
                    <h4 className="mb-3 pl-1 font-condensed text-base text-ff-porcelain">Navigate</h4>
                    <div className="box-border min-h-[200px] flex-1 rounded-[20px] bg-ff-beige/[0.06] p-6">
                        <div className="flex flex-col gap-3">
                            {FOOTER_LINKS.map((link) => (
                                <button
                                    key={link.label}
                                    onClick={() => goToTarget(link.target)}
                                    className={cn(LINK_BASE, LINK_IDLE)}
                                >
                                    {link.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col">
                    <h4 className="mb-3 pl-1 font-condensed text-base text-ff-porcelain">Support</h4>
                    <div className="box-border min-h-[200px] flex-1 rounded-[20px] bg-ff-beige/[0.06] p-6">
                        <div className="flex flex-col gap-3">
                            {LEGAL_LINKS.map((link) => (
                                <button
                                    key={link.label}
                                    onClick={() => navigate(link.route)}
                                    className={cn(LINK_BASE, link.route === route ? LINK_ACTIVE : LINK_IDLE)}
                                >
                                    {link.label}
                                </button>
                            ))}
                            <ContactModal className={cn(LINK_BASE, LINK_IDLE)} />
                            <button
                                onClick={() => navigate("about")}
                                className={cn(LINK_BASE, route === "about" ? LINK_ACTIVE : LINK_IDLE)}
                            >
                                About Us
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col">
                    <h4 className="mb-3 pl-1 font-condensed text-base text-ff-porcelain">Follow Us</h4>
                    <div className="box-border min-h-[200px] flex-1 rounded-[20px] bg-ff-beige/[0.06] p-6">
                        <div className="flex flex-col gap-3">
                            {SOCIAL_LINKS.map((link) => (
                                <a
                                    key={link.label}
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={cn(LINK_BASE, LINK_IDLE)}
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <FooterWordmark />

            <div className="mx-auto flex max-w-[1304px] flex-wrap items-center justify-between gap-3 pt-6">
                <p className="text-[13px] text-ff-beige/75">© 2026 FreshFades. All rights reserved.</p>
                <p className="text-[13px] text-ff-beige/75">Developed by Centalis</p>
            </div>
        </footer>
    )
}
