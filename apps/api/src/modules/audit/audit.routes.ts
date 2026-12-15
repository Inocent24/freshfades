import { Router } from "express"
import { requireAuth } from "../../middleware/auth"
import { list } from "./audit.controller"

// Read-only for clients: the server writes every audit entry itself, in the same transaction as
// the change it describes, so entries can't be forged or go missing.
export const auditRoutes = Router()

auditRoutes.use(requireAuth)
auditRoutes.get("/", list)
