export interface Service {
    name: string
    price: string
    /** Rendered with an ADD-ON badge in the price list. */
    addon?: boolean
}

export const IN_SHOP_SERVICES: Service[] = [
    { name: "Haircut & Shave", price: "MK10000" },
    { name: "Kid's Haircut (14 years and under)", price: "MK6000" },
    { name: "Beard Trim", price: "MK5000" },
    { name: "Grey Hair Coverage / Colour Touch-Up", price: "MK10000 – MK20000" },
    { name: "Facial Scrub", price: "MK10000" },
    { name: "Magic Powder Shave", price: "MK12000" },
    { name: "Black Mask", price: "MK10000" },
    { name: "Beard Oil Application", price: "MK5000", addon: true },
    { name: "Beard Growth Oil Application", price: "MK5000", addon: true },
    { name: "Hair Chemical", price: "MK10000" },
    { name: "Facial Steaming", price: "MK15000" },
    { name: "Hair Wash & Blow-Dry", price: "MK5000" },
    { name: "Eyebrow Tweezing", price: "MK5000", addon: true },
    { name: "Hair Designs", price: "From MK10000" },
]

export const OUTDOOR_SERVICES: Service[] = [
    { name: "Haircut & Shave", price: "MK25000" },
    { name: "Kid's Haircut", price: "MK12000" },
    { name: "Beard Trim", price: "MK10000" },
    { name: "Travel Fees", price: "Quoted by distance" },
]

/** In-shop services bookable in the booking flow (add-ons are extras, not standalone bookings). */
export const BOOKABLE_SERVICES: Service[] = IN_SHOP_SERVICES.filter((service) => !service.addon)

/** Outdoor services bookable in the mobile flow (travel fees are quoted by distance, not booked as a service). */
export const BOOKABLE_OUTDOOR_SERVICES: Service[] = OUTDOOR_SERVICES.filter(
    (service) => service.name !== "Travel Fees",
)
