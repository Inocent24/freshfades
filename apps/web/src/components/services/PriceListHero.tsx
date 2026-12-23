import clipperSilver from "@/assets/tools/tool-clipper-silver.webp"
import { ToolDecor } from "@/components/ToolDecor"

export function PriceListHero() {
    return (
        <section className="relative z-10 bg-background px-12 pb-14 pt-[72px] max-md:px-6">
            <div className="mx-auto max-w-[900px]">
                <p className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] text-muted-foreground max-[359px]:tracking-[0.12em]">FRESHFADES BARBERSHOP</p>
                <h1 className="font-condensed text-[clamp(44px,7vw,104px)] font-normal uppercase leading-[0.92] text-foreground">Price List</h1>
            </div>
            <ToolDecor src={clipperSilver} width={278} height={880} eager className="right-6 top-[7px] h-[190px] rotate-[14deg] xl:right-auto xl:left-[calc(50%+545px)] xl:top-[80px] xl:h-[300px] xl:-translate-x-1/2 min-[90rem]:left-[calc(50%+590px)] min-[90rem]:h-[440px]" />
        </section>
    )
}
