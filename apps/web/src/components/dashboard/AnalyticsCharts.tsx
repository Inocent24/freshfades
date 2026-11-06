import { useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"

// ---- Bar chart (top services / top barbers) ----

export function AnalyticsBarChart({
    title,
    subtitle,
    data,
    emptyMessage,
}: {
    title: string
    subtitle?: string
    data: { name: string; count: number }[]
    emptyMessage: string
}) {
    const [hovered, setHovered] = useState<number | null>(null)
    const max = Math.max(1, ...data.map((d) => d.count))
    const barHeight = 22
    const gap = 14
    const rows = data.slice(0, 5)

    return (
        <Card className="p-[22px]">
            <h3 className="font-sans text-sm font-bold text-foreground">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>}
            {rows.length === 0 ? (
                <p className="mt-6 text-[13px] text-muted-foreground">{emptyMessage}</p>
            ) : (
                <div className="mt-5 flex flex-col" style={{ gap }}>
                    {rows.map((row, index) => {
                        const pct = (row.count / max) * 100
                        return (
                            <div key={row.name} className="relative">
                                <div className="mb-1 flex items-center justify-between text-[12px]">
                                    <span className="truncate font-medium text-foreground">{row.name}</span>
                                    <span className="tabular-nums text-muted-foreground">{row.count}</span>
                                </div>
                                <div
                                    className="relative rounded-full bg-muted"
                                    style={{ height: barHeight }}
                                    onMouseEnter={() => setHovered(index)}
                                    onMouseLeave={() => setHovered(null)}
                                >
                                    <div
                                        className="h-full rounded-full bg-primary transition-[width] duration-300"
                                        style={{ width: `${Math.max(pct, 4)}%` }}
                                    />
                                    {hovered === index && (
                                        <div className="absolute -top-8 left-0 rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold text-background shadow-lg">
                                            {row.name}: {row.count}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </Card>
    )
}

// ---- Line chart (daily bookings completed trend) ----

const MAX_LINE_DAYS = 92

function toLocalIso(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

/** Continuous daily series from the first date in `data` to today (local time); missing days count 0. */
function fillDailyGaps(data: { date: string; count: number }[]): { date: string; count: number }[] {
    if (data.length === 0) return []
    const counts = new Map(data.map((d) => [d.date, d.count]))
    const first = data.map((d) => d.date).sort()[0]
    const [fy, fm, fd] = first.split("-").map(Number)
    const cursor = new Date(fy, fm - 1, fd, 12)
    const today = toLocalIso(new Date())
    const series: { date: string; count: number }[] = []
    for (let guard = 0; guard < 4000; guard++) {
        const iso = toLocalIso(cursor)
        if (iso > today) break
        series.push({ date: iso, count: counts.get(iso) ?? 0 })
        cursor.setDate(cursor.getDate() + 1)
    }
    return series.length > MAX_LINE_DAYS ? series.slice(-MAX_LINE_DAYS) : series
}

function shortDate(iso: string): string {
    return new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
}

function longDate(iso: string): string {
    const date = new Date(`${iso}T12:00:00`)
    return `${date.toLocaleDateString("en-GB", { weekday: "short" })} ${shortDate(iso)}`
}

export function AnalyticsLineChart({
    title,
    subtitle,
    data: rawData,
}: {
    title: string
    subtitle?: string
    data: { date: string; count: number }[]
}) {
    const [hoverIndex, setHoverIndex] = useState<number | null>(null)
    const data = fillDailyGaps(rawData)
    const width = 600
    const height = 150
    const padding = 24
    const paddingBottom = 8
    const max = Math.max(1, ...data.map((d) => d.count))

    const points = data.map((d, i) => {
        const x = data.length > 1 ? padding + (i / (data.length - 1)) * (width - padding * 2) : width / 2
        const y = height - paddingBottom - (d.count / max) * (height - padding - paddingBottom)
        return { x, y, ...d }
    })
    const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")

    const lastIndex = points.length - 1
    const peakIndex = points.reduce((best, p, i) => (p.count > points[best].count ? i : best), 0)
    const showPeak = points.length > 0 && peakIndex !== lastIndex && points[peakIndex].count > 0
    const labelIndexes = new Set<number>()
    if (points.length <= 8) {
        points.forEach((_, i) => labelIndexes.add(i))
    } else {
        const target = 6
        for (let k = 0; k < target; k++) labelIndexes.add(Math.round((k * lastIndex) / (target - 1)))
    }
    // Each hit area spans exactly one point's slot so neighbours never overlap; together they
    // cover the whole plot, so the target is always the full column even on dense ranges.
    // Dense ranges (month / all time) draw only the hovered, last and peak dots.
    const showAllDots = points.length <= 31
    const columnWidth = points.length > 1 ? (width - padding * 2) / (points.length - 1) : width

    return (
        <Card className="p-[22px]">
            <h3 className="font-sans text-sm font-bold text-foreground">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>}
            {data.length === 0 ? (
                <p className="mt-6 text-[13px] text-muted-foreground">No completed bookings in this period yet.</p>
            ) : (
                <div className="mt-5">
                    <div className="relative">
                        <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={title}>
                            <line
                                x1={padding}
                                y1={height - paddingBottom}
                                x2={width - padding}
                                y2={height - paddingBottom}
                                className="stroke-muted"
                                strokeWidth={1}
                                vectorEffect="non-scaling-stroke"
                            />
                            {hoverIndex !== null && (
                                <line
                                    x1={points[hoverIndex].x}
                                    y1={padding}
                                    x2={points[hoverIndex].x}
                                    y2={height - paddingBottom}
                                    className="stroke-border"
                                    strokeWidth={1}
                                    vectorEffect="non-scaling-stroke"
                                />
                            )}
                            <path
                                d={pathD}
                                fill="none"
                                className="stroke-primary"
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                vectorEffect="non-scaling-stroke"
                            />
                            {points.map((p, i) => (
                                <rect
                                    key={`hit-${p.date}`}
                                    x={Math.max(0, p.x - columnWidth / 2)}
                                    y={0}
                                    width={columnWidth}
                                    height={height}
                                    fill="transparent"
                                    onMouseEnter={() => setHoverIndex(i)}
                                    onMouseLeave={() => setHoverIndex(null)}
                                />
                            ))}
                        </svg>
                        {/* Dots are HTML too, so they stay 8px (10px hovered) on every screen width. */}
                        {points.map(
                            (p, i) =>
                                (showAllDots || i === hoverIndex || i === lastIndex || (showPeak && i === peakIndex)) && (
                                    <span
                                        key={`dot-${p.date}`}
                                        aria-hidden="true"
                                        className={cn(
                                            "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-card",
                                            hoverIndex === i ? "h-2.5 w-2.5" : "h-2 w-2",
                                        )}
                                        style={{ left: `${(p.x / width) * 100}%`, top: `${(p.y / height) * 100}%` }}
                                    />
                                ),
                        )}
                        {/* Labels are HTML, not SVG text, so they stay 11px at every chart width. */}
                        {[lastIndex, ...(showPeak ? [peakIndex] : [])].map((i) => (
                            <span
                                key={`v-${points[i].date}`}
                                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full pb-2.5 text-[11px] font-semibold tabular-nums text-foreground"
                                style={{ left: `${(points[i].x / width) * 100}%`, top: `${(points[i].y / height) * 100}%` }}
                            >
                                {points[i].count}
                            </span>
                        ))}
                        {hoverIndex !== null && (
                            <div
                                className="pointer-events-none absolute whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold text-background shadow-lg"
                                style={{
                                    left: `${(points[hoverIndex].x / width) * 100}%`,
                                    top: `${(points[hoverIndex].y / height) * 100}%`,
                                    transform: "translate(-50%, -140%)",
                                }}
                            >
                                {longDate(points[hoverIndex].date)}: {points[hoverIndex].count} completed
                            </div>
                        )}
                    </div>
                    <div className="relative mt-1.5 h-4" aria-hidden="true">
                        {points.map(
                            (p, i) =>
                                labelIndexes.has(i) && (
                                    <span
                                        key={`x-${p.date}`}
                                        className={cn(
                                            "absolute top-0 whitespace-nowrap text-[11px] text-muted-foreground",
                                            i === 0 && points.length > 1
                                                ? ""
                                                : i === lastIndex && points.length > 1
                                                  ? "-translate-x-full"
                                                  : "-translate-x-1/2",
                                        )}
                                        style={{ left: `${(p.x / width) * 100}%` }}
                                    >
                                        {shortDate(p.date)}
                                    </span>
                                ),
                        )}
                    </div>
                </div>
            )}
        </Card>
    )
}

// ---- Funnel (ordinal — one hue, monotone lightness steps via opacity) ----

const FUNNEL_OPACITY_STEPS = [1, 0.86, 0.72, 0.58, 0.46, 0.36, 0.28]

export function AnalyticsFunnel({
    title,
    subtitle,
    stages,
}: {
    title: string
    subtitle?: string
    stages: { eventType: string; label: string; users: number }[]
}) {
    const max = Math.max(1, ...stages.map((s) => s.users))
    return (
        <Card className="p-[22px]">
            <h3 className="font-sans text-sm font-bold text-foreground">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>}
            <div className="mt-5 flex flex-col gap-2">
                {stages.map((stage, index) => {
                    const pct = Math.max((stage.users / max) * 100, stage.users > 0 ? 6 : 0)
                    const prevUsers = index > 0 ? stages[index - 1].users : stage.users
                    const dropoffPct = prevUsers > 0 ? Math.round(((prevUsers - stage.users) / prevUsers) * 100) : 0
                    return (
                        <div key={stage.eventType}>
                            <div className="mb-1 flex items-center justify-between text-[12px]">
                                <span className="font-medium text-foreground">{stage.label}</span>
                                <span className="tabular-nums text-muted-foreground">
                                    {stage.users}
                                    {index > 0 && dropoffPct > 0 && (
                                        <span className="ml-1.5 text-destructive">−{dropoffPct}%</span>
                                    )}
                                </span>
                            </div>
                            <div className="h-6 rounded-md bg-muted">
                                <div
                                    className="h-full rounded-md bg-primary transition-[width] duration-300"
                                    style={{ width: `${pct}%`, opacity: FUNNEL_OPACITY_STEPS[index] ?? 0.28 }}
                                />
                            </div>
                        </div>
                    )
                })}
            </div>
        </Card>
    )
}
