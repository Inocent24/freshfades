import rateLimit from "express-rate-limit"
import { env } from "../config/env"

// General API limit, plus stricter ones on auth (credential guessing) and on
// public, unauthenticated write endpoints (booking/order spam).
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    skip: () => env.NODE_ENV === "test", // the integration suite fires far more than 300 requests
    standardHeaders: "draft-8",
    legacyHeaders: false,
})

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    // Generous on purpose: a shop's shared wifi is one IP for every barber and customer.
    limit: 30,
    skipSuccessfulRequests: true, // only failed attempts count, so normal logins never lock anyone out
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many login attempts — try again later" },
})

// Failed logins per account, whatever IP they come from. Login route only.
export const loginUsernameLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => String((req.body as { username?: unknown } | undefined)?.username ?? "").trim().toLowerCase(),
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many login attempts — try again later" },
})

// Every request counts, so the reset endpoint can't be used to flood an inbox or guess emails.
export const forgotPasswordLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many reset requests — try again later" },
})

export const publicWriteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests — try again later" },
})

export const analyticsLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many analytics events — try again shortly" },
})
