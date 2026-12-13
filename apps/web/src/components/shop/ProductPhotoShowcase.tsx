import { useEffect, useState } from "react"
import { assetUrl } from "@/lib/api"
import { cn } from "@/lib/utils"
import { fetchServicePhotos, type ServicePhoto } from "@/lib/servicePhotos"
import { Reveal } from "@/components/Reveal"

/** Shared neutral placeholder shown behind every card while its image loads. */
const PLACEHOLDER_GRADIENT = "from-ff-ink/20 to-ff-ink/20"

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
                <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">FRESHFADES · PRODUCTS</p>
                <h2 className="mb-9 font-condensed text-[clamp(36px,6vw,84px)] uppercase leading-[0.92] text-foreground">
                    Products We Use & Sell
                </h2>

                <div className="mb-10 flex flex-wrap gap-2">
                    <button
                        onClick={() => setFilter("all")}
                        className={cn(
                            "min-h-[44px] cursor-pointer rounded-[14px] px-5 py-2 font-condensed text-base uppercase tracking-[0.06em]",
                            filter === "all"
                                ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                : "border-2 border-ff-ink/20 bg-card text-foreground hover:border-ff-ink",
                        )}
                    >
                        All
                    </button>
                    {serviceNames.map((name) => (
                        <button
                            key={name}
                            onClick={() => setFilter(name)}
                            className={cn(
                                "min-h-[44px] cursor-pointer rounded-[14px] px-5 py-2 font-condensed text-base uppercase tracking-[0.06em]",
                                filter === name
                                    ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                    : "border-2 border-ff-ink/20 bg-card text-foreground hover:border-ff-ink",
                            )}
                        >
                            {name}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-3 gap-2.5 max-md:grid-cols-1">
                    {filtered.map((photo, index) => (
                        <Reveal key={photo.id} index={index}>
                            <div className="relative h-[320px] overflow-hidden rounded-[20px]">
                                <div className={cn("absolute inset-0 bg-gradient-to-br", PLACEHOLDER_GRADIENT)} />
                                <div
                                    className="absolute inset-0 bg-cover bg-center"
                                    style={{ backgroundImage: `url('${assetUrl(photo.url)}')` }}
                                />
                                <div className="pointer-events-none absolute inset-0 bg-ff-ink/55" />
                                <div className="absolute inset-x-4 bottom-4">
                                    <span className="text-[11px] font-bold tracking-[2.5px] text-white">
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
