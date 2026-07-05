import { BARBERS } from "@/constants/barbers"
import type { BadgeTone } from "@/components/dashboard/primitives"
import type { ApptStatus } from "@/components/dashboard/dashboard-data"

// Placeholder demo data until the dashboard is wired to live bookings.

export interface ManagerAppt {
    time: string
    client: string
    phone: string
    service: string
    barber: string
    price: string
    status: ApptStatus
}

export const APPOINTMENTS: ManagerAppt[] = [
    { time: "08:00", client: "Chisomo Banda", phone: "+265 991 234 567", service: "Haircut & Shave", barber: "Chisomo Phiri", price: "MK10,000", status: "COMPLETED" },
    { time: "09:00", client: "Takondwa Mwale", phone: "+265 888 123 456", service: "Magic Powder Shave", barber: "Kondwani Mwale", price: "MK12,000", status: "COMPLETED" },
    { time: "10:00", client: "Kondwani Phiri", phone: "+265 999 876 543", service: "Beard Trim", barber: "Chisomo Phiri", price: "MK5,000", status: "IN PROGRESS" },
    { time: "11:00", client: "Bright Tembo", phone: "+265 887 654 321", service: "Facial Steaming", barber: "Kondwani Mwale", price: "MK15,000", status: "CONFIRMED" },
    { time: "12:00", client: "Pilirani Nkosi", phone: "+265 883 444 555", service: "Haircut & Shave", barber: "Chisomo Phiri", price: "MK10,000", status: "NO-SHOW" },
    { time: "14:00", client: "James Chirwa", phone: "+265 888 999 000", service: "Hair Design", barber: "Kondwani Mwale", price: "MK18,000", status: "CONFIRMED" },
    { time: "15:00", client: "Violet Nyirenda", phone: "+265 991 777 888", service: "Beard Trim", barber: "Chisomo Phiri", price: "MK5,000", status: "CONFIRMED" },
    { time: "16:00", client: "Mercy Kumwenda", phone: "+265 992 111 222", service: "Haircut & Shave", barber: "Kondwani Mwale", price: "MK10,000", status: "CONFIRMED" },
]

export interface StaffMember {
    id: string
    name: string
    initial: string
    role: string
    clockInTime: string
    clientsToday: number
    revenueToday: string
    rating: string
    targetPct: number
}

const STAFF_EXTRAS = [
    { role: "Senior Barber · Fades", clockInTime: "08:05 AM", clientsToday: 6, revenueToday: "MK60,000", rating: "4.9", targetPct: 82 },
    { role: "Master Barber · Designs", clockInTime: "08:10 AM", clientsToday: 5, revenueToday: "MK52,000", rating: "5.0", targetPct: 74 },
    { role: "Barber · Beard & Skin", clockInTime: "08:00 AM", clientsToday: 0, revenueToday: "MK—", rating: "4.7", targetPct: 0 },
]

/** The bookable barbers (minus "Any Available") with today's demo stats. */
export const STAFF: StaffMember[] = BARBERS.filter((barber) => barber.id !== "any").map((barber, index) => ({
    id: barber.id,
    name: barber.name,
    initial: barber.initial,
    ...STAFF_EXTRAS[index % STAFF_EXTRAS.length],
}))

export const KPI_CARDS = [
    { label: "REVENUE TODAY", value: "MK95,000", delta: "↑ 8%", deltaUp: true, icon: "₲", iconClass: "bg-green-50 text-green-600" },
    { label: "BOOKINGS TODAY", value: "11", delta: "↑ 2", deltaUp: true, icon: "📅", iconClass: "bg-blue-50" },
    { label: "WALK-INS", value: "5", delta: "↑ 1", deltaUp: true, icon: "🚶", iconClass: "bg-orange-50" },
    { label: "NO-SHOWS", value: "1", delta: "— same", deltaUp: false, icon: "⚠", iconClass: "bg-red-50" },
]

export const NO_SHOWS = [
    { name: "Pilirani Nkosi", service: "Haircut & Shave · 12:00", strikes: "3 strikes", tag: "BLOCKED", tagTone: "redSolid" as BadgeTone },
    { name: "James Chirwa", service: "Beard Trim · 2× missed", strikes: "2 strikes", tag: "WARN", tagTone: "amber" as BadgeTone },
]

export const TARGET = { goal: 120000, earned: 95000 }

export const REPORT_KPIS = [
    { label: "TOTAL REVENUE", value: "MK95,000", note: "↑ 8% vs yesterday", noteUp: true },
    { label: "TOTAL CLIENTS", value: "11", note: "5 walk-ins · 6 bookings", noteUp: false },
    { label: "NO-SHOWS", value: "1", note: "↑ 0 vs yesterday", noteUp: false },
    { label: "AVG PER CLIENT", value: "MK8,636", note: "", noteUp: false },
]
