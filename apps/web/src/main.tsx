import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import './fonts.css'
import './index.css'
import App from './App.tsx'
import { preloadDashboard } from '@/lib/dashboard-pages'
import { currentRoute } from '@/lib/router'

function start() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {/* Makes every motion/react animation in the app respect the OS-level
          prefers-reduced-motion setting, without touching each animation site. */}
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </StrictMode>,
  )
}

// Opening a dashboard directly: fetch its code before the first render so it appears at once instead of
// behind a loading screen. Any failure still starts the app, which then shows its usual error handling.
const dashboardCode = preloadDashboard(currentRoute())
if (dashboardCode) dashboardCode.then(start, start)
else start()

// Installable PWA: only in production builds, so the dev server's hot reload is untouched.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Failure is safe to ignore: the app works exactly as before without a worker,
    // it just isn't installable or offline-aware.
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
