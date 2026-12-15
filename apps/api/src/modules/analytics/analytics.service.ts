import { pool } from "../../config/db"

// Event-type taxonomy — the frontend hook (src/lib/use-analytics.ts) relies on these exact
// strings, so treat this list as a contract between the two apps:
//
//   page_view                     — event_data: { page: string }
//   booking_started                — event_data varies
//   booking_branch_completed       — event_data varies
//   booking_service_completed      — event_data varies
//   booking_barber_completed       — event_data varies
//   booking_time_completed         — event_data varies
//   booking_details_completed      — event_data varies
//   booking_completed              — event_data: { serviceCount: number, total: number }
//   feature_usage                  — event_data: { serviceName?: string, barberName?: string }
//   error                          — event_data: { message: string, page?: string }

export type Period = "week" | "month" | "all"

/** Rolling window, not calendar week/month — keeps "This Week / This Month / All Time" simple and avoids Monday-start ambiguity. */
function periodCondition(period: Period): string {
    if (period === "week") return "created_at >= now() - interval '7 days'"
    if (period === "month") return "created_at >= now() - interval '30 days'"
    return "TRUE"
}

const SENSITIVE_KEY_PATTERN = /password|passwd|pwd|token|secret|card|cvv|cvc|ssn|pin\b/i

/** Reset and invite links carry a secret token after "reset-password/"; it must never be stored. */
const RESET_LINK_PATTERN = /reset-password\/[^\s"'<>]+/gi

/** Defense in depth: event_data is arbitrary client-supplied JSON — strip anything that looks like a credential before it ever reaches the DB, even though callers shouldn't send this in the first place. */
function sanitizeEventData(data: unknown, depth = 0): unknown {
    if (typeof data === "string") return data.replace(RESET_LINK_PATTERN, "reset-password/[redacted]")
    if (depth > 4 || data === null || typeof data !== "object") return data
    if (Array.isArray(data)) return data.map((item) => sanitizeEventData(item, depth + 1))
    const clean: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
        if (SENSITIVE_KEY_PATTERN.test(key)) continue
        clean[key] = sanitizeEventData(value, depth + 1)
    }
    return clean
}

export interface LogEventInput {
    userId: string | null
    eventType: string
    eventData?: unknown
    userAgent?: string | null
    ipAddress?: string | null
}

export async function logEvent(input: LogEventInput): Promise<void> {
    await pool.query(
        `INSERT INTO events (user_id, event_type, event_data, user_agent, ip_address)
         VALUES ($1, $2, $3, $4, $5)`,
        [
            input.userId,
            input.eventType.slice(0, 50),
            input.eventData !== undefined ? JSON.stringify(sanitizeEventData(input.eventData)) : null,
            input.userAgent ?? null,
            input.ipAddress ?? null,
        ],
    )
}

interface TypeCountRow {
    event_type: string
    count: number
}

interface DailyRow {
    date: string
    count: number
}

interface NameCountRow {
    name: string
    count: number
}

interface PageRow {
    page: string
    views: number
    unique_users: number
}

export interface EventsSummary {
    totalEvents: number
    byType: { eventType: string; count: number }[]
    pageViews: { totalViews: number; uniqueUsers: number; topPages: { page: string; views: number; uniqueUsers: number }[] }
    featureUsage: { topServices: { name: string; count: number }[]; topBarbers: { name: string; count: number }[] }
    dailyBookingsCompleted: { date: string; count: number }[]
}

export async function getPageViews(period: Period): Promise<{ page: string; views: number; uniqueUsers: number }[]> {
    const result = await pool.query<PageRow>(`
        SELECT event_data->>'page' AS page, COUNT(*)::int AS views, COUNT(DISTINCT user_id)::int AS unique_users
        FROM events
        WHERE event_type = 'page_view' AND event_data->>'page' IS NOT NULL AND ${periodCondition(period)}
        GROUP BY 1 ORDER BY views DESC LIMIT 10
    `)
    return result.rows.map((row) => ({ page: row.page, views: row.views, uniqueUsers: row.unique_users }))
}

export async function getFeatureUsage(period: Period): Promise<{ topServices: NameCountRow[]; topBarbers: NameCountRow[] }> {
    const [services, barbers] = await Promise.all([
        pool.query<NameCountRow>(`
            SELECT event_data->>'serviceName' AS name, COUNT(*)::int AS count
            FROM events
            WHERE event_type = 'feature_usage' AND event_data->>'serviceName' IS NOT NULL AND ${periodCondition(period)}
            GROUP BY 1 ORDER BY count DESC LIMIT 5
        `),
        pool.query<NameCountRow>(`
            SELECT event_data->>'barberName' AS name, COUNT(*)::int AS count
            FROM events
            WHERE event_type = 'feature_usage' AND event_data->>'barberName' IS NOT NULL AND ${periodCondition(period)}
            GROUP BY 1 ORDER BY count DESC LIMIT 5
        `),
    ])
    return { topServices: services.rows, topBarbers: barbers.rows }
}

