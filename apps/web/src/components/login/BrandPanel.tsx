import freshFadesLogo from "@/assets/freshfades-logo.png"

/** Left panel: one solid Emerald Ink colour with the brand mark and staff-portal pitch. */
export function BrandPanel() {
    return (
        <div className="ff-side hidden w-[45%] flex-col justify-between overflow-hidden p-12 lg:flex">
            <div className="relative z-[1] flex items-center gap-3">
                <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-16 w-auto object-contain shrink-0" />
                <div>
                    <p className="font-display text-base font-bold tracking-[1.5px] text-foreground">FRESHFADES</p>
                    <p className="mt-0.5 text-[11px] tracking-[2px] text-foreground/40">
                        <span className="font-serif italic tracking-widest text-primary">Shaves</span>
                        <span className="text-foreground/40 mx-1">&</span>
                        <span className="font-serif italic tracking-widest text-primary">Cuts</span>
                    </p>
                </div>
            </div>

            <div className="relative z-[1]">
                <div className="mb-7 h-0.5 w-8 bg-primary" />
                <h1 className="mb-4 font-sans text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-foreground">
                    Management<br />Portal
                </h1>
                <p className="max-w-[300px] text-sm leading-[1.7] text-muted-foreground">
                    Manage appointments, staff, inventory and revenue across all Fresh Fades locations.
                </p>
            </div>

            <p className="relative z-[1] text-[11px] text-muted-foreground/70">© 2026 FreshFades</p>
        </div>
    )
}
