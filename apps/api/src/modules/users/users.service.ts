import bcrypt from "bcryptjs"
import crypto from "crypto"
import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"
import type { Role } from "../../types"

export interface ManagedUser {
    id: number
    username: string
    email: string | null
    role: Role
    branchId: string | null
    isActive: boolean
    mustChangePassword: boolean
    lastLoginAt: string | null
    createdAt: string
}

interface ManagedUserRow {
    id: number
    username: string
    email: string | null
    role: Role
    branch_id: string | null
    is_active: boolean
    must_change_password: boolean
    last_login_at: string | null
    created_at: string
}

const MANAGED_USER_COLUMNS =
    "id, username, email, role, branch_id, is_active, must_change_password, last_login_at, created_at"

function toManagedUser(row: ManagedUserRow): ManagedUser {
    return {
        id: row.id,
        username: row.username,
        email: row.email,
        role: row.role,
        branchId: row.branch_id,
        isActive: row.is_active,
        mustChangePassword: row.must_change_password,
        lastLoginAt: row.last_login_at,
        createdAt: row.created_at,
    }
}

/** 12-char URL-safe temporary password. */
function generateTempPassword(): string {
    return crypto.randomBytes(9).toString("base64url")
}

function isUniqueViolation(error: unknown): boolean {
    return typeof error === "object" && error !== null && "code" in error && error.code === "23505"
}

export async function listUsers(): Promise<ManagedUser[]> {
    const result = await pool.query<ManagedUserRow>(
        `SELECT ${MANAGED_USER_COLUMNS} FROM users
         ORDER BY (role = 'owner') DESC, username`,
    )
    return result.rows.map(toManagedUser)
}

export interface CreateUserInput {
    username: string
    email: string
    role: "manager"
    branchId: string
}

export async function createUser(input: CreateUserInput): Promise<{ user: ManagedUser; tempPassword: string }> {
    const tempPassword = generateTempPassword()
    const passwordHash = await bcrypt.hash(tempPassword, 10)
    try {
        const result = await pool.query<ManagedUserRow>(
            `INSERT INTO users (username, password_hash, role, branch_id, email, must_change_password)
             VALUES ($1, $2, $3, $4, $5, true)
             RETURNING ${MANAGED_USER_COLUMNS}`,
            [input.username, passwordHash, input.role, input.branchId, input.email],
        )
        return { user: toManagedUser(result.rows[0]), tempPassword }
    } catch (error) {
        if (isUniqueViolation(error)) {
            throw new ApiError(409, "Username or email already in use")
        }
        throw error
    }
}

export interface UpdateUserInput {
    email?: string
    branchId?: string | null
    isActive?: boolean
}

export async function updateUser(id: number, input: UpdateUserInput): Promise<ManagedUser> {
    const fields: string[] = []
    const params: (string | number | boolean | null)[] = []

    if (input.email !== undefined) {
        params.push(input.email)
        fields.push(`email = $${params.length}`)
    }
    if (input.branchId !== undefined) {
        params.push(input.branchId)
        fields.push(`branch_id = $${params.length}`)
    }
    if (input.isActive !== undefined) {
        params.push(input.isActive)
        fields.push(`is_active = $${params.length}`)
    }

    if (fields.length === 0) {
        const existing = await pool.query<ManagedUserRow>(`SELECT ${MANAGED_USER_COLUMNS} FROM users WHERE id = $1`, [id])
        if (!existing.rows[0]) throw new ApiError(404, "User not found")
        return toManagedUser(existing.rows[0])
    }

    params.push(id)
    try {
        const result = await pool.query<ManagedUserRow>(
            `UPDATE users SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING ${MANAGED_USER_COLUMNS}`,
            params,
        )
        if (!result.rows[0]) throw new ApiError(404, "User not found")
        return toManagedUser(result.rows[0])
    } catch (error) {
        if (isUniqueViolation(error)) {
            throw new ApiError(409, "Username or email already in use")
        }
        throw error
    }
}

export async function resetPassword(id: number): Promise<{ user: ManagedUser; tempPassword: string }> {
    const tempPassword = generateTempPassword()
    const passwordHash = await bcrypt.hash(tempPassword, 10)
    const result = await pool.query<ManagedUserRow>(
        `UPDATE users SET password_hash = $1, must_change_password = true,
             token_version = token_version + 1
         WHERE id = $2 RETURNING ${MANAGED_USER_COLUMNS}`,
        [passwordHash, id],
    )
    if (!result.rows[0]) throw new ApiError(404, "User not found")
    return { user: toManagedUser(result.rows[0]), tempPassword }
}

/** Same minimum the app enforces on password changes and resets (see auth.routes). */
const MIN_PASSWORD_LENGTH = 8

export interface CreateFirstOwnerInput {
    username: string
    password: string
    email?: string
}

/**
 * Creates the very first owner account. Serialised with an advisory lock so two
 * concurrent runs can't both succeed; refuses once any owner exists.
 */
export async function createFirstOwner(input: CreateFirstOwnerInput): Promise<ManagedUser> {
    if (input.password.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
    }
    const passwordHash = await bcrypt.hash(input.password, 10)

    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        await client.query("SELECT pg_advisory_xact_lock(hashtext('first-owner'))")
        const existing = await client.query("SELECT 1 FROM users WHERE role = 'owner' LIMIT 1")
        if (existing.rowCount !== 0) {
            throw new Error("An owner account already exists; refusing to create another")
        }
        const result = await client.query<ManagedUserRow>(
            `INSERT INTO users (username, password_hash, role, branch_id, email, must_change_password)
             VALUES ($1, $2, 'owner', NULL, $3, true)
             RETURNING ${MANAGED_USER_COLUMNS}`,
            [input.username.trim().toLowerCase(), passwordHash, input.email ?? null],
        )
        await client.query("COMMIT")
        return toManagedUser(result.rows[0])
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}
