import { z } from "zod"

export const MIN_PASSWORD_LENGTH = 8
// bcrypt ignores everything past this many UTF-8 bytes.
const MAX_PASSWORD_BYTES = 72

// Passwords people (and demo setups) reach for first; compared case-insensitively.
const COMMON_PASSWORDS = new Set([
    "password",
    "password1",
    "password123",
    "passw0rd",
    "12345678",
    "123456789",
    "1234567890",
    "87654321",
    "11111111",
    "00000000",
    "qwerty123",
    "qwertyui",
    "qwertyuiop",
    "abc12345",
    "abcd1234",
    "iloveyou",
    "letmein1",
    "welcome1",
    "welcome123",
    "admin123",
    "administrator",
    "changeme",
    "changeme123",
    "freshfades",
    "freshfades1",
    "freshfades123",
    "owner123",
    "mgr123",
    "manager123",
    "barber123",
    "malawi123",
])

/** Why a password is not acceptable, or null when it is. */
export function passwordProblem(password: string): string | null {
    if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
    if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
        return "Password is too long. Use 72 characters or fewer"
    }
    if (COMMON_PASSWORDS.has(password.toLowerCase())) return "That password is too common. Choose a less guessable one"
    return null
}

/** Zod rule for any request body that sets a password. */
export const passwordSchema = z.string().superRefine((value, ctx) => {
    const problem = passwordProblem(value)
    if (problem) ctx.addIssue({ code: "custom", message: problem })
})
