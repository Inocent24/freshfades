import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { GALLERY_FILTERS, type GalleryCategory } from "@/constants/gallery"
import { fetchGalleryPhotos, type GalleryPhoto } from "@/lib/gallery"
import { assetUrl, ApiRequestError } from "@/lib/api"
import { Reveal } from "@/components/Reveal"
import { useEscapeClose } from "@/lib/use-escape"

/** Shared neutral placeholder shown behind every card while its image loads — dynamic/uploaded photos have no per-photo curated gradient. */
const PLACEHOLDER_GRADIENT = "bg-ff-ink/10"

function categoryLabel(category: GalleryCategory): string {
    return (GALLERY_FILTERS.find((item) => item.value === category)?.label ?? category).toUpperCase()
}

function photoCaption(photo: GalleryPhoto): string {
    return photo.caption?.trim() || "FreshFades"
}

function Lightbox({ photo, onClose }: { photo: GalleryPhoto; onClose: () => void }) {
    useEscapeClose(onClose)
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-ff-ink/90 p-6"
        >
            <div className="relative max-h-[90vh] max-w-[90vw]">
                <div className="relative h-[min(600px,80vh)] w-[min(800px,90vw)] overflow-hidden rounded-[20px]">
                    <div className={cn("absolute inset-0 rounded-[20px]", PLACEHOLDER_GRADIENT)} />
                    {photo.category === "before-after" && photo.afterUrl ? (
                        <div className="absolute inset-0 flex overflow-hidden rounded-[20px]">
                            <div
                                className="relative h-full w-1/2 bg-contain bg-center bg-no-repeat"
                                style={{ backgroundImage: `url('${assetUrl(photo.url)}')` }}
                            >
                                <span className="absolute left-2 top-2 rounded-full bg-ff-ink/70 px-2 py-1 text-[12px] font-bold tracking-[1.5px] text-white">
                                    BEFORE
                                </span>
                            </div>
                            <div
                                className="relative h-full w-1/2 bg-contain bg-center bg-no-repeat"
                                style={{ backgroundImage: `url('${assetUrl(photo.afterUrl)}')` }}
                            >
                                <span className="absolute left-2 top-2 rounded-full bg-ff-ink/70 px-2 py-1 text-[12px] font-bold tracking-[1.5px] text-white">
                                    AFTER
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div
                            className="absolute inset-0 rounded-[20px] bg-contain bg-center bg-no-repeat"
                            style={{ backgroundImage: `url('${assetUrl(photo.url)}')` }}
                        />
                    )}
                </div>
                <div className="absolute inset-x-0 -bottom-10 text-center">
                    {!(photo.category === "before-after" && photo.afterUrl) && (
                        <span className="text-[12px] tracking-[2px] text-white/80">{categoryLabel(photo.category)}</span>
                    )}
                    <p className="mt-1 font-condensed text-lg uppercase leading-[0.92] text-white">{photoCaption(photo)}</p>
                </div>
            </div>
        </motion.div>
    )
}

