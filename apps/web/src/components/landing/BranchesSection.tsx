import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { RouteLink } from "@/components/RouteLink"
import { isOpenNow } from "@/lib/hours"
import { BRANCHES } from "@/constants/branches"
import { LOCATION_CARD_IMAGE } from "@/constants/images"
import { Reveal } from "@/components/Reveal"
import kidsCarChair from "@/assets/tools/tool-kids-car-chair.webp"
import hand from "@/assets/tools/tool-hand-scissors.webp"
import { ToolDecor } from "@/components/ToolDecor"

export function BranchesSection() {
    return (
        <section id="branches" className="relative scroll-mt-[68px] bg-ff-beige px-12 py-24 max-md:px-6 lg:py-32">
            <ToolDecor src={hand} width={550} height={367} className="left-0 -top-16 h-[117px] lg:-top-24 lg:h-[166px]" />
            <div className="mx-auto max-w-[1304px]">
                <div className="relative mb-12 flex flex-wrap items-end justify-between gap-4">
                    <h2 className="font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-foreground">Find Us</h2>
                    <RouteLink
                        route="locations"
                        className="cursor-pointer text-center rounded-[14px] bg-ff-cobalt px-6 py-3 min-h-[44px] font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-colors duration-150 hover:brightness-95"
                    >
                        ALL LOCATIONS
                    </RouteLink>
                    <ToolDecor src={kidsCarChair} width={387} height={512} className="hidden lg:block right-[260px] -bottom-12 h-[240px]" />
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                    {BRANCHES.map((branch, index) => (
                        <Reveal key={branch.id} index={index} className="overflow-hidden rounded-[20px] border-2 border-ff-ink bg-card transition-transform duration-200 hover:-translate-y-1">
                            <div className="relative h-[178px] overflow-hidden">
                                <div className="absolute inset-0 bg-ff-ink/10" />
                                <img
                                    src={LOCATION_CARD_IMAGE[branch.id]}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                    width={853}
                                    height={640}
                                    className="ken-burns absolute max-w-none object-cover object-center"
                                    style={{
                                        top: "-5%",
                                        left: "-5%",
                                        width: "110%",
                                        height: "110%",
                                    }}
                                />
                                <span
                                    className={cn(
                                        "absolute right-3 top-3 rounded-full px-[9px] py-1 text-[13px] font-bold",
                                        isOpenNow(branch.hours) ? "bg-ff-teal-light text-ff-ink" : "bg-ff-ink text-ff-beige",
                                    )}
                                >
                                    {isOpenNow(branch.hours) ? "OPEN NOW" : "CLOSED"}
                                </span>
                            </div>
                            <div className="px-6 pb-6 pt-[22px] text-center">
                                <p className="mb-3 font-condensed text-2xl uppercase leading-[0.92] text-foreground">
                                    {branch.name}
                                </p>
                                <p className="mx-auto mb-4 max-w-[60ch] text-base leading-relaxed text-foreground">
                                    {branch.teaserAddress[0]}<br />{branch.teaserAddress[1]}
                                </p>
                                <button
                                    onClick={() => navigate("book", `branch=${branch.id}`)}
                                    className="mx-auto block w-fit min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-6 py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-colors duration-150 hover:brightness-95"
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
