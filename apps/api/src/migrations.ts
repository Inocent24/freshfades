import { migrateAuth } from "./modules/auth/auth.migration"
import { migrateBookings } from "./modules/bookings/bookings.migration"
import { migratePayments } from "./modules/payments/payments.migration"
import { migrateInventory } from "./modules/inventory/inventory.migration"
import { migrateExpenses } from "./modules/expenses/expenses.migration"
import { migrateRestock } from "./modules/restock/restock.migration"
import { migrateOrders } from "./modules/orders/orders.migration"
import { migrateStaff, migrateBarbers } from "./modules/staff/staff.migration"
import { migrateCommissionPayouts } from "./modules/commission-payouts/commission-payouts.migration"
import { migrateQueue } from "./modules/queue/queue.migration"
import { migrateSettings } from "./modules/settings/settings.migration"
import { migrateGallery } from "./modules/gallery/gallery.migration"
import { migrateServicePhotos } from "./modules/service-photos/service-photos.migration"
import { migrateServices } from "./modules/services/services.migration"
import { migrateAudit } from "./modules/audit/audit.migration"
import { migrateAnalytics } from "./modules/analytics/analytics.migration"
import { migrateBranchDays } from "./modules/branch-days/branch-days.migration"
import { migrateShiftReports } from "./modules/shift-reports/shift-reports.migration"
import { migrateFiles } from "./modules/files/files.migration"

/** Runs all module migrations in order (does not close the pool). */
export async function runMigrations() {
    await migrateAuth()
    await migrateBookings()
    await migrateInventory()
    await migrateExpenses()
    await migrateRestock()
    await migrateOrders()
    // After orders (and inventory): payments reference product_orders / inventory_items.
    await migratePayments()
    await migrateStaff()
    await migrateBarbers()
    await migrateCommissionPayouts()
    await migrateQueue()
    await migrateSettings()
    await migrateGallery()
    await migrateServicePhotos()
    await migrateServices()
    await migrateAudit()
    await migrateAnalytics()
    await migrateBranchDays()
    await migrateShiftReports()
    await migrateFiles()
}
