// Hero panel content: the words and the work photos (src/assets/hero). Swap them here
// (and only here) to change the hero panels.
import heroModernBarbershop from "@/assets/hero/hero-modern-barbershop.webp"
import heroBrightSmile from "@/assets/hero/hero-bright-smile.webp"
import heroProfile from "@/assets/hero/hero-profile.webp"
import heroDreadlocks from "@/assets/hero/hero-dreadlocks.webp"
import heroFadeCloseup from "@/assets/hero/hero-fade-closeup.webp"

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
    image?: { src: string; alt: string }
}

// To show a real work photo on a panel, import the image and set `image: { src, alt }` on it;
// any panel with `image` renders as a photo, whatever its `variant`.
export const HERO_PANELS: HeroPanel[] = [
    { id: "fade", tone: "orange", variant: "type", word: "FADE" },
    {
        id: "photo-modern-barbershop",
        tone: "ink",
        variant: "photo",
        image: { src: heroModernBarbershop, alt: "Fresh fade in a modern barbershop" },
    },
    { id: "sharp", tone: "yellow", variant: "title", word: "SHARP", kicker: "FreshFades · Shaves & Cuts" },
    {
        id: "photo-bright-smile",
        tone: "ink",
        variant: "photo",
        image: { src: heroBrightSmile, alt: "Client smiling with a fresh fade" },
    },
    { id: "fresh", tone: "ink", variant: "dark", word: "FRESH", kicker: "Mulanje · Salima" },
    {
        id: "photo-profile",
        tone: "ink",
        variant: "photo",
        image: { src: heroProfile, alt: "Side profile of a fresh fade haircut" },
    },
    { id: "shave", tone: "pink", variant: "type", word: "SHAVE" },
    {
        id: "photo-dreadlocks",
        tone: "ink",
        variant: "photo",
        image: { src: heroDreadlocks, alt: "Barbershop portrait of a client with dreadlocks" },
    },
    { id: "mobile", tone: "teal", variant: "type", word: "MOBILE" },
    {
        id: "photo-fade-closeup",
        tone: "ink",
        variant: "photo",
        image: { src: heroFadeCloseup, alt: "Close-up of a skin fade" },
    },
    { id: "tryon", tone: "lime", variant: "type", word: "TRY-ON" },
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
    visibleRange: 1.9,
    spineGapNarrow: 0.36,
    visibleRangeNarrow: 2.0,
    fadeRange: 0.8,
}
