import { fileURLToPath } from "node:url"
import { loadEnv } from "vite"

// Refuses a production build that would point the site at a local API: npm run build:prod

const webDir = fileURLToPath(new URL("..", import.meta.url))
const env = { ...loadEnv("production", webDir, ""), ...process.env }
const apiBase = env.VITE_API_BASE

if (!apiBase) {
    console.error("VITE_API_BASE is not set. A production build needs the real API URL, e.g. https://api.example.com/api")
    process.exit(1)
}
if (apiBase.includes("localhost") || apiBase.includes("127.0.0.1")) {
    console.error(`VITE_API_BASE is "${apiBase}", which points at localhost. A production build needs the real API URL.`)
    process.exit(1)
}
