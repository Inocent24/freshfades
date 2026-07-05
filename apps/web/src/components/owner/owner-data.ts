import { BRANCHES } from "@/constants/branches"
import type { ApptStatus } from "@/components/dashboard/dashboard-data"
import type { BadgeTone } from "@/components/dashboard/primitives"

// Placeholder demo data until the dashboard is wired to live bookings.
// Per-branch figures are keyed by branch id from BRANCHES.

interface BranchFigures {
    revenueToday: string
    bookings: string
    walkIns: string
    noShows: string
    noShowsUpBad: boolean
    weeklyRevenue: number[]
}

const FIGURES: Record<string, BranchFigures> = {
    mulanje: {
        revenueToday: "MK95,000", bookings: "9", walkIns: "4", noShows: "1", noShowsUpBad: false,
        weeklyRevenue: [45000, 72000, 58000, 95000, 110000, 88000, 34000],
    },
    "salima-kamuzu": {
        revenueToday: "MK112,000", bookings: "12", walkIns: "6", noShows: "0", noShowsUpBad: false,
        weeklyRevenue: [62000, 88000, 74000, 112000, 130000, 102000, 48000],
    },
    "salima-town": {
        revenueToday: "MK78,500", bookings: "7", walkIns: "3", noShows: "2", noShowsUpBad: true,
        weeklyRevenue: [38000, 55000, 44000, 78500, 92000, 70000, 22000],
    },
}

export const WEEK_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]

export function branchFigures(branchId: string): BranchFigures {
    return FIGURES[branchId] ?? FIGURES.mulanje
}

export interface OwnerAppt {
    time: string
    client: string
    phone: string
    service: string
    barber: string
    price: string
    status: ApptStatus
}

export const OWNER_APPOINTMENTS: OwnerAppt[] = [
    { time: "08:00", client: "Chisomo Banda", phone: "+265 991 234 567", service: "Haircut & Shave", barber: "Chisomo Phiri", price: "MK10,000", status: "CONFIRMED" },
    { time: "09:00", client: "Takondwa Mwale", phone: "+265 888 123 456", service: "Magic Powder Shave", barber: "Kondwani Mwale", price: "MK12,000", status: "COMPLETED" },
    { time: "10:00", client: "Kondwani Phiri", phone: "+265 999 876 543", service: "Beard Trim", barber: "Takondwa Banda", price: "MK5,000", status: "IN PROGRESS" },
    { time: "11:00", client: "Bright Tembo", phone: "+265 887 654 321", service: "Facial Steaming", barber: "Chisomo Phiri", price: "MK15,000", status: "CONFIRMED" },
    { time: "12:00", client: "Mercy Kumwenda", phone: "+265 992 111 222", service: "Haircut & Shave", barber: "Kondwani Mwale", price: "MK10,000", status: "NO-SHOW" },
]

export const OWNER_NO_SHOWS: { name: string; service: string; strikes: string; tag?: { label: string; tone: BadgeTone } }[] = [
    { name: "Pilirani Nkosi", service: "Haircut & Shave · 3× missed", strikes: "3 strikes", tag: { label: "BLOCKED", tone: "redSolid" } },
    { name: "James Chirwa", service: "Beard Trim · 2× missed", strikes: "2 strikes", tag: { label: "WARN", tone: "amber" } },
    { name: "Violet Nyirenda", service: "Hair Designs · 1× missed", strikes: "1 strikes" },
]

export interface OwnerStaffCard {
    name: string
    initial: string
    role: string
    clientsToday: string
    revenueToday: string
    rating: string
    noShows: string
    noShowsClass: string
    targetPct: number
    activeLabel: string
    activeTone: BadgeTone
}

export const OWNER_STAFF: OwnerStaffCard[] = [
    { name: "Chisomo Phiri", initial: "C", role: "Senior Barber · Fades & Tapers", clientsToday: "6", revenueToday: "MK60,000", rating: "4.9", noShows: "0", noShowsClass: "text-green-600", targetPct: 82, activeLabel: "ACTIVE", activeTone: "green" },
    { name: "Kondwani Mwale", initial: "K", role: "Master Barber · Hair Designs", clientsToday: "5", revenueToday: "MK52,000", rating: "5.0", noShows: "1", noShowsClass: "text-amber-500", targetPct: 74, activeLabel: "ACTIVE", activeTone: "green" },
    { name: "Takondwa Banda", initial: "T", role: "Barber · Beard & Skin", clientsToday: "3", revenueToday: "MK27,000", rating: "4.7", noShows: "0", noShowsClass: "text-green-600", targetPct: 55, activeLabel: "BREAK", activeTone: "amber" },
]

export const LEADERBOARD = [
    { rank: 1, initial: "C", name: "Chisomo Phiri", clients: "42", revenue: "MK420K", rating: "4.9", retention: "91%", rankClass: "text-primary" },
    { rank: 2, initial: "K", name: "Kondwani Mwale", clients: "38", revenue: "MK390K", rating: "5.0", retention: "88%", rankClass: "text-muted-foreground" },
    { rank: 3, initial: "T", name: "Takondwa Banda", clients: "29", revenue: "MK261K", rating: "4.7", retention: "79%", rankClass: "text-amber-700" },
]

function branchName(id: string): string {
    return BRANCHES.find((branch) => branch.id === id)?.name ?? id
}

export const BRANCH_REVENUE = [
    { name: branchName("salima-kamuzu"), revenue: "MK 982,000", clients: "98", avg: "MK10,020", pct: 100, barClass: "bg-primary" },
    { name: branchName("mulanje"), revenue: "MK 876,000", clients: "88", avg: "MK9,954", pct: 89, barClass: "bg-primary/60" },
    { name: branchName("salima-town"), revenue: "MK 542,000", clients: "55", avg: "MK9,854", pct: 55, barClass: "bg-border" },
]

export const REVENUE_SUMMARY = [
    { label: "TOTAL REVENUE", value: "MK 2.4M", note: "↑ 18% vs last month", noteClass: "text-green-600" },
    { label: "TOTAL CLIENTS", value: "241", note: "↑ 24 new this month", noteClass: "text-green-600" },
    { label: "AVG PER VISIT", value: "MK 9,960", note: "↑ MK 640 vs last month", noteClass: "text-green-600" },
    { label: "NO-SHOW RATE", value: "6.2%", note: "↑ 1.1% vs last month", noteClass: "text-red-500" },
]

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
