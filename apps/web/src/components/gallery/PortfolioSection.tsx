import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { GALLERY_FILTERS, type GalleryCategory } from "@/constants/gallery"
import { deleteGalleryPhoto, fetchGalleryPhotos, type GalleryPhoto } from "@/lib/gallery"
import { ApiRequestError } from "@/lib/api"
import { Reveal } from "@/components/Reveal"
import { UploadPhotoModal } from "@/components/gallery/UploadPhotoModal"

/** Shared neutral placeholder shown behind every card while its image loads — dynamic/uploaded photos have no per-photo curated gradient. */
const PLACEHOLDER_GRADIENT = "from-neutral-900 via-neutral-950 to-black"

function categoryLabel(category: GalleryCategory): string {
    return (GALLERY_FILTERS.find((item) => item.value === category)?.label ?? category).toUpperCase()
}

function photoCaption(photo: GalleryPhoto): string {
    return photo.caption?.trim() || "FreshFades"
}

function Lightbox({ photo, onClose }: { photo: GalleryPhoto; onClose: () => void }) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/[0.92] p-6"
        >
            <div className="relative max-h-[90vh] max-w-[90vw]">
                <div className="relative h-[min(600px,80vh)] w-[min(800px,90vw)] rounded-[10px]">
                    <div className={cn("absolute inset-0 rounded-[10px] bg-gradient-to-br", PLACEHOLDER_GRADIENT)} />
                    <div
                        className="absolute inset-0 rounded-[10px] bg-contain bg-center bg-no-repeat"
                        style={{ backgroundImage: `url('${photo.url}')` }}
                    />
                </div>
                <div className="absolute inset-x-0 -bottom-10 text-center">
                    <span className="text-[11px] tracking-[2px] text-primary/80">{categoryLabel(photo.category)}</span>
                    <p className="mt-1 font-serif text-lg text-foreground">{photoCaption(photo)}</p>
                </div>
                <button
                    aria-label="Close"
                    onClick={onClose}
                    className="absolute -right-4 -top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground"
                >
                    ×
                </button>
            </div>
        </motion.div>
    )
}

export function PortfolioSection() {
    const role = localStorage.getItem("ff_role")
    const branchId = localStorage.getItem("ff_branch")
    const canUpload = role === "OWNER" || role === "MANAGER"

    const [filter, setFilter] = useState<"all" | GalleryCategory>("all")
    const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null)
    const [photos, setPhotos] = useState<GalleryPhoto[]>([])
    const [loading, setLoading] = useState(true)
    const [uploadModalOpen, setUploadModalOpen] = useState(false)
    const [deletingId, setDeletingId] = useState<number | null>(null)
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

    const canDelete = (photo: GalleryPhoto) => {
        if (role === "OWNER") return true
        if (role === "MANAGER") return photo.branchId === branchId
        return false
    }

    const handleDelete = async (photo: GalleryPhoto) => {
        if (deletingId !== null) return
        setDeletingId(photo.id)
        setActionError(null)
        try {
            await deleteGalleryPhoto(photo.id)
            loadPhotos()
        } catch (err) {
            setActionError(err instanceof ApiRequestError ? err.message : "Could not delete the photo.")
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <section className="bg-background px-12 pb-14 pt-[72px] max-md:px-6">
            <AnimatePresence>
                {lightbox && <Lightbox photo={lightbox} onClose={() => setLightbox(null)} />}
                {uploadModalOpen && (
                    <UploadPhotoModal
                        onClose={() => setUploadModalOpen(false)}
                        onUploaded={() => loadPhotos()}
                    />
                )}
            </AnimatePresence>

            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3.5 text-[10px] font-semibold tracking-[3.5px] text-primary">FRESHFADES · OUR WORK</p>
                <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
                    <h1 className="font-serif text-[clamp(34px,5vw,58px)] leading-[1.1] text-foreground">The Portfolio</h1>
                    <div className="flex flex-wrap items-end gap-4">
                        <p className="max-w-[340px] text-[15px] leading-[1.7] text-muted-foreground">
                            Real cuts. Real clients. Every style delivered with precision.
                        </p>
                        {canUpload && (
                            <button
                                onClick={() => setUploadModalOpen(true)}
                                className="shrink-0 cursor-pointer rounded-full bg-primary px-7 py-3.5 font-sans text-xs font-bold tracking-[1.5px] text-primary-foreground hover:brightness-110 active:brightness-90"
                            >
                                UPLOAD PHOTO
                            </button>
                        )}
                    </div>
                </div>

                <div className="mb-10 flex flex-wrap gap-2">
                    {GALLERY_FILTERS.map((item) => (
                        <button
                            key={item.value}
                            onClick={() => setFilter(item.value)}
                            className={cn(
                                "cursor-pointer rounded-[20px] px-5 py-2 font-sans text-[11px]",
                                filter === item.value
                                    ? "border-none bg-primary font-bold tracking-[0.5px] text-primary-foreground"
                                    : "border border-white/[0.12] bg-white/[0.06] text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                {actionError && (
                    <div className="mb-6 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{actionError}</p>
                    </div>
                )}

                {loading ? (
                    <div className="mb-[60px] py-20 text-center text-sm text-muted-foreground">Loading gallery…</div>
                ) : filtered.length === 0 ? (
                    <div className="mb-[60px] py-20 text-center text-sm text-muted-foreground">
                        No photos in this category yet.
                    </div>
                ) : (
                    <div className="mb-[60px] grid grid-cols-3 gap-2.5 max-md:grid-cols-1">
                        {filtered.map((photo, index) => (
                            <Reveal key={photo.id} index={index}>
                                <div
                                    onClick={() => setLightbox(photo)}
                                    className="group relative h-[320px] cursor-pointer overflow-hidden rounded-[10px] transition-all duration-[250ms] hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
                                >
                                    <div className={cn("absolute inset-0 bg-gradient-to-br", PLACEHOLDER_GRADIENT)} />
                                    <div
                                        className="absolute inset-0 bg-cover bg-center"
                                        style={{ backgroundImage: `url('${photo.url}')` }}
                                    />
                                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 to-transparent to-45%" />
                                    <div className="absolute inset-x-4 bottom-4">
                                        <span className="text-[8px] font-bold tracking-[2.5px] text-primary">
                                            {categoryLabel(photo.category)}
                                        </span>
                                        <p className="mt-[3px] font-serif text-[15px] text-foreground">{photoCaption(photo)}</p>
                                    </div>
                                    <div className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/40">
                                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                            <path d="M1 1h8M5 1v8" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                                        </svg>
                                    </div>
                                    {canDelete(photo) && (
                                        <button
                                            title="Delete photo"
                                            aria-label="Delete photo"
                                            disabled={deletingId === photo.id}
                                            onClick={(event) => {
                                                event.stopPropagation()
                                                void handleDelete(photo)
                                            }}
                                            className={cn(
                                                "absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/40 text-xs font-bold leading-none text-white/80 transition-colors hover:border-destructive/60 hover:bg-destructive/40 hover:text-white",
                                                deletingId === photo.id && "cursor-not-allowed opacity-60",
                                            )}
                                        >
                                            {deletingId === photo.id ? "…" : "✕"}
                                        </button>
                                    )}
                                </div>
                            </Reveal>
                        ))}
                    </div>
                )}
            </div>
        </section>
    )
}
