import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { isOpenNow } from "@/lib/hours"
import { BRANCHES } from "@/constants/branches"
import { LOCATION_CARD_IMAGE } from "@/constants/images"
import { Reveal } from "@/components/Reveal"

export function BranchesSection() {
    return (
        <section id="branches" className="scroll-mt-[68px] bg-background px-12 py-20 max-md:px-6">
            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3 text-[10px] font-semibold tracking-[3.5px] text-primary">OUR BRANCHES</p>
                <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
                    <h2 className="font-serif text-[clamp(28px,4vw,44px)] text-foreground">Find Us</h2>
                    <button
                        onClick={() => navigate("locations")}
                        className="cursor-pointer rounded-[4px] border border-primary/50 bg-transparent px-[22px] py-2.5 text-[11px] tracking-[2px] text-primary hover:brightness-110"
                    >
                        ALL LOCATIONS
                    </button>
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                    {BRANCHES.map((branch, index) => (
                        <Reveal key={branch.id} index={index} className="overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.03] transition-transform duration-200 hover:-translate-y-1">
                            <div className="relative h-[178px] overflow-hidden">
                                <div className={cn("absolute inset-0 bg-gradient-to-br", branch.imagePlaceholderClass)} />
                                <div
                                    className="ken-burns absolute bg-cover bg-center"
                                    style={{
                                        backgroundImage: `url('${LOCATION_CARD_IMAGE[branch.id]}')`,
                                        top: "-5%",
                                        left: "-5%",
                                        width: "110%",
                                        height: "110%",
                                    }}
                                />
                                <div className="absolute inset-0 bg-[rgba(0,0,0,0.55)]" />
                                <span
                                    className={cn(
                                        "absolute right-3 top-3 rounded-[3px] px-[9px] py-1 text-[9px] font-bold tracking-[1px] text-white",
                                        isOpenNow(branch.hours) ? "bg-green-500" : "bg-neutral-600",
                                    )}
                                >
                                    {isOpenNow(branch.hours) ? "OPEN NOW" : "CLOSED"}
                                </span>
                                <span className="absolute bottom-3.5 left-4 font-serif text-[17px] font-bold text-foreground">
                                    {branch.name}
                                </span>
                            </div>
                            <div className="px-6 pb-6 pt-[22px]">
                                <p className="mb-4 text-[13px] leading-relaxed text-muted-foreground">
                                    {branch.teaserAddress[0]}<br />{branch.teaserAddress[1]}
                                </p>
                                <button
                                    onClick={() => navigate("book")}
                                    className="w-full cursor-pointer rounded-[4px] border border-primary/50 bg-transparent p-2.5 text-[11px] tracking-[2px] text-primary hover:brightness-110"
                                >
                                    BOOK AT THIS LOCATION
                                </button>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    )
}
