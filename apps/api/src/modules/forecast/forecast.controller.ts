import type { NextFunction, Request, Response } from "express"
import { env } from "../../config/env"
import { ApiError } from "../../middleware/errorHandler"
import { BRANCH_NAMES } from "../../constants/directory"

/** Owner-facing revenue forecast, proxied to the Flask forecast service (naive / weekday average / XGBoost). */
export async function getForecast(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = String(req.params.branchId)
        if (!Object.hasOwn(BRANCH_NAMES, branchId)) throw new ApiError(404, "Unknown branch")

        const user = req.user!
        if (user.role === "manager" && user.branchId !== branchId) {
            throw new ApiError(403, "Cannot request a forecast for another branch")
        }

        let horizon = 7
        if (typeof req.query.horizon === "string") {
            if (!/^\d+$/.test(req.query.horizon)) throw new ApiError(400, "horizon must be a positive integer")
            horizon = Number(req.query.horizon)
            if (horizon < 1 || horizon > 90) throw new ApiError(400, "horizon must be between 1 and 90")
        }

        let response: globalThis.Response
        try {
            // First uncached request can fit a model and take several seconds.
            response = await fetch(`${env.FORECAST_URL}/forecast/${branchId}?horizon=${horizon}`, {
                signal: AbortSignal.timeout(60_000),
                headers: env.FORECAST_TOKEN ? { "X-Forecast-Token": env.FORECAST_TOKEN } : undefined,
            })
        } catch (e) {
            console.error("[forecast] request to the forecast service failed:", e)
            if (e instanceof Error && e.name === "TimeoutError") throw new ApiError(504, "Forecast timed out")
            throw new ApiError(503, "Forecast service is not running")
        }

        if (!response.ok) {
            // The service's own error text can carry internals; log the status and send a fixed message.
            console.error(`[forecast] forecast service answered ${response.status}`)
            throw new ApiError(502, "Forecast service error")
        }

        res.json(await response.json())
    } catch (error) {
        next(error)
    }
}
