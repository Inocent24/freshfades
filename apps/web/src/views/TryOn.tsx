import { useEffect, useRef, useState } from "react"
import type { DragEvent } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { StyleSelector } from "@/components/tryOn/StyleSelector"
import { TRY_ON_STYLES, type TryOnStyle } from "@/components/tryOn/styles"
import { TRYON_HANDOFF_KEY } from "@/components/landing/tryon-handoff"

const MAX_PHOTO_BYTES = 5 * 1024 * 1024

/** Reads (but doesn't clear) a photo + style handed off from the home page's "Try On A Style" teaser, if any. */
function readHandoff(): { photo: string; styleId: string } | null {
    const raw = sessionStorage.getItem(TRYON_HANDOFF_KEY)
    if (!raw) return null
    try {
        return JSON.parse(raw) as { photo: string; styleId: string }
    } catch {
        return null
    }
}

export default function TryOnPage() {
    // Read once, via lazy initial state, so the handoff seeds the very first
    // render instead of being applied a tick later from inside an effect.
    const [handoff] = useState(readHandoff)
    const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(handoff?.photo ?? null)
    const [selectedHairstyle, setSelectedHairstyle] = useState<TryOnStyle>(
        () => TRY_ON_STYLES.find((style) => style.id === handoff?.styleId) ?? TRY_ON_STYLES[0],
    )
    const [results, setResults] = useState<string[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (handoff) sessionStorage.removeItem(TRYON_HANDOFF_KEY)
    }, [handoff])

    const loadFile = (file: File | undefined | null) => {
        if (!file) return
        if (file.type !== "image/jpeg" && file.type !== "image/png") {
            setError("Please upload a JPG or PNG photo.")
            return
        }
        if (file.size > MAX_PHOTO_BYTES) {
            setError("Image too large (max 5 MB).")
            return
        }
        const reader = new FileReader()
        reader.onload = () => {
            setError(null)
            setUploadedPhoto(reader.result as string)
        }
        reader.readAsDataURL(file)
    }

    const handleDrop = (event: DragEvent) => {
        event.preventDefault()
        setDragOver(false)
        loadFile(event.dataTransfer.files[0])
    }

    const reset = () => {
        setUploadedPhoto(null)
        setResults([])
        setLoading(false)
        setError(null)
    }

    return (
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={false} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <section className="relative overflow-hidden bg-background px-[clamp(20px,5vw,48px)] pb-[104px] pt-24">
                        <div className="relative mx-auto max-w-[1100px]">
                            <div className="mb-14 text-center">
                                <div className="mb-[22px] inline-flex items-center gap-2 rounded-none bg-ff-yellow px-4 py-[7px]">
                                    <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-ff-ink" />
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ff-ink">VIRTUAL TRY-ON</span>
                                </div>
                                <h1 className="mb-4 font-condensed text-[clamp(44px,7vw,104px)] font-normal uppercase leading-[0.92] text-foreground">
                                    Try a Style On<br />Your Own Photo
                                </h1>
                                <p className="mx-auto max-w-[470px] text-[15px] leading-[1.75] text-muted-foreground">
                                    Upload a clear front-facing photo and preview a style instantly. Your photo never leaves your browser — nothing is uploaded anywhere.
                                </p>
                            </div>

                            {!uploadedPhoto && (
                                <label
                                    onDrop={handleDrop}
                                    onDragOver={(event) => { event.preventDefault(); setDragOver(true) }}
                                    onDragLeave={(event) => { event.preventDefault(); setDragOver(false) }}
                                    className={cn(
                                        "relative mx-auto flex aspect-[3/4] max-w-[420px] cursor-pointer flex-col items-center justify-center gap-3.5 overflow-hidden rounded-none transition-transform duration-[250ms]",
                                        dragOver
                                            ? "scale-[1.015] border-2 border-solid border-ff-ink bg-ff-yellow"
                                            : "border-2 border-dashed border-ff-ink/70 bg-card",
                                    )}
                                >
                                    <div className="pointer-events-none flex h-[54px] w-[54px] items-center justify-center rounded-none bg-ff-ink">
                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-ff-beige" />
                                        </svg>
                                    </div>
                                    <div className="pointer-events-none px-5 text-center">
                                        <p className="mb-1.5 font-condensed text-2xl uppercase leading-[0.92] text-foreground">
                                            {dragOver ? "Release to upload" : "Drop your photo here"}
                                        </p>
                                        <p className="text-xs text-muted-foreground">or click to browse</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="pointer-events-none relative z-10 min-h-[44px] cursor-pointer rounded-none bg-ff-ink px-6 py-[13px] font-condensed text-base uppercase tracking-[0.06em] text-ff-beige"
                                    >
                                        UPLOAD YOUR PHOTO
                                    </button>
                                    <p className="pointer-events-none text-[9px] tracking-[1.5px] text-muted-foreground">
                                        FRONT-FACING · JPG OR PNG · MAX 5MB
                                    </p>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png"
                                        onChange={(event) => loadFile(event.target.files?.[0])}
                                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                    />
                                    {error && <p className="pointer-events-none absolute bottom-3 px-5 text-center text-[11px] text-destructive">{error}</p>}
                                </label>
                            )}

                            {uploadedPhoto && (
                                <div className="flex flex-col gap-6 lg:flex-row">
                                    <div className="relative min-w-0 flex-1">
                                        <img src={uploadedPhoto} alt="Your upload" className="w-full rounded-none" />

                                        <div className="mt-5">
                                            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">RESULTS</p>
                                            {loading ? (
                                                <div className="flex items-center gap-2 rounded-none border-2 border-ff-ink bg-card px-5 py-8 text-center">
                                                    <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-ff-ink" />
                                                    <span className="text-[11px] tracking-[0.5px] text-foreground">Generating your preview…</span>
                                                </div>
                                            ) : results.length === 0 ? (
                                                <div className="rounded-none border-2 border-dashed border-ff-ink/70 bg-card px-5 py-8 text-center text-[13px] text-muted-foreground">
                                                    Pick a style and generate a preview.
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-2 gap-3">
                                                    {results.map((src, index) => (
                                                        <img key={index} src={src} alt={`Preview ${index + 1}`} className="w-full rounded-none" />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-5 lg:w-[300px]">
                                        <div>
                                            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">CHOOSE A STYLE</p>
                                            <StyleSelector selectedId={selectedHairstyle.id} onSelect={setSelectedHairstyle} />
                                        </div>
                                        <div className="flex flex-col gap-3">
                                            <button
                                                type="button"
                                                disabled
                                                className="min-h-[44px] cursor-not-allowed rounded-none bg-ff-ink p-[15px] font-condensed text-base uppercase tracking-[0.06em] text-ff-beige opacity-40"
                                            >
                                                GENERATE PREVIEW
                                            </button>
                                            <button
                                                type="button"
                                                onClick={reset}
                                                className="min-h-[44px] cursor-pointer rounded-none border-2 border-ff-ink bg-transparent px-[22px] py-[15px] font-condensed text-base uppercase tracking-[0.06em] text-ff-ink transition-transform duration-150 hover:-translate-y-0.5"
                                            >
                                                ↺ TRY ANOTHER PHOTO
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
