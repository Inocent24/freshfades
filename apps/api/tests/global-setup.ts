import { Client } from "pg"

// Creates the separate test database and pins its session time zone to UTC, which
// proves the Blantyre pay-week logic doesn't depend on the database time zone.
export default async function setup() {
    const client = new Client({ connectionString: "postgresql://localhost:5432/postgres" })
    await client.connect()
    try {
        const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = 'freshfades_test'")
        if (exists.rowCount === 0) await client.query("CREATE DATABASE freshfades_test")
        await client.query("ALTER DATABASE freshfades_test SET timezone TO 'UTC'")
    } finally {
        await client.end()
    }
}
