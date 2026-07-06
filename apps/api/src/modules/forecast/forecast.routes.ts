import { Router } from "express"
import { requireAuth } from "../../middleware/auth"
import { getForecast } from "./forecast.controller"

export const forecastRoutes = Router()

forecastRoutes.use(requireAuth)
forecastRoutes.get("/:branchId", getForecast)
