import freshFadesLogo from "@/assets/freshfades-logo.png"

/** Left panel: one solid Emerald Ink colour with the brand mark and the portal name. */
export function BrandPanel() {
    return (
        <div className="ff-side hidden w-[45%] flex-col justify-between overflow-hidden p-12 lg:flex">
            <div className="relative z-[1] flex items-center gap-3">
                <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-16 w-auto object-contain shrink-0" />
                <div>
                    <p className="font-display text-base font-bold tracking-[1px] text-foreground">FRESHFADES</p>
                    <p className="mt-0.5 text-[11px] text-foreground/40">
                        <span className="font-sans italic text-primary">Shaves</span>
                        <span className="text-foreground/40 mx-1">&</span>
                        <span className="font-sans italic text-primary">Cuts</span>
                    </p>
                </div>
            </div>

            <div className="relative z-[1]">
                <p className="whitespace-nowrap font-sans text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-foreground">
                    Management Portal
                </p>
            </div>

            <p className="relative z-[1] text-[11px] text-muted-foreground/70">© 2026 FreshFades · Developed by Centalis</p>
        </div>
    )
}
