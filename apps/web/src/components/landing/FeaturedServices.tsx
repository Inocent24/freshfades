import { navigate } from "@/lib/router"

interface FeaturedService {
    name: string
    blurb: string
    price: string
}

const FEATURED_SERVICES: FeaturedService[] = [
    {
        name: "Haircut & Shave",
        blurb: "Our signature service. Sharp fade with a clean, close shave.",
        price: "MK10,000",
    },
    {
        name: "Magic Powder Shave",
        blurb: "Ultra-smooth finish with a premium powder formula.",
        price: "MK12,000",
    },
    {
        name: "Facial Steaming",
        blurb: "Open pores with a therapeutic steam treatment.",
        price: "MK15,000",
    },
    {
        name: "Hair Designs",
        blurb: "Custom artistic patterns by our master barbers.",
        price: "From MK10,000",
    },
]

export function FeaturedServices() {
    return (
        <section id="services" className="scroll-mt-[68px] bg-card px-12 py-20 max-md:px-6">
            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3 text-[10px] font-semibold tracking-[3.5px] text-primary">IN-SHOP SERVICES</p>
                <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
                    <h2 className="font-serif text-[clamp(28px,4vw,44px)] leading-[1.15] text-foreground">
                        Precision Cuts.<br />Premium Experience.
                    </h2>
                    <button
                        onClick={() => navigate("services")}
                        className="cursor-pointer rounded-[4px] border border-primary/50 bg-transparent px-[22px] py-2.5 text-[11px] tracking-[2px] text-primary hover:brightness-110"
                    >
                        VIEW FULL PRICE LIST
                    </button>
                </div>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-px overflow-hidden rounded-xl bg-white/5">
                    {FEATURED_SERVICES.map((service) => (
                        <div key={service.name} className="group border border-transparent bg-card px-7 py-8 transition-all duration-300 ease-in-out hover:border-primary hover:bg-primary/[0.06]">
                            <div className="mb-5 h-0.5 w-8 rounded-[1px] bg-primary" />
                            <h3 className="mb-2 font-serif text-xl text-foreground transition-colors duration-300 group-hover:text-primary">{service.name}</h3>
                            <p className="mb-5 text-[13px] leading-[1.65] text-muted-foreground/60">{service.blurb}</p>
                            <p className="text-[22px] font-semibold tabular-nums text-primary">{service.price}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
