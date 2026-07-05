import type { NextFunction, Request, Response } from "express"
import type { ZodType } from "zod"
import { ApiError } from "./errorHandler"

/** Validates req.body against a Zod schema; replaces it with the parsed value. */
export function validate(schema: ZodType) {
    return (req: Request, _res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body)
        if (!result.success) {
            const message = result.error.issues
                .map((issue) => (issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message))
                .join("; ")
            next(new ApiError(400, message))
            return
        }
        req.body = result.data
        next()
    }
}
