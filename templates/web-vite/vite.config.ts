import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Keep Monodot's self-hosted font files as separate, cacheable assets.
  build: { assetsInlineLimit: 0 },
})
