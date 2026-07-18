import { BRANCHES } from "@/constants/branches"
import type { BadgeTone } from "@/components/dashboard/primitives"

// Sample data for the loyalty programme PREVIEW only — the programme has no
// backend yet, and OwnerLoyalty labels it as illustrative. Everything else the
// owner dashboard shows comes from the API.

function branchName(id: string): string {
    return BRANCHES.find((branch) => branch.id === id)?.name ?? id
}

export const LOYALTY_SUMMARY = [
    { label: "ACTIVE MEMBERS", value: "184", note: "↑ 22 this month", noteClass: "text-green-600 font-semibold", gold: false },
    { label: "POINTS ISSUED", value: "18,400", note: "↑ 2,100 this week", noteClass: "text-green-600 font-semibold", gold: false },
    { label: "REDEMPTIONS", value: "31", note: "Free cuts redeemed", noteClass: "text-muted-foreground", gold: false },
    { label: "NEAR MILESTONE", value: "12", note: "Clients at 9/10 visits", noteClass: "text-muted-foreground", gold: true },
]

export const LOYALTY_MEMBERS = [
    { rank: 1, initial: "C", name: "Chisomo Banda", phone: "+265 991 234 567", branch: branchName("salima-kamuzu"), visits: "47", points: "470", status: "GOLD", statusTone: "gold" as BadgeTone },
    { rank: 2, initial: "T", name: "Takondwa Mwale", phone: "+265 888 123 456", branch: branchName("mulanje"), visits: "38", points: "380", status: "GOLD", statusTone: "gold" as BadgeTone },
    { rank: 3, initial: "K", name: "Kondwani Phiri", phone: "+265 999 876 543", branch: branchName("salima-town"), visits: "29", points: "290", status: "SILVER", statusTone: "neutral" as BadgeTone },
    { rank: 4, initial: "B", name: "Bright Tembo", phone: "+265 887 654 321", branch: branchName("salima-kamuzu"), visits: "24", points: "240", status: "SILVER", statusTone: "neutral" as BadgeTone },
    { rank: 5, initial: "M", name: "Mercy Kumwenda", phone: "+265 992 111 222", branch: branchName("mulanje"), visits: "19", points: "190", status: "MEMBER", statusTone: "blue" as BadgeTone },
    { rank: 6, initial: "P", name: "Pilirani Nkosi", phone: "+265 883 444 555", branch: branchName("salima-town"), visits: "15", points: "150", status: "MEMBER", statusTone: "blue" as BadgeTone },
    { rank: 7, initial: "V", name: "Violet Nyirenda", phone: "+265 991 777 888", branch: branchName("mulanje"), visits: "12", points: "120", status: "MEMBER", statusTone: "blue" as BadgeTone },
    { rank: 8, initial: "J", name: "James Chirwa", phone: "+265 888 999 000", branch: branchName("salima-kamuzu"), visits: "9", points: "90", status: "NEAR GOLD", statusTone: "gold" as BadgeTone },
]
