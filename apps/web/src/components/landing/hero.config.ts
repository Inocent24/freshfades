// Hero panel content: the work photos (src/assets/hero). Swap them here
// (and only here) to change the hero panels.
import heroModernBarbershop from "@/assets/hero/hero-modern-barbershop.webp"
import heroModernBarbershopSmall from "@/assets/hero/hero-modern-barbershop-480.webp"
import heroBrightSmile from "@/assets/hero/hero-bright-smile.webp"
import heroBrightSmileSmall from "@/assets/hero/hero-bright-smile-480.webp"
import heroProfile from "@/assets/hero/hero-profile.webp"
import heroProfileSmall from "@/assets/hero/hero-profile-480.webp"
import heroDreadlocks from "@/assets/hero/hero-dreadlocks.webp"
import heroDreadlocksSmall from "@/assets/hero/hero-dreadlocks-480.webp"
import heroFadeCloseup from "@/assets/hero/hero-fade-closeup.webp"
import heroFadeCloseupSmall from "@/assets/hero/hero-fade-closeup-480.webp"
import heroBarberAtWork from "@/assets/hero/hero-barber-at-work.webp"
import heroBarberAtWorkSmall from "@/assets/hero/hero-barber-at-work-480.webp"
import heroFadeInBarbershop from "@/assets/hero/hero-fade-in-barbershop.webp"
import heroFadeInBarbershopSmall from "@/assets/hero/hero-fade-in-barbershop-480.webp"
import heroShortCurls from "@/assets/hero/hero-short-curls.webp"
import heroShortCurlsSmall from "@/assets/hero/hero-short-curls-480.webp"
import heroKidFadeChair from "@/assets/hero/hero-kid-fade-chair.webp"
import heroKidFadeChairSmall from "@/assets/hero/hero-kid-fade-chair-480.webp"

export type PanelTone = "orange" | "teal" | "yellow" | "pink" | "purple" | "lime" | "ink"

// AA pairing: ink text on orange/teal/yellow/pink/lime, beige text on purple/ink.
export const TONE_CLASS: Record<PanelTone, { bg: string; fg: string }> = {
    orange: { bg: "bg-ff-orange", fg: "text-ff-ink" },
    teal: { bg: "bg-ff-teal", fg: "text-ff-ink" },
    yellow: { bg: "bg-ff-teal", fg: "text-ff-ink" },
    pink: { bg: "bg-ff-pink", fg: "text-ff-ink" },
    purple: { bg: "bg-ff-purple", fg: "text-ff-beige" },
    lime: { bg: "bg-ff-teal-light", fg: "text-ff-ink" },
    ink: { bg: "bg-ff-ink", fg: "text-ff-beige" },
}

export interface HeroPanel {
    id: string
    tone: PanelTone
    variant: "type" | "title" | "dark" | "photo"
    kicker?: string
    word?: string
    /** `width`/`height` are the pixel size of `src`; `small` is the same photo at `smallWidth` for small screens. */
    image?: { src: string; width: number; height: number; small: string; smallWidth: number; alt: string }
}

// Every panel is a photo from src/assets/hero, shown in its own colours.
export const HERO_PANELS: HeroPanel[] = [
    { id: "photo-modern-barbershop", tone: "ink", variant: "photo", image: { src: heroModernBarbershop, width: 768, height: 1152, small: heroModernBarbershopSmall, smallWidth: 480, alt: "Fresh fade in a modern barbershop" } },
    { id: "photo-barber-at-work", tone: "ink", variant: "photo", image: { src: heroBarberAtWork, width: 768, height: 1024, small: heroBarberAtWorkSmall, smallWidth: 540, alt: "Barber focused on a cut" } },
    { id: "photo-bright-smile", tone: "ink", variant: "photo", image: { src: heroBrightSmile, width: 768, height: 1152, small: heroBrightSmileSmall, smallWidth: 480, alt: "Client smiling with a fresh fade" } },
    { id: "photo-fade-in-barbershop", tone: "ink", variant: "photo", image: { src: heroFadeInBarbershop, width: 768, height: 1152, small: heroFadeInBarbershopSmall, smallWidth: 480, alt: "Fresh fade in the barbershop" } },
    { id: "photo-profile", tone: "ink", variant: "photo", image: { src: heroProfile, width: 768, height: 1152, small: heroProfileSmall, smallWidth: 480, alt: "Side profile of a fresh fade haircut" } },
    { id: "photo-kid-fade-chair", tone: "ink", variant: "photo", image: { src: heroKidFadeChair, width: 1152, height: 1053, small: heroKidFadeChairSmall, smallWidth: 788, alt: "Smiling boy in the barber chair with a fresh fade and line design" } },
    { id: "photo-short-curls", tone: "ink", variant: "photo", image: { src: heroShortCurls, width: 768, height: 1013, small: heroShortCurlsSmall, smallWidth: 546, alt: "Smiling client with short curls" } },
    { id: "photo-dreadlocks", tone: "ink", variant: "photo", image: { src: heroDreadlocks, width: 768, height: 1152, small: heroDreadlocksSmall, smallWidth: 480, alt: "Barbershop portrait of a client with dreadlocks" } },
    { id: "photo-fade-closeup", tone: "ink", variant: "photo", image: { src: heroFadeCloseup, width: 1152, height: 1152, small: heroFadeCloseupSmall, smallWidth: 720, alt: "Close-up of a skin fade" } },
]

export const HERO_COPY = {
    headline: ["Sharp", "Every time."],
    headlineAccent: "haircutz.",
    subheading: "Great hair doesn't happen by chance. Book your appointment and elevate your style.",
    cta: "BOOK YOUR CHAIR",
}

export const HERO_TIMING = {
    // Time for the carousel to turn by one panel; it turns continuously, never pausing.
    panelMs: 2500,
    // Peak size of the photo on show relative to the waiting ones (1 = same size).
    frontScale: 1.5,
    // Offset where the front photo is largest: just past centre, so it grows while on show.
    frontPeakAt: -0.35,
    // Spread so each side panel's word clears the panel in front of it (its projected width
    // at ~60–72° is about a third of a panel); fewer panels per side keep the cluster's width.
    sideAngleDeg: 66,
}
