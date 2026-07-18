import fs from "fs"
import path from "path"
import { pool } from "./config/db"

// One-off, idempotent cleanup of legacy/demo data from before the services
// table and DB-backed barbers existed. Run via: npm run cleanup:legacy
//
// Everything it touches is first dumped to apps/api/backups/<timestamp>.json
// so the change can be reconstructed, and all writes happen in a single
// transaction.
//
// What it fixes (2026-07 system audit findings):
//  - payments rows (Jul 1–6 legacy + May–Jun seed) referencing retired
//    service names and orphan barber ids (barber-001..003) that pollute
//    revenue breakdowns and make commissions unattributable
//  - gallery_photos rows pointing at /uploads/WhatsApp*.jpeg files that no
//    longer exist anywhere (rendered as broken tiles on the public gallery)
//  - absolute http://localhost:4000 upload URLs → relative /uploads/… paths
//  - bookings with 12h time slots ("3:00 PM"), the bare "Chisomo" barber
//    name, and leftover test rows

/** Retired service names → their closest current services-table equivalent. */
const SERVICE_NAME_MAP: Record<string, string> = {
    "Hair Design": "Hair Designs",
    "Loc Retwist": "Hair Designs",
    Haircut: "Haircut & Shave",
    Fade: "Haircut & Shave",
    "Haircut + Beard": "Haircut & Shave",
    Shave: "Beard Trim",
    "Kids Cut": "Kid's Haircut (14 years and under)",
    "Hair Treatment": "Hair Chemical",
}

/** Each branch has exactly one barber, so orphan ids remap by the payment's branch. */
const BRANCH_BARBER: Record<string, string> = {
    mulanje: "chisomo",
    "salima-kamuzu": "kondwani",
    "salima-town": "takondwa",
}

function to24h(slot: string): string {
    const match = slot.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
    if (!match) return slot
    let hours = Number(match[1]) % 12
    if (match[3].toUpperCase() === "PM") hours += 12
    return `${String(hours).padStart(2, "0")}:${match[2]}`
}

async function main() {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")

        const backup: Record<string, unknown> = {}
        const serviceNames = Object.keys(SERVICE_NAME_MAP)

        backup.payments = (
            await client.query(
                `SELECT * FROM payments
                 WHERE service_name = ANY($1) OR barber_id LIKE 'barber-%'`,
                [serviceNames],
            )
        ).rows
        backup.gallery_photos = (
            await client.query(
                "SELECT * FROM gallery_photos WHERE url LIKE '/uploads/WhatsApp%' OR url LIKE 'http://localhost:4000/%'",
            )
        ).rows
        backup.inventory_items = (
            await client.query("SELECT * FROM inventory_items WHERE image_url LIKE 'http://localhost:4000/%'")
        ).rows
        backup.service_photos = (
            await client.query("SELECT * FROM service_photos WHERE url LIKE 'http://localhost:4000/%'")
        ).rows
        backup.bookings = (
            await client.query(
                `SELECT * FROM bookings
                 WHERE time_slot ~* '(AM|PM)$' OR barber = 'Chisomo'
                    OR services = '{Test}' OR customer_name ILIKE '%playwright test%'`,
            )
        ).rows

        const backupDir = path.join(__dirname, "../backups")
        fs.mkdirSync(backupDir, { recursive: true })
        const backupFile = path.join(backupDir, `cleanup-legacy-${Date.now()}.json`)
        fs.writeFileSync(backupFile, JSON.stringify(backup, null, 2))

        // 1. Retired service names → current equivalents.
        let renamed = 0
        for (const [legacy, current] of Object.entries(SERVICE_NAME_MAP)) {
            const result = await client.query(
                "UPDATE payments SET service_name = $2 WHERE type = 'service' AND service_name = $1",
                [legacy, current],
            )
            renamed += result.rowCount ?? 0
        }

        // 2. Orphan barber ids → the branch's real barber.
        let rebarbered = 0
        for (const [branchId, barberId] of Object.entries(BRANCH_BARBER)) {
            const result = await client.query(
                "UPDATE payments SET barber_id = $2 WHERE barber_id LIKE 'barber-%' AND branch_id = $1",
                [branchId, barberId],
            )
            rebarbered += result.rowCount ?? 0
        }

        // 3. Gallery rows whose image files are gone.
        const deletedPhotos = await client.query("DELETE FROM gallery_photos WHERE url LIKE '/uploads/WhatsApp%'")

        // 4. Absolute localhost upload URLs → relative paths.
        const relGallery = await client.query(
            `UPDATE gallery_photos SET url = replace(url, 'http://localhost:4000', '')
             WHERE url LIKE 'http://localhost:4000/%'`,
        )
        const relInventory = await client.query(
            `UPDATE inventory_items SET image_url = replace(image_url, 'http://localhost:4000', '')
             WHERE image_url LIKE 'http://localhost:4000/%'`,
        )
        const relServicePhotos = await client.query(
            `UPDATE service_photos SET url = replace(url, 'http://localhost:4000', '')
             WHERE url LIKE 'http://localhost:4000/%'`,
        )

        // 5. Bookings: 24h slots, canonical barber name, drop test rows.
        const slotRows = await client.query<{ id: number; time_slot: string }>(
            "SELECT id, time_slot FROM bookings WHERE time_slot ~* '(AM|PM)$'",
        )
        for (const row of slotRows.rows) {
            await client.query("UPDATE bookings SET time_slot = $2 WHERE id = $1", [row.id, to24h(row.time_slot)])
        }
        const renamedBarber = await client.query("UPDATE bookings SET barber = 'Chisomo Phiri' WHERE barber = 'Chisomo'")
        const deletedBookings = await client.query(
            "DELETE FROM bookings WHERE services = '{Test}' OR customer_name ILIKE '%playwright test%'",
        )

        await client.query("COMMIT")

        console.log(`Backup written to ${backupFile}`)
        console.log(`payments: ${renamed} service names remapped, ${rebarbered} barber ids remapped`)
        console.log(`gallery: ${deletedPhotos.rowCount} dead rows deleted, ${relGallery.rowCount} URLs made relative`)
        console.log(
            `uploads: ${relInventory.rowCount} inventory + ${relServicePhotos.rowCount} service-photo URLs made relative`,
        )
        console.log(
            `bookings: ${slotRows.rowCount} slots → 24h, ${renamedBarber.rowCount} barber names fixed, ${deletedBookings.rowCount} test rows deleted`,
        )

        const lotion = await client.query(
            "SELECT branch_id, price FROM inventory_items WHERE name = 'nivea men lotion' AND price < 1000",
        )
        if ((lotion.rowCount ?? 0) > 0) {
            console.warn(
                "⚠ 'nivea men lotion' is priced at MK456 — looks like a typo, but the real price isn't recorded anywhere. Fix it via the owner inventory panel.",
            )
        }
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
        await pool.end()
    }
}

main().catch((error) => {
    console.error("Cleanup failed:", error)
    process.exit(1)
})
