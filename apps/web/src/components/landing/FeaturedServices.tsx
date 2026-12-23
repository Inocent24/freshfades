import { cn } from "@/lib/utils"
import { RouteLink } from "@/components/RouteLink"
import { Reveal } from "@/components/Reveal"
import clipperRed from "@/assets/tools/tool-clipper-red.webp"
import { ToolDecor } from "@/components/ToolDecor"

interface FeaturedService {
    name: string
    blurb: string
    price: string
}

const CARD_TONES = ["bg-ff-teal text-ff-ink", "bg-ff-teal-mid text-ff-ink", "bg-ff-ink text-ff-porcelain", "bg-ff-teal-light text-ff-ink"]

const FEATURED_SERVICES: FeaturedService[] = [
    {
        name: "Haircut & Shave",
        blurb: "A fade or cut, finished with a clean, close shave.",
        price: "MK10,000",
    },
    {
        name: "Magic Powder Shave",
        blurb: "A razor-free shave done with shaving powder instead of a blade.",
        price: "MK12,000",
    },
    {
        name: "Facial Steaming",
        blurb: "Warm steam that cleans and softens the skin on your face.",
        price: "MK15,000",
    },
    {
        name: "Hair Designs",
        blurb: "Lines, parts and patterns cut into your hair to your design.",
        price: "From MK10,000",
    },
]

export function FeaturedServices() {
    return (
        <section id="services" className="scroll-mt-[68px] bg-ff-paper px-12 py-24 max-md:px-6 lg:py-32">
            <div className="mx-auto max-w-[1304px]">
                <div className="relative mb-12 flex flex-wrap items-end justify-between gap-4">
                    <h2 className="font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-foreground max-md:whitespace-nowrap max-[359px]:text-[32px]">
                        <span>Services</span>{" "}<br className="max-md:hidden" />and prices
                    </h2>
                    <RouteLink
                        route="services"
                        className="cursor-pointer text-center rounded-[14px] bg-ff-cobalt px-6 py-3 min-h-[44px] font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-colors duration-150 hover:brightness-95"
                    >
                        VIEW FULL PRICE LIST
                    </RouteLink>
                    <ToolDecor src={clipperRed} width={201} height={600} className="right-2 bottom-full mb-3 h-[120px] rotate-[16deg] md:bottom-auto md:mb-0 md:right-[260px] md:-top-[70px] md:h-[190px] lg:right-[330px] lg:-top-[100px] lg:h-[270px] lg:rotate-[20deg]" />
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4 lg:grid-cols-4">
                    {FEATURED_SERVICES.map((service, index) => (
                        <Reveal key={service.name} index={index} className={cn("flex flex-col rounded-[20px] px-7 py-8", CARD_TONES[index % CARD_TONES.length])}>
                            <h3 className="mb-2 font-condensed text-2xl font-normal uppercase leading-[0.92]">{service.name}</h3>
                            <p className="mb-5 max-w-[60ch] text-base leading-[1.65]">{service.blurb}</p>
                            <p className="mt-auto font-condensed text-[32px] tabular-nums">{service.price}</p>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    )
}
