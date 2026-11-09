import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Makes every motion/react animation in the app respect the OS-level
        prefers-reduced-motion setting, without touching each animation site. */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
)

// Installable PWA: only in production builds, so the dev server's hot reload is untouched.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Failure is safe to ignore: the app works exactly as before without a worker,
    // it just isn't installable or offline-aware.
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
