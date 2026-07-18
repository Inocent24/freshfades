// Shapes shared by the manager dashboard views. All values are computed from
// live API data in ManagerDashboardPage — nothing here is mock data.

export interface StaffMember {
    id: string
    name: string
    initial: string
    /** Specialty line from the barber profile. */
    role: string
    /** Today's clock-in time ("08:05"), or "—" when off duty. */
    clockInTime: string
    /** Service payments recorded for this barber today. */
    clientsToday: number
    /** Formatted revenue from today's service payments. */
    revenueToday: string
    rating: string
    /** This barber's share of today's branch revenue, 0–100. */
    sharePct: number
}
