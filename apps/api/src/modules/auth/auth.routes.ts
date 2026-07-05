import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { login, me } from "./auth.controller"

const loginSchema = z.object({
    username: z.string().min(1, "username is required"),
    password: z.string().min(1, "password is required"),
})

export const authRoutes = Router()

authRoutes.post("/login", validate(loginSchema), login)
authRoutes.get("/me", requireAuth, me)
