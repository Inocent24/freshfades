/**
 * Image manifest for the public landing page.
 *
 * Every path below resolves against apps/web/public/ — drop the real photos
 * into apps/web/public/uploads/ (keeping these filenames) and they replace the
 * gradient placeholders with no code changes. Branch photos live alongside the
 * branch entries in ./branches.ts; AI try-on style references live in
 * src/components/landing/TryOn.tsx.
 */

export interface HeroSlide {
    image: string
    /** Tailwind gradient shown until the photo exists. */
    placeholderClass: string
    alt: string
}

export const HERO_SLIDES: HeroSlide[] = [
    {
        image: "/uploads/FB_IMG_1780762589981.jpg",
        placeholderClass: "from-amber-900/60 via-stone-900 to-neutral-950",
        alt: "Warm amber lounge",
    },
    {
        image: "/uploads/FB_IMG_1780762559702.jpg",
        placeholderClass: "from-slate-800 via-slate-950 to-neutral-950",
        alt: "Cool midnight blue",
    },
    {
        image: "/uploads/FB_IMG_1780762572060.jpg",
        placeholderClass: "from-stone-800 via-stone-950 to-neutral-950",
        alt: "Deep leather brown",
    },
    {
        image: "/uploads/facebook_1780762386848_7469058802208782969.jpg",
        placeholderClass: "from-yellow-900/50 via-neutral-900 to-neutral-950",
        alt: "Gold smoke",
    },
]

export const BARBER_ON_THE_GO_IMAGE = "/uploads/PHOTO-2026-07-01-14-43-56.jpg"
