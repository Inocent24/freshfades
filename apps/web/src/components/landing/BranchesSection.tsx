import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { isOpenNow } from "@/lib/hours"
import { BRANCHES } from "@/constants/branches"
import { LOCATION_CARD_IMAGE } from "@/constants/images"
import { Reveal } from "@/components/Reveal"

export function BranchesSection() {
    return (
        <section id="branches" className="scroll-mt-[68px] bg-background px-12 py-24 max-md:px-6 lg:py-32">
            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">OUR BRANCHES</p>
                <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
                    <h2 className="font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-foreground">Find Us</h2>
                    <button
                        onClick={() => navigate("locations")}
                        className="cursor-pointer rounded-none border-2 border-ff-ink bg-transparent px-6 py-3 min-h-[44px] font-condensed text-base uppercase tracking-[0.06em] text-ff-ink transition-colors duration-150 hover:bg-ff-ink hover:text-ff-beige"
                    >
                        ALL LOCATIONS
                    </button>
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                    {BRANCHES.map((branch, index) => (
                        <Reveal key={branch.id} index={index} className="overflow-hidden rounded-none border-2 border-ff-ink bg-card transition-transform duration-200 hover:-translate-y-1">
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
                                <span
                                    className={cn(
                                        "absolute right-3 top-3 rounded-none px-[9px] py-1 text-[9px] font-bold tracking-[1px]",
                                        isOpenNow(branch.hours) ? "bg-ff-lime text-ff-ink" : "bg-ff-ink text-ff-beige",
                                    )}
                                >
                                    {isOpenNow(branch.hours) ? "OPEN NOW" : "CLOSED"}
                                </span>
                            </div>
                            <div className="px-6 pb-6 pt-[22px]">
                                <p className="mb-3 font-condensed text-2xl uppercase leading-[0.92] text-foreground">
                                    {branch.name}
                                </p>
                                <p className="mb-4 text-[13px] leading-relaxed text-muted-foreground">
                                    {branch.teaserAddress[0]}<br />{branch.teaserAddress[1]}
                                </p>
                                <button
                                    onClick={() => navigate("book")}
                                    className="min-h-[44px] w-full cursor-pointer rounded-none bg-ff-ink px-6 py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-beige transition-colors duration-150 hover:bg-ff-purple"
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
