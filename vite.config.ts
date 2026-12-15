import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

function git(cmd: string, fallback: string) {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || fallback
  } catch {
    return fallback
  }
}

// Numero di build = numero di commit + 1 (la build include le modifiche non ancora committate)
const commits = Number(git('git rev-list --count HEAD', '0'))
const BUILD_NUMBER = process.env.BUILD_NUMBER ? Number(process.env.BUILD_NUMBER) : commits + 1
const BUILD_HASH = git('git rev-parse --short HEAD', 'local')
const BUILD_DATE = new Date().toISOString()

export default defineConfig({
  base: '/FITB-Companion/',
  define: {
    __BUILD_NUMBER__: JSON.stringify(BUILD_NUMBER),
    __BUILD_HASH__: JSON.stringify(BUILD_HASH),
    __BUILD_DATE__: JSON.stringify(BUILD_DATE),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'FITB Companion',
        short_name: 'FITB',
        description: 'Il taccuino del Presidente per Football in the Box',
        lang: 'it',
        theme_color: '#0b1f17',
        background_color: '#0b1f17',
        display: 'standalone',
        start_url: '/FITB-Companion/',
        scope: '/FITB-Companion/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { cleanupOutdatedCaches: true },
    }),
  ],
})
