import type { NextFunction, Request, Response } from "express"
import { getBookingFunnel, getErrors, getEventsSummary, logEvent, type Period } from "./analytics.service"

const PERIODS: Period[] = ["week", "month", "all"]

function parsePeriod(value: unknown): Period {
    return typeof value === "string" && (PERIODS as string[]).includes(value) ? (value as Period) : "week"
}

/** Public — accepts an event from any frontend page, including anonymous visitors. */
export async function logEventHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as { userId?: string | null; eventType: string; eventData?: unknown }
        await logEvent({
            userId: body.userId ?? null,
            eventType: body.eventType,
            eventData: body.eventData,
            userAgent: req.headers["user-agent"] ?? null,
            ipAddress: req.ip ?? req.socket.remoteAddress ?? null,
        })
        res.status(201).json({ ok: true })
    } catch (error) {
        next(error)
    }
}

export async function summaryHandler(req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await getEventsSummary(parsePeriod(req.query.period)))
    } catch (error) {
        next(error)
    }
}

export async function funnelHandler(req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await getBookingFunnel(parsePeriod(req.query.period)))
    } catch (error) {
        next(error)
    }
}

export async function errorsHandler(req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await getErrors(parsePeriod(req.query.period)))
    } catch (error) {
        next(error)
    }
}
