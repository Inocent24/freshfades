import { defineConfig, mergeConfig } from 'vite'
import base from './vite.config.ts'

// Used only by the Docker dev container (compose.dev.yaml). Bind mounts from
// macOS don't reliably deliver file events, so poll. Native `npm run dev` keeps
// using vite.config.ts untouched.
export default mergeConfig(
  base,
  defineConfig({
    server: {
      host: '0.0.0.0',
      watch: { usePolling: true, interval: 300 },
    },
  }),
)
