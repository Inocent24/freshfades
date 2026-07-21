// Display names for ids stored in the database. Mirrors the web app's
// constants (apps/web/src/constants) until branches/staff live in tables.

export const BRANCH_NAMES: Record<string, string> = {
    mulanje: "Mulanje",
    "salima-kamuzu": "Salima – Kamuzu Road",
    "salima-town": "Salima – Town",
}

export const BRANCH_IDS = Object.keys(BRANCH_NAMES)

// Commission is a branch policy, not a per-barber rate — every barber earns
// the rate of whichever branch a service payment was recorded against.
export const BRANCH_COMMISSION_RATES: Record<string, number> = {
    mulanje: 30,
    "salima-kamuzu": 35,
    "salima-town": 35,
}

export const BARBER_NAMES: Record<string, string> = {
    chisomo: "Chisomo Phiri",
    kondwani: "Kondwani Mwale",
    takondwa: "Takondwa Banda",
    any: "Any Available",
}

export const METHOD_LABELS: Record<string, string> = {
    mpamba: "Mpamba",
    airtel: "Airtel Money",
    bank: "Bank Transfer",
    cash: "Cash",
}

export function branchName(branchId: string): string {
    return BRANCH_NAMES[branchId] ?? branchId
}

export function barberName(barberId: string | null): string {
    return barberId ? (BARBER_NAMES[barberId] ?? barberId) : ""
}
