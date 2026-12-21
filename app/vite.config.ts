import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const basePath = process.env.VITE_BASE_PATH ?? '/';

export default defineConfig({
  base: basePath,
  resolve: {
    alias: {
      '@models': path.resolve(__dirname, 'src/models'),
      '@logic': path.resolve(__dirname, 'src/logic'),
      '@wire': path.resolve(__dirname, 'src/wire'),
      '@adapters': path.resolve(__dirname, 'src/adapters'),
      '@controllers': path.resolve(__dirname, 'src/controllers'),
      '@diplomat': path.resolve(__dirname, 'src/diplomat'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'icons-vendor': ['lucide-react'],
          'storage-zod': ['zod', 'idb'],
          'arrakis-map-data': [
            path.resolve(__dirname, 'src/logic/arrakis_map_data.ts'),
          ],
          'bot-catalog-data': [
            path.resolve(__dirname, 'src/logic/bot_cards_catalog.ts'),
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'favicon-32x32.png',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      manifest: {
        id: basePath,
        name: 'Dune: War for Arrakis — Mahdi Solo',
        short_name: 'Mahdi Solo',
        description:
          'Assistente offline para o modo solo Mahdi de Dune: War for Arrakis',
        lang: 'pt-BR',
        theme_color: '#1c140d',
        background_color: '#120d08',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        start_url: basePath,
        scope: basePath,
        categories: ['games', 'entertainment', 'utilities'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,json,woff,woff2}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
    }),
  ],
});
