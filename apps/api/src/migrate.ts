import { pool } from "./config/db"
import { migrateAuth } from "./modules/auth/auth.migration"
import { migrateBookings } from "./modules/bookings/bookings.migration"
import { migratePayments } from "./modules/payments/payments.migration"
import { migrateInventory } from "./modules/inventory/inventory.migration"
import { migrateRestock } from "./modules/restock/restock.migration"
import { migrateOrders } from "./modules/orders/orders.migration"
import { migrateStaff, migrateBarbers } from "./modules/staff/staff.migration"
import { migrateQueue } from "./modules/queue/queue.migration"
import { migrateSettings } from "./modules/settings/settings.migration"
import { migrateGallery } from "./modules/gallery/gallery.migration"
import { migrateServicePhotos } from "./modules/service-photos/service-photos.migration"
import { migrateServices } from "./modules/services/services.migration"
import { migrateAudit } from "./modules/audit/audit.migration"
import { migrateAnalytics } from "./modules/analytics/analytics.migration"
import { migrateBranchDays } from "./modules/branch-days/branch-days.migration"

// Runs all module migrations in order: npm run migrate

async function migrate() {
    await migrateAuth()
    await migrateBookings()
    await migratePayments()
    await migrateInventory()
    await migrateRestock()
    await migrateOrders()
    await migrateStaff()
    await migrateBarbers()
    await migrateQueue()
    await migrateSettings()
    await migrateGallery()
    await migrateServicePhotos()
    await migrateServices()
    await migrateAudit()
    await migrateAnalytics()
    await migrateBranchDays()
    await pool.end()
}

migrate().catch((error) => {
    console.error("Migration failed:", error)
    process.exit(1)
})
