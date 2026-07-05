import bcrypt from "bcryptjs"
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
}

export async function findUserByUsername(username: string): Promise<UserRow | null> {
    const result = await pool.query<UserRow>(
        "SELECT id, username, password_hash, role, branch_id FROM users WHERE username = $1",
        [username],
    )
    return result.rows[0] ?? null
}

export async function findUserById(id: number): Promise<AuthUser | null> {
    const result = await pool.query<UserRow>(
        "SELECT id, username, password_hash, role, branch_id FROM users WHERE id = $1",
        [id],
    )
    const row = result.rows[0]
    return row ? toAuthUser(row) : null
}

export function toAuthUser(row: UserRow): AuthUser {
    return { id: row.id, username: row.username, role: row.role, branchId: row.branch_id }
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
    }
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" })
}
