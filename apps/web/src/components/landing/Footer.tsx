import { BRANCHES } from "@/constants/branches"
import { ContactModal } from "@/components/landing/ContactModal"
import { SocialLinks } from "@/components/landing/SocialLinks"
import { goToTarget, type NavTarget } from "@/components/landing/nav-targets"
import { navigate, useRoute, type Route } from "@/lib/router"
import { cn } from "@/lib/utils"
import freshFadesLogo from "@/assets/freshfades-logo.png"

const FOOTER_LINKS: { label: string; target: NavTarget }[] = [
    { label: "Experience", target: { section: "top" } },
    { label: "Services & Prices", target: { route: "services" } },
    { label: "Locations", target: { route: "locations" } },
    { label: "Gallery", target: { route: "gallery" } },
    { label: "AI Try-On", target: { section: "tryon" } },
    { label: "Shop", target: { route: "shop" } },
]

const LEGAL_LINKS: { label: string; route: Route }[] = [
    { label: "Privacy Policy", route: "privacy-policy" },
    { label: "Terms of Service", route: "terms" },
]

export function Footer() {
    const route = useRoute()

    return (
        <footer className="border-t-2 border-ff-ink bg-ff-ink px-12 pb-8 pt-14 max-md:px-6">
            <div className="mx-auto mb-12 grid max-w-[1100px] grid-cols-[repeat(auto-fit,minmax(180px,1fr))] items-stretch gap-6">
                <div className="flex flex-col">
                    <div
                        className="mb-3 flex cursor-pointer items-center gap-2.5 pl-1"
                        onClick={() => goToTarget({ section: "top" })}
                    >
                        <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-[34px] w-auto object-contain shrink-0" />
                        <div>
                            <span className="font-condensed text-base uppercase tracking-[0.06em] text-ff-beige">FRESHFADES</span>
                            <p className="mt-0.5 text-[9px] tracking-[2px] text-ff-beige/70">
                                <span className="font-serif italic tracking-widest text-ff-beige">Shaves</span>
                                <span className="text-ff-beige/70 mx-1">&</span>
                                <span className="font-serif italic tracking-widest text-ff-beige">Cuts</span>
                            </p>
                        </div>
                    </div>
                    <div className="box-border min-h-[200px] flex-1 rounded-none border border-ff-beige/15 p-6">
                        <p className="mb-2.5 font-condensed text-base uppercase leading-[1.1] tracking-[0.04em] text-ff-beige">
                            Crafting Confidence,<br />One Cut at a Time
                        </p>
                        <div className="flex flex-col gap-2">
                            <SocialLinks />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col">
                    <h4 className="mb-3 pl-1 font-condensed text-sm uppercase tracking-[0.12em] text-ff-beige">NAVIGATE</h4>
                    <div className="box-border min-h-[200px] flex-1 rounded-none border border-ff-beige/15 p-6">
                        <div className="flex flex-col gap-3">
                            {FOOTER_LINKS.map((link) => (
                                <button
                                    key={link.label}
                                    onClick={() => goToTarget(link.target)}
                                    className="relative cursor-pointer bg-transparent p-0 text-left text-sm text-ff-beige/70 transition-colors hover:text-ff-beige before:absolute before:-top-3 before:-bottom-3 before:inset-x-0 before:content-['']"
                                >
                                    {link.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col">
                    <h4 className="mb-3 pl-1 font-condensed text-sm uppercase tracking-[0.12em] text-ff-beige">OUR BRANCHES</h4>
                    <div className="box-border min-h-[200px] flex-1 rounded-none border border-ff-beige/15 p-6">
                        <div className="flex flex-col">
                            {BRANCHES.map((branch, index) => (
                                <div
                                    key={branch.id}
                                    className={index === 0 ? "" : "mt-3 border-t border-ff-beige/15 pt-3"}
                                >
                                    <p className="mb-[3px] text-[13px] font-medium text-ff-beige">{branch.name}</p>
                                    <p className="text-sm leading-[1.55] text-ff-beige/70">
                                        {branch.teaserAddress[0]}
                                        {branch.id === "mulanje" && <><br />{branch.teaserAddress[1]}</>}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col">
                    <h4 className="mb-3 pl-1 font-condensed text-sm uppercase tracking-[0.12em] text-ff-beige">SUPPORT</h4>
                    <div className="box-border min-h-[200px] flex-1 rounded-none border border-ff-beige/15 p-6">
                        <div className="flex flex-col gap-3">
                            {LEGAL_LINKS.map((link) => (
                                <button
                                    key={link.label}
                                    onClick={() => navigate(link.route)}
                                    className={cn(
                                        "relative cursor-pointer bg-transparent p-0 text-left text-sm transition-colors before:absolute before:-top-3 before:-bottom-3 before:inset-x-0 before:content-['']",
                                        link.route === route
                                            ? "text-ff-beige underline underline-offset-4"
                                            : "text-ff-beige/70 hover:text-ff-beige",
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
                                        ? "text-ff-beige underline underline-offset-4"
                                        : "text-ff-beige/70 hover:text-ff-beige",
                                )}
                            >
                                About Us
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-3 border-t border-ff-beige/15 pt-6">
                <p className="text-xs text-ff-beige/70">© 2026 FreshFades. All rights reserved.</p>
                <p className="text-xs text-ff-beige/70">Developed by Centalis Systems</p>
            </div>
        </footer>
    )
}
