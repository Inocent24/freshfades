import { useEffect, useRef, useState } from "react"
import type { DragEvent } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import hairstyle1 from "@/assets/hairstyles/hairstyle-1-mini-twists.png"
import hairstyle2 from "@/assets/hairstyles/hairstyle-2-cornrows.png"
import hairstyle3 from "@/assets/hairstyles/hairstyle-3-curly-fade.png"
import hairstyle4 from "@/assets/hairstyles/hairstyle-4-low-tape.png"
import hairstyle5 from "@/assets/hairstyles/hairstyle-5-high-top.png"
import hairstyle6 from "@/assets/hairstyles/hairstyle-6-bald-beard.png"

interface TryOnStyle {
    name: string
    tagline: string
    image: string
}

const TRY_STYLES: TryOnStyle[] = [
    { name: "Mini Twists Fade", tagline: "Defined twists + low fade", image: hairstyle1 },
    { name: "Cornrows Fade", tagline: "Braided cornrows + razor fade", image: hairstyle2 },
    { name: "Curly Fade", tagline: "Natural curls + clean fade", image: hairstyle3 },
    { name: "Low Tape Fade", tagline: "Clean low taper + sharp edge-up", image: hairstyle4 },
    { name: "High Top Taper", tagline: "High top + tapered sides", image: hairstyle5 },
    { name: "Bald + Beard", tagline: "Clean shave + full thick beard", image: hairstyle6 },
]

const MAX_PHOTO_BYTES = 10 * 1024 * 1024

const LOADING_STEPS = [
    "AI processing — analysing your facial features…",
    "Preparing your 5 style previews…",
]

