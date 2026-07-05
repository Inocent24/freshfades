import type { NextFunction, Request, Response } from "express"

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message)
    }
}

/** Last middleware in the chain — turns thrown errors into JSON responses. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof ApiError) {
        res.status(err.status).json({ error: err.message })
        return
    }
    console.error(err)
    res.status(500).json({ error: "Internal server error" })
}
