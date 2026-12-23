export interface Service {
    name: string
    price: string
    /** Rendered with an ADD-ON badge in the price list. */
    addon?: boolean
}

export const IN_SHOP_SERVICES: Service[] = [
    { name: "Haircut & Shave", price: "MK10,000" },
    { name: "Kid's Haircut (14 years and under)", price: "MK6,000" },
    { name: "Beard Trim", price: "MK5,000" },
    { name: "Grey Hair Coverage / Colour Touch-Up", price: "MK10,000 – MK20,000" },
    { name: "Facial Scrub", price: "MK10,000" },
    { name: "Magic Powder Shave", price: "MK12,000" },
    { name: "Black Mask", price: "MK10,000" },
    { name: "Beard Oil Application", price: "MK5,000", addon: true },
    { name: "Beard Growth Oil Application", price: "MK5,000", addon: true },
    { name: "Hair Chemical", price: "MK10,000" },
    { name: "Facial Steaming", price: "MK15,000" },
    { name: "Hair Wash & Blow-Dry", price: "MK5,000" },
    { name: "Eyebrow Tweezing", price: "MK5,000", addon: true },
    { name: "Hair Designs", price: "From MK10,000" },
]

export const OUTDOOR_SERVICES: Service[] = [
    { name: "Haircut & Shave", price: "MK25,000" },
    { name: "Kid's Haircut", price: "MK12,000" },
    { name: "Beard Trim", price: "MK10,000" },
    { name: "Travel Fees", price: "Quoted by distance" },
]

/** In-shop services bookable in the booking flow (add-ons are extras, not standalone bookings). */
export const BOOKABLE_SERVICES: Service[] = IN_SHOP_SERVICES.filter((service) => !service.addon)

/** Outdoor services bookable in the mobile flow (travel fees are quoted by distance, not booked as a service). */
export const BOOKABLE_OUTDOOR_SERVICES: Service[] = OUTDOOR_SERVICES.filter(
    (service) => service.name !== "Travel Fees",
)
