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
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={false} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <section className="relative overflow-hidden bg-neutral-950 px-[clamp(20px,5vw,48px)] pb-[104px] pt-24">
                        <div className="pointer-events-none absolute -top-[140px] -right-[100px] h-[460px] w-[460px] bg-[radial-gradient(circle,rgba(201,168,76,.08)_0%,transparent_68%)]" />
                        <div className="pointer-events-none absolute -bottom-[160px] -left-[120px] h-[520px] w-[520px] bg-[radial-gradient(circle,rgba(201,168,76,.05)_0%,transparent_68%)]" />

                        <div className="relative mx-auto max-w-[1100px]">
                            <div className="mb-14 text-center">
                                <div className="mb-[22px] inline-flex items-center gap-2 rounded-[20px] border border-primary/25 bg-primary/[0.08] px-4 py-[7px]">
                                    <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-primary" />
                                    <span className="text-[10px] font-bold tracking-[3px] text-primary">VIRTUAL TRY-ON</span>
                                </div>
                                <h1 className="mb-4 font-serif text-[clamp(30px,4.5vw,52px)] leading-[1.12] text-foreground">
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
                                        "relative mx-auto flex aspect-[3/4] max-w-[420px] cursor-pointer flex-col items-center justify-center gap-3.5 overflow-hidden rounded-[14px] backdrop-blur-lg transition-all duration-[250ms]",
                                        dragOver
                                            ? "scale-[1.015] border-2 border-solid border-primary bg-primary/[0.08] shadow-[0_0_34px_rgba(201,168,76,.25),inset_0_0_30px_rgba(201,168,76,.06)]"
                                            : "border-2 border-dashed border-primary/[0.28] bg-white/[0.02] shadow-[0_8px_30px_rgba(0,0,0,.3)]",
                                    )}
                                >
                                    <div className="pointer-events-none flex h-[54px] w-[54px] items-center justify-center rounded-full border border-primary/[0.18] bg-primary/[0.07]">
                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />
                                        </svg>
                                    </div>
                                    <div className="pointer-events-none px-5 text-center">
                                        <p className="mb-1.5 font-serif text-[17px] text-foreground">
                                            {dragOver ? "Release to upload" : "Drop your photo here"}
                                        </p>
                                        <p className="text-xs text-muted-foreground">or click to browse</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="pointer-events-none relative z-10 cursor-pointer rounded-[4px] bg-primary px-6 py-[13px] text-[11px] font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                                    >
                                        UPLOAD YOUR PHOTO
                                    </button>
                                    <p className="pointer-events-none text-[9px] tracking-[1.5px] text-muted-foreground/50">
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
                                        <img src={uploadedPhoto} alt="Your upload" className="w-full rounded-[14px]" />

                                        <div className="mt-5">
                                            <p className="mb-3 text-[9px] font-bold tracking-[2.5px] text-primary">RESULTS</p>
                                            {loading ? (
                                                <div className="flex items-center gap-2 rounded-[14px] border border-primary/20 bg-white/[0.025] px-5 py-8 text-center">
                                                    <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-primary" />
                                                    <span className="text-[11px] tracking-[0.5px] text-primary">Generating your preview…</span>
                                                </div>
                                            ) : results.length === 0 ? (
                                                <div className="rounded-[14px] border border-dashed border-primary/20 bg-white/[0.02] px-5 py-8 text-center text-[13px] text-muted-foreground">
                                                    Pick a style and generate a preview.
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-2 gap-3">
                                                    {results.map((src, index) => (
                                                        <img key={index} src={src} alt={`Preview ${index + 1}`} className="w-full rounded-[10px]" />
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-5 lg:w-[300px]">
                                        <div>
                                            <p className="mb-3 text-[9px] font-bold tracking-[2.5px] text-primary">CHOOSE A STYLE</p>
                                            <StyleSelector selectedId={selectedHairstyle.id} onSelect={setSelectedHairstyle} />
                                        </div>
                                        <div className="flex flex-col gap-3">
                                            <button
                                                type="button"
                                                disabled
                                                className="cursor-not-allowed rounded-[4px] bg-primary p-[15px] text-[11px] font-bold tracking-[2px] text-primary-foreground opacity-50"
                                            >
                                                GENERATE PREVIEW
                                            </button>
                                            <button
                                                type="button"
                                                onClick={reset}
                                                className="cursor-pointer rounded-[4px] border border-white/[0.12] bg-transparent px-[22px] py-[15px] text-[10px] tracking-[1.5px] text-muted-foreground hover:text-foreground"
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
