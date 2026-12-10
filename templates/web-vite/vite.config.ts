import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createThemeScript } from '@studio/monodot-react/theme'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      // Apply the saved theme before first paint (no dark/light flash). The /theme entry has no React,
      // so it is safe to import here. Pass { fallback: 'system' } to follow the OS when nothing is saved
      // (and use useTheme({ fallback: 'system' }) in the app).
      name: 'monodot-theme',
      transformIndexHtml: (html) => html.replace('</head>', `<script>${createThemeScript()}</script>\n  </head>`),
    },
  ],
  // Keep Monodot's self-hosted font files as separate, cacheable assets.
  build: { assetsInlineLimit: 0 },
})
