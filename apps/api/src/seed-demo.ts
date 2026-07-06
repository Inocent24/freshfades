import { pool } from "./config/db"

// Seeds ~60 days of demo service-payment history per branch, so NeuralProphet
// has enough daily data points to fit (it needs >= 14). Idempotent — every
// row is tagged notes = 'demo-seed', which is also how a future cleanup would
// find them. Run via: npm run seed:demo

const BRANCH_IDS = ["mulanje", "salima-kamuzu", "salima-town"]
const SERVICE_NAMES = ["Haircut & Shave", "Beard Trim", "Hair Design", "Facial Steaming"]
const AMOUNTS = [5000, 8000, 10000, 12000, 15000, 18000]
const BARBER_IDS = ["chisomo", "kondwani", "takondwa"]
const PAYMENT_METHODS = ["mpamba", "airtel", "bank", "cash"]

const HISTORY_DAYS = 60

function randomInt(min: number, max: number): number {
    return min + Math.floor(Math.random() * (max - min + 1))
}

function randomFrom<T>(values: T[]): T {
    return values[randomInt(0, values.length - 1)]
}

/** Local midnight on the last day of the month before `reference`. */
function lastDayOfPreviousMonth(reference: Date): Date {
    return new Date(reference.getFullYear(), reference.getMonth(), 0)
}

/** A random time between 09:00 and 17:00 local, on the given day. */
function randomTimeOnDay(day: Date): Date {
    const result = new Date(day)
    result.setHours(randomInt(9, 16), randomInt(0, 59), randomInt(0, 59), 0)
    return result
}

async function seedDemo() {
    const existing = await pool.query<{ count: string }>(
        "SELECT COUNT(*) FROM payments WHERE notes = 'demo-seed'",
    )
    if (Number(existing.rows[0].count) > 0) {
        console.log("demo seed already present — skipping")
        await pool.end()
        return
    }

    const endDate = lastDayOfPreviousMonth(new Date())
    const startDate = new Date(endDate)
    startDate.setDate(startDate.getDate() - (HISTORY_DAYS - 1))

    const summary: Record<string, number> = {}
    let barberCursor = 0

    for (const branchId of BRANCH_IDS) {
        summary[branchId] = 0

        for (let offset = 0; offset < HISTORY_DAYS; offset++) {
            const day = new Date(startDate)
            day.setDate(day.getDate() + offset)

            // Mild weekly shape so weekly seasonality exists for the model: busier Fri/Sat.
            const dayOfWeek = day.getDay()
            const isBusyDay = dayOfWeek === 5 || dayOfWeek === 6
            const baseCount = randomInt(3, 7)
            const paymentCount = isBusyDay ? Math.round(baseCount * 1.5) : baseCount

            for (let i = 0; i < paymentCount; i++) {
                const barberId = BARBER_IDS[barberCursor % BARBER_IDS.length]
                barberCursor++

                await pool.query(
                    `INSERT INTO payments
                        (branch_id, cashier, customer_name, type, service_name, product_name, barber_id,
                         quantity, unit_price, total_amount, payment_method, reference_number, notes, created_at)
                     VALUES ($1, 'seed', 'Demo Customer', 'service', $2, NULL, $3, NULL, NULL, $4, $5, NULL, 'demo-seed', $6)`,
                    [
                        branchId,
                        randomFrom(SERVICE_NAMES),
                        barberId,
                        randomFrom(AMOUNTS),
                        randomFrom(PAYMENT_METHODS),
                        randomTimeOnDay(day),
                    ],
                )
                summary[branchId]++
            }
        }
    }

    for (const [branchId, count] of Object.entries(summary)) {
        console.log(`✓ ${branchId}: ${count} demo payments seeded`)
    }

    await pool.end()
}

seedDemo().catch((error) => {
    console.error("Demo seed failed:", error)
    process.exit(1)
})
