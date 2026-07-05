export interface Barber {
    id: string
    name: string
    /** Single character shown in the avatar circle. */
    initial: string
    specialty: string
    /** Star rating out of 5. */
    rating: number
    isSenior: boolean
    /** Display string, e.g. "420+" or "—". */
    clientCount: string
    /** Labels for the portfolio thumbnails. */
    portfolio: string[]
}

export const BARBERS: Barber[] = [
    {
        id: "chisomo",
        name: "Chisomo Phiri",
        initial: "C",
        specialty: "Fades & Tapers",
        rating: 5,
        isSenior: true,
        clientCount: "420+",
        portfolio: ["HIGH FADE", "TAPER", "BALD FADE"],
    },
    {
        id: "kondwani",
        name: "Kondwani Mwale",
        initial: "K",
        specialty: "Master · Hair Designs",
        rating: 5,
        isSenior: false,
        clientCount: "380+",
        portfolio: ["DESIGNS", "DREADS", "MOHAWK"],
    },
    {
        id: "takondwa",
        name: "Takondwa Banda",
        initial: "T",
        specialty: "Beard & Skin Care",
        rating: 4,
        isSenior: false,
        clientCount: "290+",
        portfolio: ["BEARD", "SKIN", "SHAVE"],
    },
    {
        id: "any",
        name: "Any Available",
        initial: "✦",
        specialty: "Next free barber · No wait",
        rating: 5,
        isSenior: false,
        clientCount: "—",
        portfolio: ["ALL STYLES"],
    },
]
