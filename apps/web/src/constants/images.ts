/**
 * Image manifest for the public landing page.
 *
 * Branch photos live alongside the branch entries in ./branches.ts and
 * still resolve against apps/web/public/uploads/; AI try-on style
 * references live in src/components/landing/TryOn.tsx.
 */
import locationImage1 from "@/assets/location/location-1.jpg"
import locationImage2 from "@/assets/location/location-2.jpg"
import locationImage3 from "@/assets/location/location-3.jpg"
import barberOnTheGoPhoto from "@/assets/barber-on-the-go-photo.jpg"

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
