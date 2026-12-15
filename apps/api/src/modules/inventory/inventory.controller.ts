import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { resolveStrictListBranch, resolveWriteBranch } from "../../lib/scope"
import {
    adjustStock,
    createItem,
    deleteItem,
    findItemById,
    listCatalog,
    listItems,
    updateItem,
    type InventoryItem,
    type UpdateInventoryItemInput,
} from "./inventory.service"

/** Public — the shop page's product catalog, deduped across branches. */
export async function catalog(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ products: await listCatalog() })
    } catch (error) {
        next(error)
    }
}

/** True when the error is a Postgres unique-violation (duplicate branch/name). */
function isUniqueViolation(error: unknown): boolean {
    return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505"
}

/** Loads the item and enforces manager branch scoping; throws 404/403 as needed. */
async function loadOwnedItem(req: Request, id: number): Promise<InventoryItem> {
    const existing = await findItemById(id)
    if (!existing) throw new ApiError(404, "Item not found")

    const user = req.user!
    if (user.role === "manager" && existing.branchId !== user.branchId) {
        throw new ApiError(403, "Cannot modify items for another branch")
    }
    return existing
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ items: await listItems(resolveStrictListBranch(req, req.query.branchId)) })
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as {
            name: string
            category: string
            stock: number
            price: number
            branchId?: string
            imageUrl?: string
        }
        const branchId = resolveWriteBranch(req, body.branchId)
        const item = await createItem({
            branchId,
            name: body.name,
            category: body.category,
            stock: body.stock,
            price: body.price,
            imageUrl: body.imageUrl,
        }, req.user!.username)
        res.status(201).json({ item })
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "Item already exists at this branch") : error)
    }
}

export async function uploadImage(req: Request, res: Response, next: NextFunction) {
    try {
        if (!req.file) throw new ApiError(400, "image file is required")
        // Stored relative — the web app prefixes the API origin, so URLs survive host changes.
        const imageUrl = `/uploads/products/${req.file.filename}`
        res.status(201).json({ imageUrl })
    } catch (error) {
        next(error)
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid item id")

        await loadOwnedItem(req, id)
        const item = await updateItem(id, req.body as UpdateInventoryItemInput, req.user!.username)
        res.json({ item })
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "Item already exists at this branch") : error)
    }
}

export async function adjust(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid item id")

        await loadOwnedItem(req, id)
        const { delta } = req.body as { delta: number }
        const item = await adjustStock(id, delta, req.user!.username)
        res.json({ item })
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid item id")

        await loadOwnedItem(req, id)
        await deleteItem(id, req.user!.username)
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