export async function getEventsSummary(period: Period): Promise<EventsSummary> {
    const [typeCounts, pages, featureUsage, daily] = await Promise.all([
        pool.query<TypeCountRow>(
            `SELECT event_type, COUNT(*)::int AS count FROM events WHERE ${periodCondition(period)} GROUP BY 1 ORDER BY count DESC`,
        ),
        getPageViews(period),
        getFeatureUsage(period),
        pool.query<DailyRow>(`
            SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS date, COUNT(*)::int AS count
            FROM events
            WHERE event_type = 'booking_completed' AND ${periodCondition(period)}
            GROUP BY 1 ORDER BY 1
        `),
    ])

    const totalEvents = typeCounts.rows.reduce((sum, row) => sum + row.count, 0)
    const totalPageViews = pages.reduce((sum, row) => sum + row.views, 0)

    const uniqueUsersResult = await pool.query<{ count: number }>(`
        SELECT COUNT(DISTINCT user_id)::int AS count FROM events
        WHERE event_type = 'page_view' AND user_id IS NOT NULL AND ${periodCondition(period)}
    `)

    return {
        totalEvents,
        byType: typeCounts.rows.map((row) => ({ eventType: row.event_type, count: row.count })),
        pageViews: {
            totalViews: totalPageViews,
            uniqueUsers: uniqueUsersResult.rows[0]?.count ?? 0,
            topPages: pages,
        },
        featureUsage,
        dailyBookingsCompleted: daily.rows,
    }
}

const FUNNEL_STAGES: { eventType: string; label: string }[] = [
    { eventType: "booking_started", label: "Started" },
    { eventType: "booking_branch_completed", label: "Branch" },
    { eventType: "booking_service_completed", label: "Service" },
    { eventType: "booking_barber_completed", label: "Barber" },
    { eventType: "booking_time_completed", label: "Time" },
    { eventType: "booking_details_completed", label: "Details" },
    { eventType: "booking_completed", label: "Completed" },
]

export interface BookingFunnel {
    stages: { eventType: string; label: string; users: number }[]
    completionRate: number
}

export async function getBookingFunnel(period: Period): Promise<BookingFunnel> {
    const result = await pool.query<{ event_type: string; users: number }>(
        `SELECT event_type, COUNT(DISTINCT user_id)::int AS users
         FROM events
         WHERE event_type = ANY($1) AND user_id IS NOT NULL AND ${periodCondition(period)}
         GROUP BY event_type`,
        [FUNNEL_STAGES.map((s) => s.eventType)],
    )
    const usersByType = new Map(result.rows.map((row) => [row.event_type, row.users]))
    const stages = FUNNEL_STAGES.map((stage) => ({ ...stage, users: usersByType.get(stage.eventType) ?? 0 }))
    const started = stages[0].users
    const completed = stages[stages.length - 1].users
    const completionRate = started > 0 ? Math.round((completed / started) * 1000) / 10 : 0
    return { stages, completionRate }
}

export interface ErrorsReport {
    recentErrors: { message: string; count: number; lastSeen: string }[]
    errorRate: number
}

export async function getErrors(period: Period): Promise<ErrorsReport> {
    const [errors, totals] = await Promise.all([
        pool.query<{ message: string; count: number; last_seen: string }>(`
            SELECT event_data->>'message' AS message, COUNT(*)::int AS count, MAX(created_at) AS last_seen
            FROM events
            WHERE event_type = 'error' AND event_data->>'message' IS NOT NULL AND ${periodCondition(period)}
            GROUP BY 1 ORDER BY count DESC LIMIT 10
        `),
        pool.query<{ error_count: number; total_count: number }>(`
            SELECT
                COUNT(*) FILTER (WHERE event_type = 'error')::int AS error_count,
                COUNT(*)::int AS total_count
            FROM events WHERE ${periodCondition(period)}
        `),
    ])
    const { error_count, total_count } = totals.rows[0] ?? { error_count: 0, total_count: 0 }
    const errorRate = total_count > 0 ? Math.round((error_count / total_count) * 1000) / 10 : 0
    return {
        recentErrors: errors.rows.map((row) => ({ message: row.message, count: row.count, lastSeen: row.last_seen })),
        errorRate,
    }
}
