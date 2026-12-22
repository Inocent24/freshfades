// Imported by vite.config.ts too, so keep this file free of "@/" imports.
export const SITE_URL = "https://freshfades.pages.dev"

/** Title and description of each public page. */
export const PAGE_META = {
    home: {
        title: "FreshFades · Barbershop in Mulanje and Salima, Malawi",
        description:
            "Haircuts, shaves, beard trims and kids' cuts at three FreshFades barbershops in Mulanje and Salima. See our prices and book your chair online.",
    },
    services: {
        title: "Haircut and shave prices · FreshFades",
        description:
            "See what each haircut, shave, beard trim and facial costs at FreshFades in Mulanje and Salima. We also come to your home, workplace or event.",
    },
    gallery: {
        title: "Haircut photos · FreshFades",
        description: "Photos of fades, beards and hair designs from the FreshFades barbershops in Mulanje and Salima.",
    },
    locations: {
        title: "Barbershops in Mulanje and Salima · FreshFades",
        description:
            "Find your nearest FreshFades: GG Plaza in Mulanje, Vazeneh Mall on Kamuzu Road in Salima, or Kariakoo Shopping Centre in Salima. Open every day.",
    },
    shop: {
        title: "Grooming products · FreshFades",
        description: "Grooming products sold at the FreshFades barbershops in Mulanje and Salima.",
    },
    about: {
        title: "About us · FreshFades",
        description: "Who we are and how we work at FreshFades, with three barbershop branches in Mulanje and Salima, Malawi.",
    },
    book: {
        title: "Book an appointment · FreshFades",
        description: "Choose your branch, service, barber and time, and book your FreshFades appointment online.",
    },
    "privacy-policy": {
        title: "Privacy policy · FreshFades",
        description: "What FreshFades collects when you book, why we collect it, and what you can ask us to do with it.",
    },
    terms: {
        title: "Terms of service · FreshFades",
        description: "The terms for using the FreshFades website and booking an appointment with us.",
    },
}

export type PublicRoute = keyof typeof PAGE_META

export function pageUrl(route: PublicRoute): string {
    return route === "home" ? `${SITE_URL}/` : `${SITE_URL}/${route}`
}
