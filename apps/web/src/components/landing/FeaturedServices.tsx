import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { Reveal } from "@/components/Reveal"

interface FeaturedService {
    name: string
    blurb: string
    price: string
}

const CARD_TONES = ["bg-ff-yellow", "bg-ff-teal", "bg-ff-pink", "bg-ff-lime"]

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
        <section id="services" className="scroll-mt-[68px] bg-background px-12 py-24 max-md:px-6 lg:py-32">
            <div className="mx-auto max-w-[1304px]">
                <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
                    <h2 className="font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-foreground">
                        <span>Services</span><br />and prices
                    </h2>
                    <button
                        onClick={() => navigate("services")}
                        className="cursor-pointer rounded-none border-2 border-ff-ink bg-transparent px-6 py-3 min-h-[44px] font-condensed text-base uppercase tracking-[0.06em] text-ff-ink transition-colors duration-150 hover:bg-ff-ink hover:text-ff-beige"
                    >
                        VIEW FULL PRICE LIST
                    </button>
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-4 lg:grid-cols-5">
                    {FEATURED_SERVICES.map((service, index) => (
                        <Reveal key={service.name} index={index} className={cn("rounded-none px-7 py-8 text-ff-ink", CARD_TONES[index % CARD_TONES.length], index === 0 && "lg:col-span-2")}>
                            <h3 className="mb-2 font-condensed text-2xl font-normal uppercase leading-[0.92] text-ff-ink">{service.name}</h3>
                            <p className="mb-5 max-w-[60ch] text-base leading-[1.65] text-ff-ink">{service.blurb}</p>
                            <p className={cn("font-condensed text-[32px] tabular-nums text-ff-ink", index === 0 && "lg:text-[56px]")}>{service.price}</p>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    )
}
