import jwt from "jsonwebtoken"
import { pool } from "../src/config/db"
import { runMigrations } from "../src/migrations"

const SECRET = process.env.JWT_SECRET!

export const USERS = [
    { id: 1, username: "owner", role: "owner", branchId: null },
    { id: 2, username: "mgr-mulanje", role: "manager", branchId: "mulanje" },
    { id: 3, username: "mgr-kamuzu", role: "manager", branchId: "salima-kamuzu" },
    { id: 4, username: "mgr-town", role: "manager", branchId: "salima-town" },
] as const

/** For beforeAll: migrate, then refuse to run against anything but the test database. */
export async function setupTestDb() {
    await runMigrations()
    const db = await pool.query("SELECT current_database() AS name")
    if (db.rows[0].name !== "freshfades_test") {
        throw new Error(`Refusing to run against database ${db.rows[0].name}`)
    }
}

/** Opens several pooled connections up front so concurrent requests in a race test truly overlap. */
export async function warmPool() {
    await Promise.all(Array.from({ length: 8 }, () => pool.query("SELECT pg_sleep(0.05)")))
}

export async function resetDb() {
    await pool.query(
        `TRUNCATE payments, audit_log, barbers, users, bookings, product_orders, inventory_items,
            password_reset_tokens, commission_payouts, shift_reports, branch_days, seed_markers RESTART IDENTITY CASCADE`,
    )
}

export async function seedUsers() {
    for (const user of USERS) {
        await pool.query(
            "INSERT INTO users (id, username, password_hash, role, branch_id) VALUES ($1, $2, 'x', $3, $4)",
            [user.id, user.username, user.role, user.branchId],
        )
    }
}

export async function seedBarbers() {
    await pool.query(
        `INSERT INTO barbers (id, branch_id, name, active) VALUES
            ('chisomo', 'mulanje', 'Chisomo Phiri', true),
            ('kondwani', 'salima-kamuzu', 'Kondwani Mwale', true),
            ('takondwa', 'salima-town', 'Takondwa Banda', true),
            ('retired', 'salima-kamuzu', 'Retired Rick', false)`,
    )
}

export function tokenFor(username: string): string {
    const user = USERS.find((u) => u.username === username)!
    return jwt.sign({ sub: user.id, username: user.username, role: user.role, branchId: user.branchId }, SECRET, {
        algorithm: "HS256",
    })
}

let phoneCounter = 0
/** A fresh valid Malawi mobile number per call, so tests that book many times don't trip the per-phone limits. */
export function nextPhone(): string {
    phoneCounter += 1
    return `+26599${String(Date.now() % 100).padStart(2, "0")}${String(phoneCounter).padStart(5, "0")}`
}
