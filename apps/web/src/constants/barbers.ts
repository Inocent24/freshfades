export interface Barber {
    id: string
    name: string
    /** Branch this barber works at; null = the "Any Available" placeholder (valid at every branch). */
    branchId: string | null
    /** Single character shown in the avatar circle. */
    initial: string
    specialty: string
    /** Star rating out of 5. */
    rating: number
    isSenior: boolean
    /** Display string, e.g. "420+" or "—". */
    clientCount: string
    /** Labels for the gallery thumbnails. */
    gallery: string[]
}

export const BARBERS: Barber[] = [
    {
        id: "chisomo",
        branchId: "mulanje",
        name: "Chisomo Phiri",
        initial: "C",
        specialty: "Fades & Tapers",
        rating: 5,
        isSenior: true,
        clientCount: "420+",
        gallery:["HIGH FADE", "TAPER", "BALD FADE"],
    },
    {
        id: "kondwani",
        branchId: "salima-kamuzu",
        name: "Kondwani Mwale",
        initial: "K",
        specialty: "Master · Hair Designs",
        rating: 5,
        isSenior: false,
        clientCount: "380+",
        gallery:["DESIGNS", "DREADS", "MOHAWK"],
    },
    {
        id: "takondwa",
        branchId: "salima-town",
        name: "Takondwa Banda",
        initial: "T",
        specialty: "Beard & Skin Care",
        rating: 4,
        isSenior: false,
        clientCount: "290+",
        gallery:["BEARD", "SKIN", "SHAVE"],
    },
    {
        id: "any",
        branchId: null,
        name: "Any Available",
        initial: "✦",
        specialty: "Next free barber · No wait",
        rating: 5,
        isSenior: false,
        clientCount: "—",
        gallery:["ALL STYLES"],
    },
]

/** Barbers bookable at a branch — its own staff plus "Any Available". */
export function barbersForBranch(branchId: string): Barber[] {
    return BARBERS.filter((barber) => barber.branchId === null || barber.branchId === branchId)
}
