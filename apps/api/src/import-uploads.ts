import fs from "fs"
import path from "path"
import { pool } from "./config/db"
import { MIME_EXTENSIONS } from "./lib/upload"

// Copies local files under apps/api/uploads/** into the uploaded_files table (run `npm run migrate` first).
// Idempotent: paths already present are skipped. Point DATABASE_URL at Neon to move demo photos there:
//   npm run uploads:import

const UPLOADS_DIR = path.join(__dirname, "../uploads")

const MIME_BY_EXTENSION: Record<string, string> = {
    ...Object.fromEntries(Object.entries(MIME_EXTENSIONS).map(([mime, ext]) => [ext, mime])),
    ".jpeg": "image/jpeg",
}

function* walk(dir: string): Generator<string> {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) yield* walk(full)
        else if (entry.isFile()) yield full
    }
}

async function importUploads() {
    if (!fs.existsSync(UPLOADS_DIR)) {
        console.log(`No uploads folder at ${UPLOADS_DIR}; nothing to import.`)
        return
    }
    let inserted = 0
    let skipped = 0
    for (const file of walk(UPLOADS_DIR)) {
        const mime = MIME_BY_EXTENSION[path.extname(file).toLowerCase()]
        if (!mime) {
            console.log(`skip (not an image): ${file}`)
            skipped++
            continue
        }
        const publicPath = "/uploads/" + path.relative(UPLOADS_DIR, file).split(path.sep).join("/")
        const data = fs.readFileSync(file)
        const result = await pool.query(
            `INSERT INTO uploaded_files (path, mime_type, size_bytes, data) VALUES ($1, $2, $3, $4)
             ON CONFLICT (path) DO NOTHING`,
            [publicPath, mime, data.length, data],
        )
        if (result.rowCount) {
            inserted++
            console.log(`imported ${publicPath}`)
        } else {
            skipped++
        }
    }
    console.log(`Done: ${inserted} imported, ${skipped} skipped.`)
}

importUploads()
    .then(() => pool.end())
    .catch(async (error) => {
        console.error("Import failed:", error instanceof Error ? error.message : error)
        await pool.end().catch(() => {})
        process.exit(1)
    })
