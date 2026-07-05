export interface Review {
    name: string
    /** Star rating out of 5. */
    rating: number
    /** Display date, e.g. "June 26, 2026". */
    date: string
    text: string
}

/** Placeholder reviews until real ones are collected. */
export const SEED_REVIEWS: Review[] = [
    {
        name: "Chisomo M.",
        rating: 5,
        date: "June 26, 2026",
        text: "Best fade in Salima, no debate. The lounge feels premium and the barbers really know their craft.",
    },
    {
        name: "Takondwa B.",
        rating: 5,
        date: "June 19, 2026",
        text: "I book online, arrive, and I'm out looking sharp in 45 minutes. Consistent every time.",
    },
    {
        name: "Kondwani P.",
        rating: 4,
        date: "June 11, 2026",
        text: "The magic powder shave is something else. Left feeling completely transformed. Worth every kwacha.",
    },
    {
        name: "Mphatso K.",
        rating: 5,
        date: "May 30, 2026",
        text: "Took my son for his first proper cut — the barber was patient and the result was clean. We'll be back.",
    },
    {
        name: "Yamikani T.",
        rating: 5,
        date: "May 22, 2026",
        text: "Sharp lineup, great music, zero waiting past my booking time. The Mulanje branch is my spot now.",
    },
    {
        name: "Blessings N.",
        rating: 4,
        date: "May 14, 2026",
        text: "Quality cut and friendly staff. Gets busy on weekends, so book ahead — but always worth it.",
    },
]
