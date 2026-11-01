import { ContactModal } from "@/components/landing/ContactModal"
import { goToTarget, type NavTarget } from "@/components/landing/nav-targets"
import { navigate, useRoute, type Route } from "@/lib/router"
import { cn } from "@/lib/utils"

const FOOTER_LINKS: { label: string; target: NavTarget }[] = [
    { label: "Home", target: { section: "top" } },
    { label: "Services & Prices", target: { route: "services" } },
    { label: "Locations", target: { route: "locations" } },
    { label: "Gallery", target: { route: "gallery" } },
    { label: "Try a Style", target: { section: "tryon" } },
    { label: "Shop", target: { route: "shop" } },
]

const LEGAL_LINKS: { label: string; route: Route }[] = [
    { label: "Privacy Policy", route: "privacy-policy" },
    { label: "Terms of Service", route: "terms" },
]

export function Footer() {
    const route = useRoute()

    return (
        <footer className="border-t-4 border-ff-electric-violet bg-ff-ink px-12 pb-8 pt-14 max-md:px-6">
            <div className="mx-auto mb-12 grid max-w-[1304px] grid-cols-[repeat(auto-fit,minmax(180px,1fr))] items-stretch gap-6">
                <div className="flex flex-col">
                    <h4 className="mb-3 pl-1 font-condensed text-base text-ff-porcelain">Navigate</h4>
                    <div className="box-border min-h-[200px] flex-1 rounded-[20px] bg-ff-beige/[0.06] p-6">
                        <div className="flex flex-col gap-3">
                            {FOOTER_LINKS.map((link) => (
                                <button
                                    key={link.label}
                                    onClick={() => goToTarget(link.target)}
                                    className="relative cursor-pointer bg-transparent p-0 text-left text-sm text-ff-beige/80 transition-colors hover:text-ff-porcelain hover:underline hover:decoration-ff-electric-violet hover:underline-offset-4 before:absolute before:-top-3 before:-bottom-3 before:inset-x-0 before:content-['']"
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
                                    className={cn(
                                        "relative cursor-pointer bg-transparent p-0 text-left text-sm transition-colors before:absolute before:-top-3 before:-bottom-3 before:inset-x-0 before:content-['']",
                                        link.route === route
                                            ? "text-ff-beige underline decoration-ff-electric-violet underline-offset-4"
                                            : "text-ff-beige/80 hover:text-ff-porcelain hover:underline hover:decoration-ff-electric-violet hover:underline-offset-4",
                                    )}
                                >
                                    {link.label}
                                </button>
                            ))}
                            <ContactModal />
                            <button
                                onClick={() => navigate("about")}
                                className={cn(
                                    "relative cursor-pointer bg-transparent p-0 text-left text-sm transition-colors before:absolute before:-top-3 before:-bottom-3 before:inset-x-0 before:content-['']",
                                    route === "about"
                                        ? "text-ff-beige underline decoration-ff-electric-violet underline-offset-4"
                                        : "text-ff-beige/80 hover:text-ff-porcelain hover:underline hover:decoration-ff-electric-violet hover:underline-offset-4",
                                )}
                            >
                                About Us
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mx-auto flex max-w-[1304px] flex-wrap items-center justify-between gap-3 pt-6">
                <p className="text-[13px] text-ff-beige/75">© 2026 FreshFades. All rights reserved.</p>
                <p className="text-[13px] text-ff-beige/75">Developed by Centalis</p>
            </div>
        </footer>
    )
}
