import { BRANCHES } from "@/constants/branches"
import { ContactModal } from "@/components/landing/ContactModal"
import { SocialLinks } from "@/components/landing/SocialLinks"
import { goToTarget, type NavTarget } from "@/components/landing/nav-targets"
import { navigate, type Route } from "@/lib/router"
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
    return (
        <footer className="border-t border-white/5 bg-neutral-950 px-12 pb-8 pt-14 max-md:px-6">
            <div className="mx-auto mb-12 grid max-w-[1100px] grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-10">
                <div>
                    <div
                        className="mb-[18px] flex cursor-pointer items-center gap-2.5"
                        onClick={() => goToTarget({ section: "top" })}
                    >
                        <img src={freshFadesLogo} alt="FreshFades" className="h-[34px] w-auto object-contain shrink-0" />
                        <span className="font-display text-sm font-bold tracking-[1px] text-foreground">FRESHFADES</span>
                    </div>
                    <p className="mb-2.5 font-serif text-[13px] italic leading-relaxed text-primary">
                        Crafting Confidence,<br />One Cut at a Time
                    </p>
                    <div className="mb-2.5 flex flex-col gap-2">
                        <SocialLinks />
                        <p className="text-[10px] tracking-[0.5px] text-muted-foreground/30">Premium grooming across Malawi.</p>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground/40">Terms and Conditions Apply.</p>
                </div>

                <div>
                    <h4 className="mb-[18px] text-[10px] font-semibold tracking-[2px] text-muted-foreground">NAVIGATE</h4>
                    <div className="flex flex-col gap-3">
                        {FOOTER_LINKS.map((link) => (
                            <button
                                key={link.label}
                                onClick={() => goToTarget(link.target)}
                                className="cursor-pointer bg-transparent p-0 text-left text-sm text-muted-foreground hover:text-foreground"
                            >
                                {link.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div>
                    <h4 className="mb-[18px] text-[10px] font-semibold tracking-[2px] text-muted-foreground">OUR BRANCHES</h4>
                    <div className="flex flex-col gap-4">
                        {BRANCHES.map((branch) => (
                            <div key={branch.id}>
                                <p className="mb-[3px] text-[13px] font-medium text-foreground">{branch.name}</p>
                                <p className="text-xs leading-[1.55] text-muted-foreground/40">
                                    {branch.teaserAddress[0]}
                                    {branch.id === "mulanje" && <><br />{branch.teaserAddress[1]}</>}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <h4 className="mb-[18px] text-[10px] font-semibold tracking-[2px] text-muted-foreground">LEGAL</h4>
                    <div className="flex flex-col gap-3">
                        {LEGAL_LINKS.map((link) => (
                            <button
                                key={link.label}
                                onClick={() => navigate(link.route)}
                                className="cursor-pointer bg-transparent p-0 text-left text-sm text-muted-foreground hover:text-foreground"
                            >
                                {link.label}
                            </button>
                        ))}
                        <ContactModal />
                    </div>
                </div>
            </div>

            <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-6">
                <p className="text-xs text-muted-foreground/40">© 2026 Fresh Fades v1.00</p>
                <p className="text-xs text-muted-foreground/40">Developed by Centalis Systems</p>
            </div>
        </footer>
    )
}
