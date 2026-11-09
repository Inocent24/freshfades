import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { isRealDate } from "../../lib/booking-date"
import { resolveStrictListBranch } from "../../lib/scope"
import { branchName, METHOD_LABELS } from "../../constants/directory"
import { commissionReport, listPayments } from "../payments/payments.service"
import { logCommissionAccess, resolveCommissionRequest } from "../payments/commission-request"
import { listBookings } from "../bookings/bookings.service"
import { listItems } from "../inventory/inventory.service"

// Owner-facing CSV reports, generated from the payments and bookings tables.
// Managers are scoped to their own branch; owners may pass ?branchId=.

/** Revenue export dates and times are shown on the shop's clock, whatever the server's time zone. */
const SHOP_TIME_ZONE = "Africa/Blantyre"

function toCsv(header: string[], rows: (string | number)[][]): string {
    const escape = (cell: string | number) => {
        let value = String(cell)
        // Neutralize formula injection: several exported fields (customer name,
        // notes, service, barber) originate from public, unauthenticated booking
        // endpoints, and spreadsheet apps execute a leading =/+/-/@ as a formula.
        if (/^[=+\-@]/.test(value)) {
            value = `'${value}`
        }
        return `"${value.replace(/"/g, '""')}"`
    }
    return [header, ...rows].map((row) => row.map(escape).join(",")).join("\r\n")
}

function sendCsv(res: Response, filename: string, csv: string) {
    res.setHeader("Content-Type", "text/csv; charset=utf-8")
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`)
    res.send(csv)
}

interface ExportFilter {
    branchId?: string
    from?: string
    to?: string
}

function resolveFilter(req: Request): ExportFilter {
    const branchId = resolveStrictListBranch(req, req.query.branchId)
    const from = typeof req.query.from === "string" ? req.query.from : undefined
    const to = typeof req.query.to === "string" ? req.query.to : undefined
    for (const value of [from, to]) {
        if (value && !isRealDate(value)) {
            throw new ApiError(400, "from/to must be YYYY-MM-DD")
        }
    }
    return { branchId, from, to }
}

/** Row counts for the export cards — how many records each report covers. */
export async function summary(req: Request, res: Response, next: NextFunction) {
    try {
        const filter = resolveFilter(req)
        const [payments, bookings, items] = await Promise.all([
            listPayments(filter),
            listBookings(filter),
            listItems(filter.branchId),
        ])
        res.json({ payments: payments.length, appointments: bookings.length, inventory: items.length })
    } catch (error) {
        next(error)
    }
}

/** Every recorded payment (services and product sales) as CSV. */
export async function revenueCsv(req: Request, res: Response, next: NextFunction) {
    try {
        const filter = resolveFilter(req)
        const payments = await listPayments(filter)
        const csv = toCsv(
            ["Date", "Time", "Branch", "Type", "Customer", "Item", "Barber", "Amount (MK)", "Tip (MK)", "Method", "Reference", "Notes"],
            payments.map((payment) => {
                const date = new Date(payment.createdAt)
                const item = (payment.type === "service" ? payment.serviceName : payment.productName) ?? ""
                return [
                    date.toLocaleDateString("en-GB", { timeZone: SHOP_TIME_ZONE }),
                    date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: SHOP_TIME_ZONE }),
                    branchName(payment.branchId),
                    payment.type,
                    payment.customerName,
                    payment.quantity ? `${payment.quantity}× ${item}` : item,
                    payment.barberName || "—",
                    payment.totalAmount - payment.tipAmount,
                    payment.tipAmount,
                    METHOD_LABELS[payment.method] ?? payment.method,
                    payment.referenceNumber || "—",
                    payment.notes ?? "",
                ]
            }),
        )
        sendCsv(res, "freshfades-revenue.csv", csv)
    } catch (error) {
        next(error)
    }
}

/** Booked appointments as CSV. */
export async function appointmentsCsv(req: Request, res: Response, next: NextFunction) {
    try {
        const filter = resolveFilter(req)
        const bookings = await listBookings(filter)
        const csv = toCsv(
            ["Date", "Time", "Branch", "Client", "Phone", "Service", "Barber", "Price", "Status"],
            bookings.map((booking) => [
                // pg returns DATE columns as Date objects — normalize either shape.
                new Date(booking.bookingDate).toLocaleDateString("en-GB"),
                booking.timeSlot,
                branchName(booking.branchId),
                booking.customerName,
                booking.customerPhone || "—",
                booking.service,
                booking.barber,
                // Older bookings stored "MK10,000"; export prices without thousands separators like the app shows them.
                booking.price ? booking.price.replace(/MK\s+(?=\d)/g, "MK").replace(/(\d),(?=\d{3}\b)/g, "$1") : "—",
                booking.status,
            ]),
        )
        sendCsv(res, "freshfades-appointments.csv", csv)
    } catch (error) {
        next(error)
    }
}

/** Current stock snapshot per branch as CSV (date range does not apply). */
export async function inventoryCsv(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId } = resolveFilter(req)
        const items = await listItems(branchId)
        const csv = toCsv(
            ["Branch", "Product", "Category", "In Stock", "Sell Price (MK)"],
            items.map((item) => [branchName(item.branchId), item.name, item.category, item.stock, item.price]),
        )
        sendCsv(res, "freshfades-inventory.csv", csv)
    } catch (error) {
        next(error)
    }
}

/** Barber commission for a pay period as CSV; owners viewing all branches get per-branch subtotals. */
export async function commissionsCsv(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId, period } = resolveCommissionRequest(req)
        const report = await commissionReport({ branchId, from: period.from, to: period.to })
        await logCommissionAccess(req, "commission_exported", branchId, period)

        const body: (string | number)[][] = []
        for (const branch of report.branches) {
            for (const row of report.rows.filter((r) => r.branchId === branch.branchId)) {
                body.push([row.barberName, row.branchName, row.services, row.revenue, row.rate, row.commission, row.tips])
            }
            if (!branchId) body.push(["Subtotal", branch.branchName, branch.services, branch.revenue, "", branch.commission, branch.tips])
        }
        body.push(["Total", "", report.totals.services, report.totals.revenue, "", report.totals.commission, report.totals.tips])

        const csv = toCsv(["Barber", "Branch", "Services", "Revenue (MK)", "Rate (%)", "Commission (MK)", "Tips (MK)"], body)
        sendCsv(res, `freshfades-commission-${period.from}-to-${period.to}.csv`, csv)
    } catch (error) {
        next(error)
    }
}
