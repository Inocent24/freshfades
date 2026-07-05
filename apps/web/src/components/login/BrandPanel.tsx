import { BRANCHES } from "@/constants/branches"

/** Dark left panel: brand mark, staff-portal pitch and branch list over a photo carousel. */
export function BrandPanel() {
    return (
        <div className="dark relative hidden w-[45%] flex-col justify-between overflow-hidden border-r border-white/5 bg-background p-12 text-foreground lg:flex">
            <div className="absolute inset-0 z-0">
                {BRANCHES.map((branch, index) => (
                    <div
                        key={branch.id}
                        className="absolute inset-0 animate-carousel bg-cover bg-center opacity-0"
                        style={{
                            backgroundImage: `url('${branch.image}')`,
                            animationDelay: `${index * -6}s`,
                        }}
                    />
                ))}
                <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/50 to-black/70" />
            </div>

            <div className="relative z-[1] flex items-center gap-3">
                <svg viewBox="0 0 56 68" className="h-11 w-9 shrink-0">
                    <path d="M28 3L53 12L53 40Q53 62 28 66Q3 62 3 40L3 12Z" fill="white" />
                    <circle cx="15" cy="16" r="5.5" fill="none" stroke="#910006" strokeWidth="2.2" />
                    <circle cx="21" cy="25" r="4.5" fill="none" stroke="#910006" strokeWidth="2.2" />
                    <line x1="15" y1="21" x2="21" y2="22" stroke="#910006" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="24" y1="28" x2="40" y2="47" stroke="#910006" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="41" cy="16" r="5.5" fill="none" stroke="#29ABE2" strokeWidth="2.2" />
                    <circle cx="35" cy="25" r="4.5" fill="none" stroke="#29ABE2" strokeWidth="2.2" />
                    <line x1="41" y1="21" x2="35" y2="22" stroke="#29ABE2" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="32" y1="28" x2="16" y2="47" stroke="#29ABE2" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="28" cy="37" r="2.5" fill="#777" stroke="white" strokeWidth=".5" />
                </svg>
                <div>
                    <p className="font-display text-base font-bold tracking-[1.5px] text-foreground">FRESHFADES</p>
                    <p className="mt-0.5 text-[9px] tracking-[2px] text-foreground/40">GROOMIQ PLATFORM</p>
                </div>
            </div>

            <div className="relative z-[1]">
                <div className="mb-7 h-0.5 w-8 bg-primary" />
                <h1 className="mb-4 font-display text-4xl font-bold leading-[1.2] text-foreground">
                    Staff<br />Portal
                </h1>
                <p className="max-w-[300px] text-sm leading-[1.7] text-foreground/60">
                    Manage appointments, staff, inventory and revenue across all Fresh Fades locations.
                </p>
                <div className="mt-10 flex flex-col gap-2.5">
                    {BRANCHES.map((branch) => (
                        <div key={branch.id} className="flex items-center gap-2.5">
                            <div className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                            <span className="text-xs text-foreground/50">
                                {branch.name.split(" – ")[0]} — {branch.teaserAddress[0]}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            <p className="relative z-[1] text-[10px] text-foreground/20">© 2025 Fresh Fades · GroomIQ</p>
        </div>
    )
}
