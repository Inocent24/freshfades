import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import {
    clock,
    createBarberHandler,
    deleteBarberHandler,
    getBarbers,
    listPublicBarbers,
    recordClockEvent,
    updateBarberHandler,
} from "./staff.controller"

const clockSchema = z.object({
    barberId: z.string().min(1, "barberId is required"),
    action: z.enum(["in", "out"]),
    branchId: z.string().min(1).optional(),
})

const createBarberSchema = z.object({
    name: z.string().min(1, "name is required").max(120),
    branchId: z.string().min(1).optional(),
})

const updateBarberSchema = z.object({
    name: z.string().min(1).max(120).optional(),
    branchId: z.string().min(1).optional(),
})

export const staffRoutes = Router()

staffRoutes.get("/branch/:branchId", listPublicBarbers)
staffRoutes.get("/clock", requireAuth, clock)
staffRoutes.post("/clock", requireAuth, validate(clockSchema), recordClockEvent)
staffRoutes.get("/:branchId", requireAuth, getBarbers)
staffRoutes.post("/", requireAuth, validate(createBarberSchema), createBarberHandler)
staffRoutes.patch("/:id", requireAuth, validate(updateBarberSchema), updateBarberHandler)
staffRoutes.delete("/:id", requireAuth, deleteBarberHandler)