type TryOnPhase = "upload" | "loading" | "coming-soon"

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
    const [phase, setPhase] = useState<TryOnPhase>("upload")
    const [photoSrc, setPhotoSrc] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [dragOver, setDragOver] = useState(false)
    const [selectedStyle, setSelectedStyle] = useState<string | null>(null)
    const [loadingStep, setLoadingStep] = useState(0)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Stubbed generation: walk the loading copy, then land on "coming soon".
    // The real Shaves & Cuts preview backend replaces this later.
    useEffect(() => {
        if (phase !== "loading") return
        const timers = [
            setTimeout(() => setLoadingStep(1), 1300),
            setTimeout(() => setPhase("coming-soon"), 2600),
        ]
        return () => timers.forEach(clearTimeout)
    }, [phase])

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
        setPhase("upload")
        setPhotoSrc(null)
        setError(null)
        setLoadingStep(0)
    }

    return (
        <section id="tryon" className="relative scroll-mt-[68px] overflow-hidden bg-neutral-950 px-[clamp(20px,5vw,48px)] pb-[104px] pt-24">
            <div className="pointer-events-none absolute -top-[140px] -right-[100px] h-[460px] w-[460px] bg-[radial-gradient(circle,rgba(201,168,76,.08)_0%,transparent_68%)]" />
            <div className="pointer-events-none absolute -bottom-[160px] -left-[120px] h-[520px] w-[520px] bg-[radial-gradient(circle,rgba(201,168,76,.05)_0%,transparent_68%)]" />

            <div className="relative mx-auto max-w-[1100px]">
                <div className="mb-14 text-center">
                    <div className="mb-[22px] inline-flex items-center gap-2 rounded-[20px] border border-primary/25 bg-primary/[0.08] px-4 py-[7px]">
                        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-primary" />
                        <span className="text-[10px] font-bold tracking-[3px] text-primary">
                            <span className="font-serif italic tracking-widest">Shaves</span>
                            <span className="text-foreground/40 mx-1">&</span>
                            <span className="font-serif italic tracking-widest">Cuts</span>
                            {" "}AI · VIRTUAL TRY-ON
                        </span>
                    </div>
                    <h2 className="mb-4 font-serif text-[clamp(30px,4.5vw,52px)] leading-[1.12] text-foreground">
                        <span className="text-primary">See It First.</span><br />Then Own The Look.
                    </h2>
                    <p className="mx-auto max-w-[470px] text-[15px] leading-[1.75] text-muted-foreground">
                        Upload one clear front-facing photo. Our AI keeps your face exactly as it is — and previews all five signature styles.
                    </p>
                    <button
                        onClick={() => navigate("try-on")}
                        className="mt-7 cursor-pointer rounded-[4px] bg-primary px-8 py-[15px] text-[11px] font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                    >
                        TRY ON A STYLE →
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    {phase === "upload" && (
                        <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                            <div className="mx-auto flex max-w-[1060px] flex-wrap items-start gap-7">
                                <div className="min-w-[280px] max-w-[400px] flex-[1_1_280px]">
                                    <p className="mb-3 text-[9px] font-bold tracking-[2.5px] text-primary">STEP 1 — UPLOAD YOUR PHOTO</p>

                                    {photoSrc ? (
                                        <div>
                                            <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/[0.08] bg-background">
                                                <div
                                                    className="absolute inset-0 bg-cover bg-top"
                                                    style={{ backgroundImage: `url("${photoSrc}")` }}
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent to-40%" />
                                                <div className="absolute left-3.5 top-3.5 h-5 w-5 border-l-2 border-t-2 border-primary" />
                                                <div className="absolute right-3.5 top-3.5 h-5 w-5 border-r-2 border-t-2 border-primary" />
                                                <div className="absolute bottom-3.5 left-3.5 h-5 w-5 border-b-2 border-l-2 border-primary" />
                                                <div className="absolute bottom-3.5 right-3.5 h-5 w-5 border-b-2 border-r-2 border-primary" />
                                                <button
                                                    aria-label="Remove photo"
                                                    onClick={reset}
                                                    className="absolute right-11 top-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/[0.18] bg-black/70 text-[15px] text-foreground"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                            <div className="mt-3 flex items-center gap-2">
                                                <span className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full border border-primary/50 bg-primary/15">
                                                    <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                                                        <path d="M2 6.5L4.8 9L10 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />
                                                    </svg>
                                                </span>
                                                <span className="text-[11px] tracking-[0.5px] text-primary">Photo ready — AI can read your features</span>
                                            </div>
                                            <motion.button
                                                onClick={() => setPhase("loading")}
                                                animate={{
                                                    boxShadow: [
                                                        "0 0 0 rgba(201,168,76,0)",
                                                        "0 0 26px rgba(201,168,76,.30)",
                                                        "0 0 0 rgba(201,168,76,0)",
                                                    ],
                                                }}
                                                transition={{ duration: 3, ease: "easeInOut", repeat: Infinity }}
                                                className="mt-3 w-full cursor-pointer rounded-[4px] bg-primary p-[15px] text-[11px] font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                                            >
                                                GENERATE 5 PREVIEWS →
                                            </motion.button>
                                            {error && <p className="mt-[9px] text-center text-[11px] text-destructive">{error}</p>}
                                        </div>
                                    ) : (
                                        <label
                                            onDrop={handleDrop}
                                            onDragOver={(event) => { event.preventDefault(); setDragOver(true) }}
                                            onDragLeave={(event) => { event.preventDefault(); setDragOver(false) }}
                                            className={cn(
                                                "relative flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-3.5 overflow-hidden rounded-[14px] backdrop-blur-lg transition-all duration-[250ms]",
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
                                            <p className="pointer-events-none text-[9px] tracking-[1.5px] text-muted-foreground/50">
                                                FRONT-FACING · JPG, PNG OR WEBP · MAX 10MB
                                            </p>
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                onChange={(event) => loadFile(event.target.files?.[0])}
                                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                            />
                                            {error && <p className="pointer-events-none text-[11px] text-destructive">{error}</p>}
                                        </label>
                                    )}
                                </div>

                                <div className="min-w-[300px] flex-[1.8_1_400px]">
                                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
                                        <p className="text-[9px] font-bold tracking-[2.5px] text-primary">STEP 2 — AI HAIRSTYLE SAMPLES</p>
                                        <p className="text-[10px] text-muted-foreground/60">AI-generated samples — for visualization only</p>
                                    </div>
                                    <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
                                        {TRY_STYLES.map((style, index) => (
                                            <div
                                                key={style.name}
                                                className={cn(
                                                    "group relative aspect-[3/4] w-full overflow-hidden rounded-xl border-2 bg-card shadow-[0_6px_24px_rgba(0,0,0,.35)] transition-all duration-[250ms] hover:-translate-y-[5px] hover:shadow-[0_18px_44px_rgba(0,0,0,.55),0_0_24px_rgba(201,168,76,.16)]",
                                                    selectedStyle === style.name ? "border-primary" : "border-white/[0.09] hover:border-primary/45",
                                                )}
                                            >
                                                <img
                                                    src={style.image}
                                                    alt={style.name}
                                                    className="absolute inset-0 h-full w-full object-cover object-top"
                                                    style={{ imageRendering: "auto" }}
                                                />
                                                <div
                                                    className="absolute inset-0"
                                                    style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 50%)" }}
                                                />
                                                <div className="absolute bottom-[7px] left-[7px] right-[7px] flex items-center gap-[9px]">
                                                    <span className="flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border border-primary bg-black/50 text-[10px] font-bold text-white">
                                                        {index + 1}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="overflow-hidden text-ellipsis whitespace-nowrap text-xs font-semibold text-white">{style.name}</p>
                                                        <p className="mt-px text-[9.5px] leading-[1.45] text-white/[0.58]">{style.tagline}</p>
                                                    </div>
                                                </div>
                                                <div
                                                    onClick={() => { setSelectedStyle(style.name); if (!photoSrc) fileInputRef.current?.click() }}
                                                    className="absolute inset-0 flex cursor-pointer items-center justify-center bg-gradient-to-t from-black/55 to-black/25 opacity-0 transition-opacity duration-[250ms] group-hover:opacity-100"
                                                >
                                                    <span className="-translate-y-3.5 rounded-[20px] border border-primary/55 bg-neutral-950/80 px-4 py-2.5 text-[10px] font-bold tracking-[1.8px] text-primary backdrop-blur-sm">
                                                        TRY THIS STYLE →
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="mt-3.5 text-[10px] leading-[1.65] text-muted-foreground/40">
                                        Fictional AI models shown for style reference. Your skin tone, face shape and facial hair stay exactly as they are — only the hairstyle changes.
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {phase === "loading" && (
                        <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                            <div className="flex min-h-[420px] flex-col items-center justify-center gap-7 px-6 py-12 text-center">
                                <div className="relative inline-flex">
                                    <div
                                        className="h-[108px] w-[108px] shrink-0 rounded-full border-2 border-primary/[0.18] bg-card bg-cover bg-top"
                                        style={photoSrc ? { backgroundImage: `url("${photoSrc}")` } : undefined}
                                    />
                                    <div className="absolute -inset-[7px] animate-spin rounded-full border-2 border-primary/10 border-t-primary [animation-duration:1.1s]" />
                                </div>
                                <div>
                                    <p className="mb-2 text-[15px] font-medium text-foreground">{LOADING_STEPS[loadingStep]}</p>
                                    <p className="text-[11px] leading-[1.7] text-muted-foreground/40">
                                        Powered by{" "}
                                        <span className="font-serif italic tracking-widest text-primary">Shaves</span>
                                        <span className="text-foreground/40 mx-1">&</span>
                                        <span className="font-serif italic tracking-widest text-primary">Cuts</span>
                                        {" "}AI · Usually takes 5–10 seconds
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {[0, 0.2, 0.4, 0.6, 0.8].map((delay) => (
                                        <div
                                            key={delay}
                                            className="h-[7px] w-[7px] animate-pulse-dot rounded-full bg-primary [animation-duration:1.4s]"
                                            style={{ animationDelay: `${delay}s` }}
                                        />
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {phase === "coming-soon" && (
                        <motion.div key="coming-soon" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                            <div className="mx-auto flex max-w-[480px] flex-col items-center gap-6 rounded-2xl border border-primary/20 bg-white/[0.025] px-8 py-14 text-center">
                                <div
                                    className="h-[72px] w-[72px] shrink-0 rounded-full border-2 border-primary/[0.32] bg-card bg-cover bg-top"
                                    style={photoSrc ? { backgroundImage: `url("${photoSrc}")` } : undefined}
                                />
                                <div className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-primary">
                                    <span className="text-base font-bold text-primary-foreground">✦</span>
                                </div>
                                <div>
                                    <h3 className="mb-2 font-serif text-2xl text-foreground">AI previews are coming soon</h3>
                                    <p className="max-w-[360px] text-sm leading-[1.7] text-muted-foreground">
                                        The{" "}
                                        <span className="font-serif italic tracking-widest text-primary">Shaves</span>
                                        <span className="text-foreground/40 mx-1">&</span>
                                        <span className="font-serif italic tracking-widest text-primary">Cuts</span>
                                        {" "}try-on engine isn't connected yet. Your photo stayed on your device — nothing was uploaded.
                                    </p>
                                </div>
                                <button
                                    onClick={reset}
                                    className="cursor-pointer rounded-[4px] border border-white/[0.12] bg-transparent px-[22px] py-[15px] text-[10px] tracking-[1.5px] text-muted-foreground hover:text-foreground"
                                >
                                    ↺ NEW PHOTO
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="mt-14 flex flex-wrap items-center justify-center gap-x-10 gap-y-3.5 rounded-[14px] border border-white/[0.07] bg-white/[0.025] px-7 py-[18px] shadow-[0_10px_34px_rgba(0,0,0,.3)] backdrop-blur-md">
                    {TRUST_ITEMS.map((item, index) => (
                        <div key={item.label} className="flex items-center gap-x-10">
                            {index > 0 && <div className="hidden h-4 w-px shrink-0 bg-white/10 sm:block" />}
                            <div className="flex items-center gap-2.5">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="text-primary">{item.icon}</svg>
                                <span className="text-[11px] tracking-[0.3px] text-muted-foreground">{item.label}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
