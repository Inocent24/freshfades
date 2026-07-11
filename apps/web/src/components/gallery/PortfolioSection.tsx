import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { BRANCHES } from "@/constants/branches"
import { GALLERY_FILTERS, GALLERY_PHOTOS, type GalleryCategory, type GalleryPhoto } from "@/constants/gallery"
import { Reveal } from "@/components/Reveal"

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
                    <div className={cn("absolute inset-0 rounded-[10px] bg-gradient-to-br", photo.imagePlaceholderClass)} />
                    <div
                        className="absolute inset-0 rounded-[10px] bg-contain bg-center bg-no-repeat"
                        style={{ backgroundImage: `url('${photo.image}')` }}
                    />
                </div>
                <div className="absolute inset-x-0 -bottom-10 text-center">
                    <span className="text-[11px] tracking-[2px] text-primary/80">{photo.tag}</span>
                    <p className="mt-1 font-serif text-lg text-foreground">{photo.label}</p>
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

function OurSpaces() {
    return (
        <div className="border-t border-white/[0.08] pt-12">
            <p className="mb-6 text-[10px] font-semibold tracking-[3px] text-primary">OUR SPACES</p>
            <div className="grid grid-cols-3 gap-2.5 max-md:grid-cols-1">
                {BRANCHES.map((branch, index) => (
                    <div key={branch.id} className="relative h-[220px] overflow-hidden rounded-[10px]">
                        <div className={cn("absolute inset-0 bg-gradient-to-br", branch.imagePlaceholderClass)} />
                        <div
                            className="ken-burns absolute bg-cover bg-center"
                            style={{
                                backgroundImage: `url('${branch.image}')`,
                                top: "-5%",
                                left: "-5%",
                                width: "110%",
                                height: "110%",
                            }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent to-55%" />
                        <div className="absolute bottom-4 left-4">
                            <p className="mb-1 text-[9px] tracking-[2px] text-primary">
                                BRANCH {String(index + 1).padStart(2, "0")}
                            </p>
                            <p className="font-serif text-base font-bold text-foreground">{branch.name}</p>
                            <p className="mt-0.5 text-[11px] text-white/55">{branch.teaserAddress[0]}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function PortfolioSection() {
    const [filter, setFilter] = useState<"all" | GalleryCategory>("all")
    const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null)

    const photos = filter === "all" ? GALLERY_PHOTOS : GALLERY_PHOTOS.filter((photo) => photo.category === filter)

    return (
        <section className="bg-background px-12 pb-14 pt-[72px] max-md:px-6">
            <AnimatePresence>
                {lightbox && <Lightbox photo={lightbox} onClose={() => setLightbox(null)} />}
            </AnimatePresence>

            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3.5 text-[10px] font-semibold tracking-[3.5px] text-primary">FRESHFADES · OUR WORK</p>
                <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
                    <h1 className="font-serif text-[clamp(34px,5vw,58px)] leading-[1.1] text-foreground">The Portfolio</h1>
                    <p className="max-w-[340px] text-[15px] leading-[1.7] text-muted-foreground">
                        Real cuts. Real clients. Every style delivered with precision.
                    </p>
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

                <div className="mb-[60px] grid grid-cols-3 gap-2.5 max-md:grid-cols-1">
                    {photos.map((photo, index) => (
                        <Reveal key={photo.id} index={index} className={cn(photo.wide && "col-span-2 max-md:col-span-1")}>
                            <div
                                onClick={() => setLightbox(photo)}
                                className="group relative h-[320px] cursor-pointer overflow-hidden rounded-[10px] transition-all duration-[250ms] hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
                            >
                                <div className={cn("absolute inset-0 bg-gradient-to-br", photo.imagePlaceholderClass)} />
                                <div
                                    className="absolute inset-0 bg-cover"
                                    style={{ backgroundImage: `url('${photo.image}')`, backgroundPosition: photo.position }}
                                />
                                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 to-transparent to-45%" />
                                <div className="absolute inset-x-4 bottom-4">
                                    <span className="text-[8px] font-bold tracking-[2.5px] text-primary">{photo.tag}</span>
                                    <p className="mt-[3px] font-serif text-[15px] text-foreground">{photo.label}</p>
                                </div>
                                <div className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/40">
                                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                        <path d="M1 1h8M5 1v8" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
                                    </svg>
                                </div>
                            </div>
                        </Reveal>
                    ))}
                </div>

                <OurSpaces />
            </div>
        </section>
    )
}
