import { useEffect, useState } from "react"
import { navigate, useRouteQuery } from "@/lib/router"
import { RouteLink } from "@/components/RouteLink"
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
                    <div className="flex min-w-0 flex-1 items-center gap-2.5 max-[359px]:flex-col max-[359px]:items-start max-[359px]:gap-1">
                        <span className="text-sm font-medium tracking-[0.3px] text-foreground">{service.name}</span>
                        {service.addon && (
                            <span className="shrink-0 rounded-full border border-ff-ink/40 px-[7px] py-0.5 text-[12px] tracking-[0.8px] text-muted-foreground">
                                ADD-ON
                            </span>
                        )}
                    </div>
                    <span className="whitespace-nowrap font-condensed text-xl tabular-nums text-foreground max-[359px]:max-w-24 max-[359px]:shrink-0 max-[359px]:whitespace-normal max-[359px]:text-right max-[359px]:leading-6">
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
                        <div className="flex items-center gap-2.5 max-[359px]:flex-col max-[359px]:items-start max-[359px]:gap-1">
                            <span className="text-sm font-medium tracking-[0.3px] text-foreground">
                                {stripAddonSuffix(service.name)}
                            </span>
                            {isAddonName(service.name) && (
                                <span className="shrink-0 rounded-full border border-ff-ink/40 px-[7px] py-0.5 text-[12px] tracking-[0.8px] text-muted-foreground">
                                    ADD-ON
                                </span>
                            )}
                        </div>
                        {service.description && (
                            <span className="text-[12px] text-muted-foreground">{service.description}</span>
                        )}
                    </div>
                    <span className="whitespace-nowrap font-condensed text-xl tabular-nums text-foreground max-[359px]:max-w-24 max-[359px]:shrink-0 max-[359px]:whitespace-normal max-[359px]:text-right max-[359px]:leading-6">
                        {formatServicePrice(service)}
                    </span>
                </div>
            ))}
        </div>
    )
}

const PLACEHOLDER_BAR = "absolute top-1/2 h-3 -translate-y-1/2 rounded bg-ff-ink/10 motion-safe:animate-pulse"

/** Holds the space of the live rows while they load. The built-in text only sizes each row and is never shown. */
/** The text a live row will carry, so its placeholder wraps the same way. */
function sizingText({ name, price, addon }: Service, outdoor: boolean) {
    if (name === "Travel Fees") return { name, price: "—", description: "Quoted based on distance", addon }
    return {
        name: outdoor ? `${name} (Mobile)` : name,
        price: price.replace(/^From /, ""),
        description: price.startsWith("From ") ? price : undefined,
        addon,
    }
}

function LoadingRows({ services, outdoor = false }: { services: Service[]; outdoor?: boolean }) {
    return (
        <div aria-hidden className="mb-10 overflow-hidden rounded-[20px] border-2 border-t-0 border-ff-ink bg-ff-paper px-[26px]">
            {services.map((service) => sizingText(service, outdoor)).map((service) => (
                <div
                    key={service.name}
                    className="flex items-center justify-between gap-5 border-b border-ff-ink/15 py-[15px] last:border-b-0"
                >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center gap-2.5 max-[359px]:flex-col max-[359px]:items-start max-[359px]:gap-1">
                            <span className="relative text-sm font-medium tracking-[0.3px]">
                                <span className="invisible">{service.name}</span>
                                <span className={`inset-x-0 ${PLACEHOLDER_BAR}`} />
                            </span>
                            {service.addon && (
                                <span className="invisible shrink-0 rounded-full border px-[7px] py-0.5 text-[12px] tracking-[0.8px]">
                                    ADD-ON
                                </span>
                            )}
                        </div>
                        {service.description && <span className="invisible text-[12px]">{service.description}</span>}
                    </div>
                    <span className="relative whitespace-nowrap font-condensed text-xl tabular-nums max-[359px]:max-w-24 max-[359px]:shrink-0 max-[359px]:whitespace-normal max-[359px]:text-right max-[359px]:leading-6">
                        <span className="invisible">{service.price}</span>
                        <span className={`right-0 w-full min-w-8 ${PLACEHOLDER_BAR}`} />
                    </span>
                </div>
            ))}
        </div>
    )
}

/** Sits over the heading bar so it never changes its height. */
function LoadingStatus({ className }: { className: string }) {
    return (
        <p
            role="status"
            className={`absolute font-sans leading-none ${className}`}
        >
            Loading prices…
        </p>
    )
}

export function PriceList() {
    // "/services?view=mobile" shows only the outdoor/mobile section.
    const mobileOnly = useRouteQuery().get("view") === "mobile"

    const [services, setServices] = useState<ApiService[] | null>(null)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        fetchServices()
            .then(setServices)
            .catch(() => setFailed(true))
    }, [])

    const inShop = services?.filter((s) => s.category === "in-shop") ?? null
    const outdoor = services?.filter((s) => s.category === "outdoor") ?? null

    const loading = services === null && !failed

    return (
        <section className="bg-card px-12 py-16 max-md:px-6">
            <div className="mx-auto max-w-[900px]">
                {!mobileOnly && (
                    <>
                        <div className="relative rounded-[20px] bg-ff-ink px-[26px] py-3.5">
                            <h2 className="font-condensed text-lg font-normal uppercase tracking-[0.06em] text-ff-beige">
                                IN-SHOP SERVICES
                            </h2>
                            {loading && <LoadingStatus className="right-4 top-1/2 -translate-y-1/2 text-xs text-ff-beige sm:right-[26px] sm:text-sm" />}
                        </div>
                        {failed ? (
                            <PriceRows services={IN_SHOP_SERVICES} />
                        ) : (
                            inShop ? <ApiPriceRows services={inShop} /> : <LoadingRows services={IN_SHOP_SERVICES} />
                        )}
                    </>
                )}

                <div className="relative rounded-[20px] bg-ff-teal px-[26px] py-3.5">
                    <h2 className="font-condensed text-lg font-normal uppercase tracking-[0.06em] text-ff-ink">
                        OUTDOOR / MOBILE SERVICES{" "}
                        <span className="font-sans text-[13px] font-normal normal-case tracking-normal text-ff-ink">
                            (within 20km)
                        </span>
                    </h2>
                    {loading && mobileOnly && <LoadingStatus className="bottom-4 right-4 text-xs text-ff-ink sm:bottom-auto sm:right-[26px] sm:top-1/2 sm:-translate-y-1/2 sm:text-sm" />}
                </div>
                {failed ? (
                    <PriceRows services={OUTDOOR_SERVICES} />
                ) : (
                    outdoor ? <ApiPriceRows services={outdoor} /> : <LoadingRows services={OUTDOOR_SERVICES} outdoor />
                )}

                <button
                    onClick={() => navigate("book", "view=mobile")}
                    className="mx-auto block w-fit min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-6 py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-colors duration-150 hover:brightness-95"
                >
                    BOOK MOBILE SERVICE
                </button>

                {mobileOnly && (
                    <div className="mt-4 text-center">
                        <RouteLink
                            route="services"
                            className="inline-block cursor-pointer bg-transparent text-[12px] font-semibold tracking-[2px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                        >
                            VIEW FULL PRICE LIST
                        </RouteLink>
                    </div>
                )}
            </div>
        </section>
    )
}
