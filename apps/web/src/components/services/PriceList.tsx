import { navigate, useHashQuery } from "@/lib/router"
import { IN_SHOP_SERVICES, OUTDOOR_SERVICES, type Service } from "@/constants/services"

function PriceRows({ services }: { services: Service[] }) {
    return (
        <div className="mb-10 rounded-b-[10px] border border-t-0 border-white/5 bg-white/[0.025] px-[26px]">
            {services.map((service) => (
                <div
                    key={service.name}
                    className="flex items-center justify-between gap-5 border-b border-white/[0.045] py-[15px] last:border-b-0"
                >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="text-sm font-medium tracking-[0.3px] text-foreground">{service.name}</span>
                        {service.addon && (
                            <span className="shrink-0 rounded-[3px] border border-white/15 px-[7px] py-0.5 text-[9px] tracking-[0.8px] text-muted-foreground">
                                ADD-ON
                            </span>
                        )}
                    </div>
                    <span className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-primary">
                        {service.price}
                    </span>
                </div>
            ))}
        </div>
    )
}

export function PriceList() {
    // "#/services?view=mobile" (Barber-on-the-Go CTA) shows only the outdoor/mobile section.
    const mobileOnly = useHashQuery().get("view") === "mobile"

    return (
        <section className="bg-card px-12 py-16 max-md:px-6">
            <div className="mx-auto max-w-[900px]">
                {!mobileOnly && (
                    <>
                        <div className="rounded-t-md bg-primary px-[26px] py-3.5">
                            <h2 className="font-sans text-[13px] font-bold tracking-[2.5px] text-primary-foreground">
                                IN-SHOP SERVICES
                            </h2>
                        </div>
                        <PriceRows services={IN_SHOP_SERVICES} />
                    </>
                )}

                <div className="rounded-t-md border border-primary/25 bg-primary/10 px-[26px] py-3.5">
                    <h2 className="font-sans text-[13px] font-bold tracking-[2.5px] text-primary">
                        OUTDOOR / MOBILE SERVICES{" "}
                        <span className="text-[11px] font-normal tracking-normal text-muted-foreground/60">
                            — within 20km radius
                        </span>
                    </h2>
                </div>
                <PriceRows services={OUTDOOR_SERVICES} />

                {mobileOnly && (
                    <div className="text-center">
                        <button
                            onClick={() => navigate("services")}
                            className="cursor-pointer bg-transparent text-[11px] font-semibold tracking-[2px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                        >
                            VIEW FULL PRICE LIST
                        </button>
                    </div>
                )}
            </div>
        </section>
    )
}
