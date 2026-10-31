// Placeholder hero content: the words and photos below stand in until real
// brand assets are ready. Swap them here (and only here) to change the hero panels.
import hairstyleLowTape from "@/assets/hairstyles/hairstyle-4-low-tape.webp"
import hairstyleCurlyFade from "@/assets/hairstyles/hairstyle-3-curly-fade.webp"
import heroChairs from "@/assets/landing/hero-1.jpg"

export type PanelTone = "orange" | "teal" | "yellow" | "pink" | "purple" | "lime" | "ink"

// AA pairing: ink text on orange/teal/yellow/pink/lime, beige text on purple/ink.
export const TONE_CLASS: Record<PanelTone, { bg: string; fg: string }> = {
    orange: { bg: "bg-ff-orange", fg: "text-ff-ink" },
    teal: { bg: "bg-ff-teal", fg: "text-ff-ink" },
    yellow: { bg: "bg-ff-yellow", fg: "text-ff-ink" },
    pink: { bg: "bg-ff-pink", fg: "text-ff-ink" },
    purple: { bg: "bg-ff-purple", fg: "text-ff-beige" },
    lime: { bg: "bg-ff-lime", fg: "text-ff-ink" },
    ink: { bg: "bg-ff-ink", fg: "text-ff-beige" },
}

export interface HeroPanel {
    id: string
    tone: PanelTone
    variant: "type" | "title" | "dark" | "photo"
    kicker?: string
    word?: string
    /** `focus` is a CSS object-position (default "50% 50%"); `zoom` crops in around it (default 1). */
    image?: { src: string; alt: string; focus?: string; zoom?: number }
}

// To show a real work photo on a panel, import the image and set `image: { src, alt }` on it;
// any panel with `image` renders as a photo, whatever its `variant`. Use `focus`/`zoom` to keep
// the haircut, not the background, filling the frame.
export const HERO_PANELS: HeroPanel[] = [
    { id: "fade", tone: "orange", variant: "type", word: "FADE" },
    {
        id: "photo-low-tape",
        tone: "lime",
        variant: "photo",
        image: { src: hairstyleLowTape, alt: "Low tape fade hairstyle", focus: "50% 35%", zoom: 1.25 },
    },
    { id: "sharp", tone: "yellow", variant: "title", word: "SHARP", kicker: "FreshFades · Shaves & Cuts" },
    { id: "fresh", tone: "ink", variant: "dark", word: "FRESH", kicker: "Mulanje · Salima" },
    { id: "shave", tone: "pink", variant: "type", word: "SHAVE" },
    {
        id: "photo-chairs",
        tone: "orange",
        variant: "photo",
        image: { src: heroChairs, alt: "FreshFades barber chairs and styling stations" },
    },
    { id: "mobile", tone: "teal", variant: "type", word: "MOBILE" },
    { id: "tryon", tone: "lime", variant: "type", word: "TRY-ON" },
    {
        id: "photo-curly",
        tone: "pink",
        variant: "photo",
        image: { src: hairstyleCurlyFade, alt: "Curly fade hairstyle", focus: "50% 35%", zoom: 1.25 },
    },
]

export const HERO_COPY = {
    headline: ["Sharp fades.", "Every time."],
    cta: "BOOK YOUR CHAIR",
}

export const HERO_TIMING = {
    holdMs: 1500,
    moveMs: 950,
    staggerMs: 70,
    // Spread so each side panel's word clears the panel in front of it (its projected width
    // at ~60–72° is about a third of a panel); fewer panels per side keep the cluster's width.
    sideAngleDeg: 66,
    breatheDeg: 6,
    breathePeriodMs: 7000,
    spineGap: 0.36,
    visibleRange: 1.8,
    spineGapNarrow: 0.36,
    visibleRangeNarrow: 2.0,
    fadeRange: 0.8,
}
