import bcrypt from "bcryptjs"
import crypto from "crypto"
import jwt from "jsonwebtoken"
import { pool } from "../../config/db"
import { env } from "../../config/env"
import type { AuthTokenPayload, AuthUser, Role } from "../../types"

export interface UserRow {
    id: number
    username: string
    password_hash: string
    role: Role
    branch_id: string | null
    email: string | null
    must_change_password: boolean
    is_active: boolean
    last_login_at: string | null
    token_version: number
}

const USER_COLUMNS =
    "id, username, password_hash, role, branch_id, email, must_change_password, is_active, last_login_at, token_version"

export async function findUserByUsername(username: string): Promise<UserRow | null> {
    const result = await pool.query<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE username = $1`, [username])
    return result.rows[0] ?? null
}

export async function findUserById(id: number): Promise<AuthUser | null> {
    const result = await pool.query<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id])
    const row = result.rows[0]
    return row ? toAuthUser(row) : null
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
    const result = await pool.query<UserRow>(
        `SELECT ${USER_COLUMNS} FROM users WHERE lower(email) = lower($1) AND is_active = true`,
        [email],
    )
    return result.rows[0] ?? null
}

export function toAuthUser(row: UserRow): AuthUser {
    return {
        id: row.id,
        username: row.username,
        role: row.role,
        branchId: row.branch_id,
        email: row.email,
        mustChangePassword: row.must_change_password,
    }
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
    return bcrypt.compare(password, passwordHash)
}

export function signToken(user: UserRow): string {
    const payload: AuthTokenPayload = {
        sub: user.id,
        username: user.username,
        role: user.role,
        branchId: user.branch_id,
        ver: user.token_version,
    }
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "1d", algorithm: "HS256" })
}

export async function updateLastLogin(id: number): Promise<void> {
    await pool.query("UPDATE users SET last_login_at = now() WHERE id = $1", [id])
}

/**
 * Sets a new password, bumps token_version so every token issued earlier is rejected, and voids
 * unused reset/invite links, all in one statement. Returns the updated row.
 */
export async function changePassword(userId: number, newPassword: string): Promise<UserRow> {
    const passwordHash = await bcrypt.hash(newPassword, 10)
    const result = await pool.query<UserRow>(
        `WITH voided AS (
             UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $2 AND used_at IS NULL
         )
         UPDATE users SET password_hash = $1, must_change_password = false, token_version = token_version + 1
         WHERE id = $2 RETURNING ${USER_COLUMNS}`,
        [passwordHash, userId],
    )
    return result.rows[0]
}

export type ResetTokenPurpose = "reset" | "invite"

interface PasswordResetTokenRow {
    id: number
    user_id: number
    purpose: ResetTokenPurpose
}

export interface CreateResetTokenOptions {
    purpose?: ResetTokenPurpose
    /** Lifetime in hours; defaults to 1 for a reset and 48 for an invite. */
    hours?: number
}

/** Invalidates any outstanding tokens for this user, then issues a fresh one (reset: 1h, invite: 48h). */
export async function createResetToken(userId: number, opts: CreateResetTokenOptions = {}): Promise<string> {
    const purpose = opts.purpose ?? "reset"
    const hours = opts.hours ?? (purpose === "invite" ? 48 : 1)
    await pool.query(
        "UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL",
        [userId],
    )
    const rawToken = crypto.randomBytes(32).toString("hex")
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex")
    await pool.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, purpose)
         VALUES ($1, $2, now() + make_interval(hours => $3), $4)`,
        [userId, tokenHash, hours, purpose],
    )
    return rawToken
}

/** True when a reset token (used or not) was issued for this user in the last 5 minutes. */
export async function hasRecentResetToken(userId: number): Promise<boolean> {
    const result = await pool.query(
        "SELECT 1 FROM password_reset_tokens WHERE user_id = $1 AND created_at > now() - interval '5 minutes' LIMIT 1",
        [userId],
    )
    return result.rows.length > 0
}

/** Bumps token_version so every token issued so far (including the caller's) stops working. */
export async function revokeTokens(userId: number): Promise<void> {
    await pool.query("UPDATE users SET token_version = token_version + 1 WHERE id = $1", [userId])
}

export async function findValidResetToken(rawToken: string): Promise<PasswordResetTokenRow | null> {
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex")
    const result = await pool.query<PasswordResetTokenRow>(
        `SELECT id, user_id, purpose FROM password_reset_tokens
         WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
        [tokenHash],
    )
    return result.rows[0] ?? null
}

/** Atomically claims a valid token (single use): only one concurrent caller gets the row. */
export async function claimResetToken(rawToken: string): Promise<PasswordResetTokenRow | null> {
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex")
    const result = await pool.query<PasswordResetTokenRow>(
        `UPDATE password_reset_tokens SET used_at = now()
         WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
         RETURNING id, user_id, purpose`,
        [tokenHash],
    )
    return result.rows[0] ?? null
}
