import { useEffect, useState } from "react"
import { navigate, useHashQuery } from "@/lib/router"
import { IN_SHOP_SERVICES, OUTDOOR_SERVICES, type Service } from "@/constants/services"
import { fetchServices, formatServicePrice, isAddonName, stripAddonSuffix, type ApiService } from "@/lib/services"

function PriceRows({ services }: { services: Service[] }) {
    return (
        <div className="mb-10 overflow-hidden rounded-[20px] border-2 border-t-0 border-ff-ink bg-ff-paper px-[26px]">
            {services.map((service) => (
                <div
                    key={service.name}
                    className="flex items-center justify-between gap-5 border-b border-ff-ink/15 py-[15px] last:border-b-0"
                >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="text-sm font-medium tracking-[0.3px] text-foreground">{service.name}</span>
                        {service.addon && (
                            <span className="shrink-0 rounded-full border border-ff-ink/40 px-[7px] py-0.5 text-[11px] tracking-[0.8px] text-muted-foreground">
                                ADD-ON
                            </span>
                        )}
                    </div>
                    <span className="whitespace-nowrap font-condensed text-xl tabular-nums text-foreground">
                        {service.price}
                    </span>
                </div>
            ))}
        </div>
    )
}

function ApiPriceRows({ services }: { services: ApiService[] }) {
    return (
        <div className="mb-10 overflow-hidden rounded-[20px] border-2 border-t-0 border-ff-ink bg-ff-paper px-[26px]">
            {services.map((service) => (
                <div
                    key={service.id}
                    className="flex items-center justify-between gap-5 border-b border-ff-ink/15 py-[15px] last:border-b-0"
                >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center gap-2.5">
                            <span className="text-sm font-medium tracking-[0.3px] text-foreground">
                                {stripAddonSuffix(service.name)}
                            </span>
                            {isAddonName(service.name) && (
                                <span className="shrink-0 rounded-full border border-ff-ink/40 px-[7px] py-0.5 text-[11px] tracking-[0.8px] text-muted-foreground">
                                    ADD-ON
                                </span>
                            )}
                        </div>
                        {service.description && (
                            <span className="text-[11px] text-muted-foreground">{service.description}</span>
                        )}
                    </div>
                    <span className="whitespace-nowrap font-condensed text-xl tabular-nums text-foreground">
                        {formatServicePrice(service)}
                    </span>
                </div>
            ))}
        </div>
    )
}

export function PriceList() {
    // "#/services?view=mobile" shows only the outdoor/mobile section.
    const mobileOnly = useHashQuery().get("view") === "mobile"

    const [services, setServices] = useState<ApiService[] | null>(null)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        fetchServices()
            .then(setServices)
            .catch(() => setFailed(true))
    }, [])

    const inShop = services?.filter((s) => s.category === "in-shop") ?? null
    const outdoor = services?.filter((s) => s.category === "outdoor") ?? null

    return (
        <section className="bg-card px-12 py-16 max-md:px-6">
            <div className="mx-auto max-w-[900px]">
                {!mobileOnly && (
                    <>
                        <div className="rounded-[20px] bg-ff-ink px-[26px] py-3.5">
                            <h2 className="font-condensed text-lg font-normal uppercase tracking-[0.06em] text-ff-beige">
                                IN-SHOP SERVICES
                            </h2>
                        </div>
                        {failed ? (
                            <PriceRows services={IN_SHOP_SERVICES} />
                        ) : (
                            inShop && <ApiPriceRows services={inShop} />
                        )}
                    </>
                )}

                <div className="rounded-[20px] bg-ff-teal px-[26px] py-3.5">
                    <h2 className="font-condensed text-lg font-normal uppercase tracking-[0.06em] text-ff-ink">
                        OUTDOOR / MOBILE SERVICES{" "}
                        <span className="font-sans text-[13px] font-normal normal-case tracking-normal text-ff-ink">
                            (within 20km)
                        </span>
                    </h2>
                </div>
                {failed ? (
                    <PriceRows services={OUTDOOR_SERVICES} />
                ) : (
                    outdoor && <ApiPriceRows services={outdoor} />
                )}

                <button
                    onClick={() => navigate("book", "view=mobile")}
                    className="mx-auto block w-fit min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-6 py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-colors duration-150 hover:brightness-95"
                >
                    BOOK MOBILE SERVICE
                </button>

                {mobileOnly && (
                    <div className="mt-4 text-center">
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
