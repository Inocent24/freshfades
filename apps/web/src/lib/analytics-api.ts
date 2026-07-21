import { api } from "@/lib/api"

export type AnalyticsPeriod = "week" | "month" | "all"

export interface EventsSummary {
    totalEvents: number
    byType: { eventType: string; count: number }[]
    pageViews: { totalViews: number; uniqueUsers: number; topPages: { page: string; views: number; uniqueUsers: number }[] }
    featureUsage: { topServices: { name: string; count: number }[]; topBarbers: { name: string; count: number }[] }
    dailyBookingsCompleted: { date: string; count: number }[]
}

export interface BookingFunnel {
    stages: { eventType: string; label: string; users: number }[]
    completionRate: number
}

export interface ErrorsReport {
    recentErrors: { message: string; count: number; lastSeen: string }[]
    errorRate: number
}

export async function fetchAnalyticsSummary(period: AnalyticsPeriod): Promise<EventsSummary> {
    return api<EventsSummary>(`/analytics/summary?period=${period}`)
}

export async function fetchBookingFunnel(period: AnalyticsPeriod): Promise<BookingFunnel> {
    return api<BookingFunnel>(`/analytics/funnel?period=${period}`)
}

export async function fetchAnalyticsErrors(period: AnalyticsPeriod): Promise<ErrorsReport> {
    return api<ErrorsReport>(`/analytics/errors?period=${period}`)
}
