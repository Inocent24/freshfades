import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireAuthAllowingPasswordChange } from "../../middleware/auth"
import { forgotPasswordLimiter, loginAccountIpLimiter, loginAccountLimiter } from "../../middleware/rateLimiters"
import { passwordSchema } from "../../lib/password-rules"
import {
    changePasswordHandler,
    checkResetToken,
    findLoginAccount,
    forgotPassword,
    login,
    logout,
    me,
    resetPassword,
} from "./auth.controller"

const loginSchema = z.object({
    username: z.string().min(1, "username is required"),
    password: z.string().min(1, "password is required"),
})

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, "currentPassword is required"),
    newPassword: passwordSchema,
})

const forgotPasswordSchema = z.object({
    email: z.email(),
})

const resetPasswordSchema = z.object({
    password: passwordSchema,
})

export const authRoutes = Router()

authRoutes.post(
    "/login",
    validate(loginSchema),
    findLoginAccount,
    loginAccountIpLimiter,
    loginAccountLimiter,
    login,
)
authRoutes.post("/logout", requireAuth, logout)
authRoutes.get("/me", requireAuth, me)
authRoutes.patch("/change-password", requireAuthAllowingPasswordChange, validate(changePasswordSchema), changePasswordHandler)
authRoutes.post("/forgot-password", forgotPasswordLimiter, validate(forgotPasswordSchema), forgotPassword)
authRoutes.get("/reset-password/:token", checkResetToken)
authRoutes.post("/reset-password/:token", validate(resetPasswordSchema), resetPassword)
