import { useState } from "react"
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

export function AnalyticsLineChart({
    title,
    subtitle,
    data,
}: {
    title: string
    subtitle?: string
    data: { date: string; count: number }[]
}) {
    const [hoverIndex, setHoverIndex] = useState<number | null>(null)
    const width = 600
    const height = 160
    const padding = 24
    const max = Math.max(1, ...data.map((d) => d.count))

    const points = data.map((d, i) => {
        const x = data.length > 1 ? padding + (i / (data.length - 1)) * (width - padding * 2) : width / 2
        const y = height - padding - (d.count / max) * (height - padding * 2)
        return { x, y, ...d }
    })
    const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")

    return (
        <Card className="p-[22px]">
            <h3 className="font-sans text-sm font-bold text-foreground">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p>}
            {data.length === 0 ? (
                <p className="mt-6 text-[13px] text-muted-foreground">No completed bookings in this period yet.</p>
            ) : (
                <div className="relative mt-5">
                    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label={title}>
                        <line
                            x1={padding}
                            y1={height - padding}
                            x2={width - padding}
                            y2={height - padding}
                            className="stroke-muted"
                            strokeWidth={1}
                        />
                        <path d={pathD} fill="none" className="stroke-primary" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                        {points.map((p, i) => (
                            <circle
                                key={p.date}
                                cx={p.x}
                                cy={p.y}
                                r={hoverIndex === i ? 5 : 4}
                                className="fill-primary"
                                stroke="var(--card)"
                                strokeWidth={2}
                                onMouseEnter={() => setHoverIndex(i)}
                                onMouseLeave={() => setHoverIndex(null)}
                            />
                        ))}
                        {points.length > 0 && (
                            <text
                                x={points[points.length - 1].x}
                                y={points[points.length - 1].y - 10}
                                textAnchor="end"
                                className="fill-foreground text-[11px] font-semibold"
                            >
                                {points[points.length - 1].count}
                            </text>
                        )}
                    </svg>
                    {hoverIndex !== null && (
                        <div
                            className="pointer-events-none absolute rounded-md bg-foreground px-2 py-1 text-[11px] font-semibold text-background shadow-lg"
                            style={{
                                left: `${(points[hoverIndex].x / width) * 100}%`,
                                top: `${(points[hoverIndex].y / height) * 100}%`,
                                transform: "translate(-50%, -140%)",
                            }}
                        >
                            {points[hoverIndex].date}: {points[hoverIndex].count}
                        </div>
                    )}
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