export function GallerySection() {
    const [filter, setFilter] = useState<"all" | GalleryCategory>("all")
    const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null)
    const [photos, setPhotos] = useState<GalleryPhoto[]>([])
    const [loading, setLoading] = useState(true)
    const [actionError, setActionError] = useState<string | null>(null)

    const loadPhotos = () => {
        fetchGalleryPhotos()
            .then(setPhotos)
            .catch((err: unknown) => {
                setActionError(err instanceof ApiRequestError ? err.message : "Could not load the gallery.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        loadPhotos()
    }, [])

    const filtered = filter === "all" ? photos : photos.filter((photo) => photo.category === filter)

    return (
        <section className="bg-background px-12 pb-14 pt-[72px] max-md:px-6">
            <AnimatePresence>
                {lightbox && <Lightbox photo={lightbox} onClose={() => setLightbox(null)} />}
            </AnimatePresence>

            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">FRESHFADES · OUR WORK</p>
                <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
                    <h1 className="font-condensed text-[clamp(44px,7vw,104px)] font-normal uppercase leading-[0.92] text-foreground">Our Work</h1>
                    <p className="max-w-[340px] text-[15px] leading-[1.7] text-muted-foreground">
                        Every cut tells a story. Here are ours.
                    </p>
                </div>

                <div className="mb-10 flex flex-wrap gap-2">
                    {GALLERY_FILTERS.map((item) => (
                        <button
                            key={item.value}
                            onClick={() => setFilter(item.value)}
                            className={cn(
                                "min-h-[44px] cursor-pointer rounded-[14px] px-5 py-2 font-condensed text-sm uppercase tracking-[0.06em]",
                                filter === item.value
                                    ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                    : "border-2 border-ff-ink/20 bg-card text-foreground hover:border-ff-ink",
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {actionError && (
                    <div className="mb-6 flex items-center gap-2 rounded-[20px] border-2 border-destructive bg-card px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{actionError}</p>
                    </div>
                )}

                {loading ? (
                    <div className="mb-[60px] py-20 text-center text-sm text-muted-foreground">Loading gallery…</div>
                ) : filtered.length === 0 ? (
                    <div className="mb-[60px] py-20 text-center text-sm text-muted-foreground">
                        <p>No photos in this category yet.</p>
                        <button
                            onClick={() => navigate("book")}
                            className="mt-5 min-h-[44px] cursor-pointer rounded-[14px] border-none bg-ff-cobalt px-7 py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
                        >
                            Book your chair
                        </button>
                    </div>
                ) : (
                    <div className="mb-[60px] grid grid-cols-3 gap-2.5 max-md:grid-cols-1">
                        {filtered.map((photo, index) => (
                            <Reveal key={photo.id} index={index}>
                                <div
                                    onClick={() => setLightbox(photo)}
                                    className="group relative h-[320px] cursor-pointer overflow-hidden rounded-[20px] transition-transform duration-[250ms] hover:-translate-y-1"
                                >
                                    <div className={cn("absolute inset-0", PLACEHOLDER_GRADIENT)} />
                                    {photo.category === "before-after" && photo.afterUrl ? (
                                        <div className="absolute inset-0 flex">
                                            <div
                                                className="relative h-full w-1/2 bg-cover bg-center"
                                                style={{ backgroundImage: `url('${assetUrl(photo.url)}')` }}
                                            >
                                                <span className="absolute left-2 top-2 rounded-full bg-ff-ink/70 px-2 py-1 text-[12px] font-bold tracking-[1.5px] text-white">
                                                    BEFORE
                                                </span>
                                            </div>
                                            <div
                                                className="relative h-full w-1/2 bg-cover bg-center"
                                                style={{ backgroundImage: `url('${assetUrl(photo.afterUrl)}')` }}
                                            >
                                                <span className="absolute left-2 top-2 rounded-full bg-ff-ink/70 px-2 py-1 text-[12px] font-bold tracking-[1.5px] text-white">
                                                    AFTER
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div
                                            className="absolute inset-0 bg-cover bg-center"
                                            style={{ backgroundImage: `url('${assetUrl(photo.url)}')` }}
                                        />
                                    )}
                                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[45%] bg-ff-ink/55" />
                                    <div className="absolute inset-x-4 bottom-4">
                                        {!(photo.category === "before-after" && photo.afterUrl) && (
                                            <span className="text-[12px] font-bold tracking-[2.5px] text-white">
                                                {categoryLabel(photo.category)}
                                            </span>
                                        )}
                                        <p className="mt-[3px] font-condensed text-[17px] uppercase leading-[0.92] text-white">{photoCaption(photo)}</p>
                                    </div>
                                    <div className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-[10px] border border-white/30 bg-ff-ink/60">
                                        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="none">
                                            <path d="M1 1h8M5 1v8" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                                        </svg>
                                    </div>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                )}
            </div>
        </section>
    )
}
