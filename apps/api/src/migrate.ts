import { pool } from "./config/db"
import { migrateAuth } from "./modules/auth/auth.migration"
import { migrateBookings } from "./modules/bookings/bookings.migration"
import { migratePayments } from "./modules/payments/payments.migration"
import { migrateInventory } from "./modules/inventory/inventory.migration"
import { migrateOrders } from "./modules/orders/orders.migration"
import { migrateStaff } from "./modules/staff/staff.migration"
import { migrateQueue } from "./modules/queue/queue.migration"

// Runs all module migrations in order: npm run migrate

async function migrate() {
    await migrateAuth()
    await migrateBookings()
    await migratePayments()
    await migrateInventory()
    await migrateOrders()
    await migrateStaff()
    await migrateQueue()
    await pool.end()
}

migrate().catch((error) => {
    console.error("Migration failed:", error)
    process.exit(1)
})
