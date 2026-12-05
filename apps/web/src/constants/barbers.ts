export interface Barber {
    id: string
    name: string
    /** Branch this barber works at; null = the "Any Available" placeholder (valid at every branch). */
    branchId: string | null
    /** Single character shown in the avatar circle. */
    initial: string
    specialty: string
    isSenior: boolean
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
        isSenior: true,
        gallery:["HIGH FADE", "TAPER", "BALD FADE"],
    },
    {
        id: "kondwani",
        branchId: "salima-kamuzu",
        name: "Kondwani Mwale",
        initial: "K",
        specialty: "Master · Hair Designs",
        isSenior: false,
        gallery:["DESIGNS", "DREADS", "MOHAWK"],
    },
    {
        id: "takondwa",
        branchId: "salima-town",
        name: "Takondwa Banda",
        initial: "T",
        specialty: "Beard & Skin Care",
        isSenior: false,
        gallery:["BEARD", "SKIN", "SHAVE"],
    },
    {
        id: "any",
        branchId: null,
        name: "Any Available",
        initial: "✦",
        specialty: "Next free barber · No wait",
        isSenior: false,
        gallery:["ALL STYLES"],
    },
]

/** Barbers not in the static BARBERS constant (added via the admin Barbers panel) get a generic profile until marketing copy is written for them. */
export function toDisplayBarber(id: string, branchId: string, name: string): Barber {
    const known = BARBERS.find((barber) => barber.id === id)
    if (known) return known
    return {
        id,
        branchId,
        name,
        initial: name.trim().charAt(0).toUpperCase() || "?",
        specialty: "Barber",
        isSenior: false,
        gallery: [],
    }
}
