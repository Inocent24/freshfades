import bcrypt from "bcryptjs"
import crypto from "crypto"
import { pool } from "../../config/db"
import { ApiError } from "../../middleware/errorHandler"
import { passwordProblem } from "../../lib/password-rules"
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
    role: "owner" | "manager"
    /** Required for managers; owners are never tied to a branch. */
    branchId?: string | null
}

/**
 * Creates an account nobody can sign in to yet: the password is a bcrypt hash of random bytes
 * that are never stored or shown. The person sets their own through an invite link.
 */
export async function createUser(input: CreateUserInput): Promise<ManagedUser> {
    const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10)
    const branchId = input.role === "owner" ? null : (input.branchId ?? null)
    try {
        const result = await pool.query<ManagedUserRow>(
            `INSERT INTO users (username, password_hash, role, branch_id, email, must_change_password)
             VALUES ($1, $2, $3, $4, $5, false)
             RETURNING ${MANAGED_USER_COLUMNS}`,
            [input.username, passwordHash, input.role, branchId, input.email],
        )
        return toManagedUser(result.rows[0])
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
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const before = await client.query<{ email: string | null; is_active: boolean }>(
            "SELECT email, is_active FROM users WHERE id = $1 FOR UPDATE",
            [id],
        )
        if (!before.rows[0]) throw new ApiError(404, "User not found")
        const emailChanged =
            input.email !== undefined && input.email.toLowerCase() !== before.rows[0].email?.toLowerCase()
        const deactivated = input.isActive === false && before.rows[0].is_active
        // Ends old sessions for good, so reactivating the account doesn't revive them.
        if (deactivated) fields.push("token_version = token_version + 1")

        const result = await client.query<ManagedUserRow>(
            `UPDATE users SET ${fields.join(", ")} WHERE id = $${params.length} RETURNING ${MANAGED_USER_COLUMNS}`,
            params,
        )
        if (emailChanged || deactivated) {
            await client.query(
                "UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL",
                [id],
            )
        }
        await client.query("COMMIT")
        return toManagedUser(result.rows[0])
    } catch (error) {
        await client.query("ROLLBACK")
        if (isUniqueViolation(error)) {
            throw new ApiError(409, "Username or email already in use")
        }
        throw error
    } finally {
        client.release()
    }
}

/**
 * Owner-triggered reset: checks the user can receive a reset link first (404 / 400, nothing changed),
 * then in one UPDATE swaps the password for a hash of random bytes nobody knows and bumps
 * token_version, so the old password and every old session stop working at once. The caller issues
 * the reset link.
 */
export async function revokeUserAccess(id: number): Promise<ManagedUser> {
    const existing = await pool.query<ManagedUserRow>(`SELECT ${MANAGED_USER_COLUMNS} FROM users WHERE id = $1`, [id])
    if (!existing.rows[0]) throw new ApiError(404, "User not found")
    if (!existing.rows[0].email) throw new ApiError(400, "This user has no email address to send a reset link to")

    const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10)
    const result = await pool.query<ManagedUserRow>(
        `UPDATE users SET password_hash = $2, token_version = token_version + 1
         WHERE id = $1 RETURNING ${MANAGED_USER_COLUMNS}`,
        [id, passwordHash],
    )
    if (!result.rows[0]) throw new ApiError(404, "User not found")
    return toManagedUser(result.rows[0])
}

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
    const problem = passwordProblem(input.password)
    if (problem) throw new Error(problem)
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
