import { useRef, useState } from "react"
import type { DragEvent } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { TRYON_HANDOFF_KEY } from "@/components/landing/tryon-handoff"
import hairstyle1 from "@/assets/hairstyles/hairstyle-1-mini-twists.webp"
import hairstyle2 from "@/assets/hairstyles/hairstyle-2-cornrows.webp"
import hairstyle3 from "@/assets/hairstyles/hairstyle-3-curly-fade.webp"
import hairstyle4 from "@/assets/hairstyles/hairstyle-4-low-tape.webp"
import hairstyle5 from "@/assets/hairstyles/hairstyle-5-high-top.webp"
import hairstyle6 from "@/assets/hairstyles/hairstyle-6-bald-beard.webp"

interface TryOnStyle {
    name: string
    tagline: string
    image: string
    /** Closest match among the real overlay styles rendered on #/try-on (fade | haircut | loc-retwist | beard-trim). */
    styleId: string
}

const TRY_STYLES: TryOnStyle[] = [
    { name: "Mini Twists Fade", tagline: "Defined twists + low fade", image: hairstyle1, styleId: "mini-twists" },
    { name: "Cornrows Fade", tagline: "Braided cornrows + razor fade", image: hairstyle2, styleId: "cornrows" },
    { name: "Curly Fade", tagline: "Natural curls + clean fade", image: hairstyle3, styleId: "curly-fade" },
    { name: "Low Tape Fade", tagline: "Clean low taper + sharp edge-up", image: hairstyle4, styleId: "low-tape" },
    { name: "High Top Taper", tagline: "High top + tapered sides", image: hairstyle5, styleId: "high-top" },
    { name: "Bald + Beard", tagline: "Clean shave + full thick beard", image: hairstyle6, styleId: "bald-beard" },
]

const MAX_PHOTO_BYTES = 10 * 1024 * 1024

const TRUST_ITEMS = [
    {
        label: "AI-generated previews for visualization only",
        icon: <path d="M12 3l2.1 5.4L20 9l-4.3 3.9L17 19l-5-3.2L7 19l1.3-6.1L4 9l5.9-.6L12 3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />,
    },
    {
        label: "Trusted by modern barbers & grooming studios",
        icon: <path d="M12 3l7 3v5c0 4.4-3 8.4-7 9.5C8 19.4 5 15.4 5 11V6l7-3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />,
    },
    {
        label: "Instant style simulation before your haircut",
        icon: <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />,
    },
]

