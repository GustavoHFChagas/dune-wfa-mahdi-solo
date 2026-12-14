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
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Dune: War for Arrakis — Mahdi Solo',
        short_name: 'Mahdi Solo',
        description: 'Assistente offline para o modo solo Mahdi de Dune: War for Arrakis',
        theme_color: '#1c140d',
        background_color: '#120d08',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: basePath,
        scope: basePath,
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,json,woff2}'],
      },
    }),
  ],
});
