import type { NextFunction, Request, Response } from "express"

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message)
    }
}

const CLIENT_ERROR_MESSAGES: Record<number, string> = {
    400: "Bad request",
    413: "Request too large",
    415: "Unsupported media type",
}

/** Postgres: 22021 invalid byte sequence (NUL), 22P02 invalid text representation, 22003 numeric value out of range. */
const BAD_INPUT_PG_CODES = new Set(["22021", "22P02", "22003"])

/** Last middleware in the chain — turns thrown errors into JSON responses. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof ApiError) {
        res.status(err.status).json({ error: err.message })
        return
    }
    if (typeof err === "object" && err !== null) {
        const e = err as { name?: unknown; code?: unknown; status?: unknown; statusCode?: unknown }
        // Multer failures (file too large, unexpected field...) are the client's fault, not a crash.
        if (e.name === "MulterError") {
            res.status(400).json({ error: e.code === "LIMIT_FILE_SIZE" ? "File is too large" : "Invalid file upload" })
            return
        }
        // Postgres rejected the value itself (NUL byte, bad text, number out of range): the client's input.
        if (typeof e.code === "string" && BAD_INPUT_PG_CODES.has(e.code)) {
            res.status(400).json({ error: "Bad request" })
            return
        }
        // Client errors raised by Express/body-parser (malformed JSON, body too large...): pass the status through.
        const status = [e.status, e.statusCode].find((v): v is number => typeof v === "number")
        if (status !== undefined && status >= 400 && status <= 499) {
            res.status(status).json({ error: CLIENT_ERROR_MESSAGES[status] ?? "Bad request" })
            return
        }
    }
    console.error(err)
    res.status(500).json({ error: "Internal server error" })
}
