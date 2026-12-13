import { pool } from "./config/db"
import { createFirstOwner } from "./modules/users/users.service"

// Creates the first owner account (run `npm run migrate` first): OWNER_USERNAME=... OWNER_PASSWORD=... [OWNER_EMAIL=...] npm run create-owner

async function createOwner() {
    const username = process.env.OWNER_USERNAME
    const password = process.env.OWNER_PASSWORD
    const email = process.env.OWNER_EMAIL || undefined
    if (!username || !password) {
        throw new Error("OWNER_USERNAME and OWNER_PASSWORD must be set")
    }

    const owner = await createFirstOwner({ username, password, email })
    console.log(`Created owner "${owner.username}". They must change the password on first login.`)
    await pool.end()
}

createOwner().catch(async (error) => {
    console.error("Create owner failed:", error instanceof Error ? error.message : error)
    await pool.end().catch(() => {})
    process.exit(1)
})
