import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireAuthAllowingPasswordChange } from "../../middleware/auth"
import {
    changePasswordHandler,
    checkResetToken,
    forgotPassword,
    login,
    me,
    resetPassword,
} from "./auth.controller"

const loginSchema = z.object({
    username: z.string().min(1, "username is required"),
    password: z.string().min(1, "password is required"),
})

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, "currentPassword is required"),
    newPassword: z.string().min(8, "newPassword must be at least 8 characters"),
})

const forgotPasswordSchema = z.object({
    email: z.email(),
})

const resetPasswordSchema = z.object({
    password: z.string().min(8, "password must be at least 8 characters"),
})

export const authRoutes = Router()

authRoutes.post("/login", validate(loginSchema), login)
authRoutes.get("/me", requireAuth, me)
authRoutes.patch("/change-password", requireAuthAllowingPasswordChange, validate(changePasswordSchema), changePasswordHandler)
authRoutes.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword)
authRoutes.get("/reset-password/:token", checkResetToken)
authRoutes.post("/reset-password/:token", validate(resetPasswordSchema), resetPassword)
