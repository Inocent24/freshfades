import loginBg from "@/assets/login-bg.jpg"
import freshFadesLogo from "@/assets/freshfades-logo.png"

/** Dark left panel: brand mark, staff-portal pitch and branch list over a photo background. */
export function BrandPanel() {
    return (
        <div className="dark relative hidden w-[45%] flex-col justify-between overflow-hidden border-r border-white/5 bg-background p-12 text-foreground lg:flex">
            <div className="absolute inset-0 z-0 overflow-hidden">
                <div
                    className="ken-burns absolute bg-cover bg-center"
                    style={{
                        backgroundImage: `url('${loginBg}')`,
                        top: "-5%",
                        left: "-5%",
                        width: "110%",
                        height: "110%",
                    }}
                />
                <div className="absolute inset-0 bg-[rgba(0,0,0,0.65)]" />
            </div>

            <div className="relative z-[1] flex items-center gap-3">
                <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-16 w-auto object-contain shrink-0" />
                <div>
                    <p className="font-display text-base font-bold tracking-[1.5px] text-foreground">FRESHFADES</p>
                    <p className="mt-0.5 text-[9px] tracking-[2px] text-foreground/40">
                        <span className="font-serif italic tracking-widest text-primary">Shaves</span>
                        <span className="text-foreground/40 mx-1">&</span>
                        <span className="font-serif italic tracking-widest text-primary">Cuts</span>
                    </p>
                </div>
            </div>

            <div className="relative z-[1]">
                <div className="mb-7 h-0.5 w-8 bg-primary" />
                <h1 className="mb-4 font-serif text-4xl font-bold leading-[1.2] text-foreground">
                    Management<br />Portal
                </h1>
                <p className="max-w-[300px] text-sm leading-[1.7] text-foreground/60">
                    Manage appointments, staff, inventory and revenue across all Fresh Fades locations.
                </p>
            </div>

            <p className="relative z-[1] text-[10px] text-foreground/20">© 2026 FreshFades</p>
        </div>
    )
}
