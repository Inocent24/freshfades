export interface BranchQueue {
    /** People currently ahead in the walk-in queue (placeholder until live data is wired). */
    ahead: number
    waitMinutes: number
    status: "low" | "busy"
}

export interface Branch {
    id: string
    name: string
    /** Short uppercase label used next to phone numbers (e.g. "SALIMA – KAMUZU"). */
    phoneLabel: string
    /** Full address, one line per entry. */
    address: string[]
    /** Condensed two-line address for preview cards and the footer. */
    teaserAddress: string[]
    phone: string
    hours: string[]
    /** Drop the real photo at apps/web/public/uploads/<file> and it replaces the gradient placeholder. */
    image: string
    imagePlaceholderClass: string
    queue: BranchQueue
}

export const BRANCHES: Branch[] = [
    {
        id: "mulanje",
        name: "Mulanje",
        phoneLabel: "MULANJE",
        address: ["1st Floor, GG Plaza", "Chitakale Trading Centre", "By the Roundabout"],
        teaserAddress: ["1st Floor, GG Plaza", "Chitakale Trading Centre"],
        phone: "+265 880 193 695",
        hours: ["Mon – Sat: 08:00 – 20:00", "Sun: 10:00 – 16:00"],
        image: "/uploads/FB_IMG_1780762589981.jpg",
        imagePlaceholderClass: "from-amber-900/50 via-stone-900 to-neutral-950",
        queue: { ahead: 2, waitMinutes: 20, status: "low" },
    },
    {
        id: "salima-kamuzu",
        name: "Salima – Kamuzu Road",
        phoneLabel: "SALIMA – KAMUZU",
        address: ["Vazeneh Mall, Kamuzu Road", "Opposite Rivermark Lodge", "Along Salima-Blantyre Road"],
        teaserAddress: ["Vazeneh Mall, Kamuzu Road", "Opp. Rivermark Lodge"],
        phone: "+265 996 335 411",
        hours: ["Mon – Sat: 08:00 – 21:00", "Sun: 09:00 – 18:00"],
        image: "/uploads/FB_IMG_1780762572060.jpg",
        imagePlaceholderClass: "from-slate-800 via-slate-950 to-neutral-950",
        queue: { ahead: 5, waitMinutes: 45, status: "busy" },
    },
    {
        id: "salima-market",
        name: "Salima – Market",
        phoneLabel: "SALIMA – MARKET",
        address: ["Shop No. 2, Kariakoo Shopping Centre", "Behind Salima Bus Depot"],
        teaserAddress: ["Shop No. 2, Kariakoo Shopping Centre", "Behind Salima Bus Depot"],
        phone: "+265 996 335 411",
        hours: ["Mon – Sat: 07:30 – 19:00", "Sun: Closed"],
        image: "/uploads/facebook_1780762386848_7469058802208782969.jpg",
        imagePlaceholderClass: "from-stone-800 via-stone-950 to-neutral-950",
        queue: { ahead: 1, waitMinutes: 10, status: "low" },
    },
]
