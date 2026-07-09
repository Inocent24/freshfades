/**
 * Image manifest for the public landing page.
 *
 * Hero slides are bundled from src/assets/landing/ via Vite asset imports.
 * Branch photos live alongside the branch entries in ./branches.ts and
 * still resolve against apps/web/public/uploads/; AI try-on style
 * references live in src/components/landing/TryOn.tsx.
 */
import heroSlide1 from "@/assets/landing/hero-1.jpg"
import heroSlide2 from "@/assets/landing/hero-2.jpg"
import heroSlide3 from "@/assets/landing/hero-3.jpg"
import heroSlide4 from "@/assets/landing/hero-4.jpg"
import locationImage1 from "@/assets/location/location-1.jpg"
import locationImage2 from "@/assets/location/location-2.jpg"
import locationImage3 from "@/assets/location/location-3.jpg"
import barberOnTheGoPhoto from "@/assets/barber-on-the-go-photo.jpg"

export interface HeroSlide {
    image: string
    /** Tailwind gradient shown behind the photo while it loads. */
    placeholderClass: string
    alt: string
}

export const HERO_SLIDES: HeroSlide[] = [
    {
        image: heroSlide1,
        placeholderClass: "from-amber-900/60 via-stone-900 to-neutral-950",
        alt: "FreshFades barber chairs and styling stations",
    },
    {
        image: heroSlide2,
        placeholderClass: "from-slate-800 via-slate-950 to-neutral-950",
        alt: "FreshFades reception counter and lounge",
    },
    {
        image: heroSlide3,
        placeholderClass: "from-stone-800 via-stone-950 to-neutral-950",
        alt: "FreshFades barber chairs under statement lighting",
    },
    {
        image: heroSlide4,
        placeholderClass: "from-yellow-900/50 via-neutral-900 to-neutral-950",
        alt: "FreshFades barbers with grooming tools",
    },
]

/**
 * Cropped to the top 840px of the uploaded flyer (barber-on-the-go.jpg,
 * 1414x2000) -- keeps the barber/briefcase/kit-table photo and excludes
 * everything below it (pricing, phone number, socials, terms).
 */
export const BARBER_ON_THE_GO_IMAGE = barberOnTheGoPhoto

/**
 * Branch card photos (Find Us section, Locations page). None of the 3
 * uploaded photos have branch-identifying filenames or signage, so they're
 * assigned in capture-time order: earliest -> Mulanje, middle ->
 * Salima-Kamuzu, latest -> Salima-Town. Swap the values below if the real
 * mapping is known.
 */
export const LOCATION_CARD_IMAGE: Record<string, string> = {
    mulanje: locationImage1,
    "salima-kamuzu": locationImage2,
    "salima-town": locationImage3,
}
