import { useEffect, useState } from "react"
import { assetUrl } from "@/lib/api"
import { cn } from "@/lib/utils"
import { fetchServicePhotos, type ServicePhoto } from "@/lib/servicePhotos"
import { Reveal } from "@/components/Reveal"

/** Shared neutral placeholder shown behind every card while its image loads. */
const PLACEHOLDER_GRADIENT = "from-neutral-900 via-neutral-950 to-black"

export function ProductPhotoShowcase() {
    const [photos, setPhotos] = useState<ServicePhoto[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const [filter, setFilter] = useState("all")

    useEffect(() => {
        fetchServicePhotos()
            .then(setPhotos)
            .catch(() => setError(true))
            .finally(() => setLoading(false))
    }, [])

    if (loading || error || photos.length === 0) return null

    const serviceNames = Array.from(new Set(photos.map((photo) => photo.serviceName))).sort((a, b) =>
        a.localeCompare(b),
    )
    const filtered = filter === "all" ? photos : photos.filter((photo) => photo.serviceName === filter)

    return (
        <section className="bg-background px-12 pb-14 pt-[72px] max-md:px-6">
            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3.5 text-[10px] font-semibold tracking-[3.5px] text-primary">FRESHFADES · PRODUCTS</p>
                <h2 className="mb-9 font-serif text-[clamp(28px,4vw,44px)] leading-[1.15] text-foreground">
                    Products We Use & Sell
                </h2>

                <div className="mb-10 flex flex-wrap gap-2">
                    <button
                        onClick={() => setFilter("all")}
                        className={cn(
                            "cursor-pointer rounded-[20px] px-5 py-2 font-sans text-[11px]",
                            filter === "all"
                                ? "border-none bg-primary font-bold tracking-[0.5px] text-primary-foreground"
                                : "border border-white/[0.12] bg-white/[0.06] text-muted-foreground hover:text-foreground",
                        )}
                    >
                        All
                    </button>
                    {serviceNames.map((name) => (
                        <button
                            key={name}
                            onClick={() => setFilter(name)}
                            className={cn(
                                "cursor-pointer rounded-[20px] px-5 py-2 font-sans text-[11px]",
                                filter === name
                                    ? "border-none bg-primary font-bold tracking-[0.5px] text-primary-foreground"
                                    : "border border-white/[0.12] bg-white/[0.06] text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {name}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5 max-md:grid-cols-1">
                    {filtered.map((photo, index) => (
                        <Reveal key={photo.id} index={index}>
                            <div className="relative h-[320px] overflow-hidden rounded-[10px]">
                                <div className={cn("absolute inset-0 bg-gradient-to-br", PLACEHOLDER_GRADIENT)} />
                                <div
                                    className="absolute inset-0 bg-cover bg-center"
                                    style={{ backgroundImage: `url('${assetUrl(photo.url)}')` }}
                                />
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 to-transparent to-45%" />
                                <div className="absolute inset-x-4 bottom-4">
                                    <span className="text-[8px] font-bold tracking-[2.5px] text-primary">
                                        {photo.serviceName.toUpperCase()}
                                    </span>
                                </div>
                            </div>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    )
}
