import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // mode demo: satu file HTML dengan data contoh, tanpa PWA
    mode === 'demo' ? viteSingleFile() : VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Bunny & Cow',
        short_name: 'Bunny & Cow',
        description: 'Pengeluaran dan Pemasukan Pasutri Imut',
        theme_color: '#A8276B',
        background_color: '#FFDFD6',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        orientation: 'portrait',
        // Android: teks dari aplikasi lain bisa dibagikan langsung ke sini
        share_target: { action: '/', method: 'GET', params: { title: 'judul', text: 'catat' } },
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/maskable-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
    }),
  ],
}))