export function TryOn() {
    const [photoSrc, setPhotoSrc] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const [selectedStyle, setSelectedStyle] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const loadFile = (file: File | undefined | null) => {
        if (!file || !file.type.startsWith("image/")) return
        if (file.size > MAX_PHOTO_BYTES) {
            setError("Image too large (max 10 MB).")
            return
        }
        const reader = new FileReader()
        reader.onload = () => {
            setPhotoSrc(reader.result as string)
            setError(null)
        }
        reader.readAsDataURL(file)
    }

    const handleDrop = (event: DragEvent) => {
        event.preventDefault()
        setDragOver(false)
        loadFile(event.dataTransfer.files[0])
    }

    const reset = () => {
        setPhotoSrc(null)
        setError(null)
        setSelectedStyle(null)
    }

    const goToRealTryOn = () => {
        if (!photoSrc) return
        const style = TRY_STYLES.find((candidate) => candidate.name === selectedStyle) ?? TRY_STYLES[0]
        sessionStorage.setItem(TRYON_HANDOFF_KEY, JSON.stringify({ photo: photoSrc, styleId: style.styleId }))
        navigate("try-on")
    }

    return (
        <section id="tryon" className="relative scroll-mt-[68px] overflow-hidden bg-background px-[clamp(20px,5vw,48px)] pb-[104px] pt-24">
            <div className="relative mx-auto max-w-[1100px]">
                <div className="mb-14 text-center">
                    <h2 className="mb-4 font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-foreground">
                        See It First.<br />Then Own The Look.
                    </h2>
                    <p className="mx-auto max-w-[60ch] text-base leading-[1.75] text-foreground">
                        Upload one clear front-facing photo. Our AI keeps your face exactly as it is — and previews all five signature styles.
                    </p>
                    <button
                        onClick={() => navigate("try-on")}
                        className="mt-7 min-h-[48px] cursor-pointer rounded-none bg-ff-orange px-10 py-4 font-condensed text-lg uppercase tracking-[0.06em] text-ff-ink transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-ff-yellow active:translate-y-0"
                    >
                        TRY ON A STYLE →
                    </button>
                </div>

                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
                    <div className="mx-auto flex max-w-[1060px] flex-wrap items-start gap-7">
                        <div className="min-w-[280px] max-w-[400px] flex-[1_1_280px]">
                            <p className="mb-3 text-base font-semibold text-foreground">Step 1: Upload your photo</p>

                            {photoSrc ? (
                                <div>
                                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-card">
                                        <div
                                            className="absolute inset-0 bg-cover bg-top"
                                            style={{ backgroundImage: `url("${photoSrc}")` }}
                                        />
                                        <div className="absolute left-3.5 top-3.5 h-5 w-5 border-l-2 border-t-2 border-ff-ink" />
                                        <div className="absolute right-3.5 top-3.5 h-5 w-5 border-r-2 border-t-2 border-ff-ink" />
                                        <div className="absolute bottom-3.5 left-3.5 h-5 w-5 border-b-2 border-l-2 border-ff-ink" />
                                        <div className="absolute bottom-3.5 right-3.5 h-5 w-5 border-b-2 border-r-2 border-ff-ink" />
                                        <button
                                            aria-label="Remove photo"
                                            onClick={reset}
                                            className="absolute right-11 top-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-ff-beige text-[15px] text-ff-ink"
                                        >
                                            ×
                                        </button>
                                    </div>
                                    <div className="mt-3 flex items-center gap-2">
                                        <span className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-ff-lime">
                                            <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                                                <path d="M2 6.5L4.8 9L10 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-ff-ink" />
                                            </svg>
                                        </span>
                                        <span className="text-sm text-foreground">Photo ready — AI can read your features</span>
                                    </div>
                                    <button
                                        onClick={goToRealTryOn}
                                        disabled={!selectedStyle}
                                        className={cn(
                                            "mt-3 min-h-[48px] w-full cursor-pointer rounded-none bg-ff-orange p-[15px] font-condensed text-lg uppercase tracking-[0.06em] text-ff-ink transition-colors duration-150 hover:bg-ff-yellow",
                                            !selectedStyle && "cursor-not-allowed opacity-50",
                                        )}
                                    >
                                        {selectedStyle ? "SEE YOUR PREVIEW →" : "PICK A STYLE BELOW"}
                                    </button>
                                    {error && <p className="mt-[9px] text-center text-sm text-destructive">{error}</p>}
                                </div>
                            ) : (
                                <label
                                    onDrop={handleDrop}
                                    onDragOver={(event) => { event.preventDefault(); setDragOver(true) }}
                                    onDragLeave={(event) => { event.preventDefault(); setDragOver(false) }}
                                    className={cn(
                                        "relative flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-3.5 overflow-hidden rounded-[14px] transition-all duration-[250ms]",
                                        dragOver
                                            ? "scale-[1.015] border-2 border-solid border-ff-ink bg-ff-orange/20"
                                            : "border-2 border-dashed border-ff-ink/40 bg-card",
                                    )}
                                >
                                    <div className="pointer-events-none flex h-[54px] w-[54px] items-center justify-center rounded-full bg-ff-orange">
                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-ff-ink" />
                                        </svg>
                                    </div>
                                    <div className="pointer-events-none px-5 text-center">
                                        <p className="mb-1.5 font-condensed text-lg uppercase text-foreground">
                                            {dragOver ? "Release to upload" : "Drop your photo here"}
                                        </p>
                                        <p className="text-sm text-muted-foreground">or click to browse</p>
                                    </div>
                                    <p className="pointer-events-none px-5 text-center text-[13px] text-muted-foreground">
                                        Front-facing · JPG, PNG or WEBP · max 10MB
                                    </p>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(event) => loadFile(event.target.files?.[0])}
                                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                    />
                                    {error && <p className="pointer-events-none text-sm text-destructive">{error}</p>}
                                </label>
                            )}
                        </div>

                        <div className="min-w-[300px] flex-[1.8_1_400px]">
                            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
                                <p className="text-base font-semibold text-foreground">Step 2: AI hairstyle samples</p>
                                <p className="text-[13px] text-muted-foreground">AI-generated samples — for visualization only</p>
                            </div>
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
                                {TRY_STYLES.map((style, index) => (
                                    <div
                                        key={style.name}
                                        className={cn(
                                            "group relative aspect-[3/4] w-full overflow-hidden rounded-xl border-2 bg-card transition-all duration-[250ms] hover:-translate-y-[5px]",
                                            selectedStyle === style.name ? "border-ff-ink" : "border-transparent hover:border-ff-ink/40",
                                        )}
                                    >
                                        <img
                                            src={style.image}
                                            alt={style.name}
                                            loading="lazy"
                                            className="absolute inset-0 h-full w-full object-cover object-top"
                                            style={{ imageRendering: "auto" }}
                                        />
                                        <div className="absolute inset-x-0 bottom-0 flex items-center gap-[9px] bg-ff-ink/55 p-[9px]">
                                            <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full bg-ff-beige text-[13px] font-bold text-ff-ink">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-semibold text-ff-beige">{style.name}</p>
                                                <p className="mt-px text-[13px] leading-[1.35] text-ff-beige">{style.tagline}</p>
                                            </div>
                                        </div>
                                        <div
                                            onClick={() => { setSelectedStyle(style.name); if (!photoSrc) fileInputRef.current?.click() }}
                                            className="absolute inset-0 flex cursor-pointer items-center justify-center bg-ff-ink/55 opacity-0 transition-opacity duration-[250ms] group-hover:opacity-100"
                                        >
                                            <span className="-translate-y-3.5 rounded-none bg-ff-orange px-4 py-2.5 font-condensed text-base uppercase tracking-[0.06em] text-ff-ink">
                                                TRY THIS STYLE →
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <p className="mt-3.5 max-w-[60ch] text-[13px] leading-[1.65] text-muted-foreground">
                                Fictional AI models shown for style reference. Your skin tone, face shape and facial hair stay exactly as they are — only the hairstyle changes.
                            </p>
                        </div>
                    </div>
                </motion.div>

                <div className="mt-14 flex flex-wrap items-center justify-center gap-x-10 gap-y-3.5 rounded-[14px] bg-card px-7 py-[18px]">
                    {TRUST_ITEMS.map((item) => (
                        <div key={item.label} className="flex items-center gap-x-10">
                            <div className="flex items-center gap-2.5">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="text-ff-ink">{item.icon}</svg>
                                <span className="text-sm text-foreground">{item.label}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
