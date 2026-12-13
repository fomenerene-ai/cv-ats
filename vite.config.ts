import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

const ACCENT = '#1F3A5F';

export default defineConfig({
  base: '/cv-ats/',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 1500 },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'fonts/*.ttf'],
      manifest: {
        id: '/cv-ats/',
        name: 'CV ATS',
        short_name: 'CV ATS',
        description:
          'Créer, analyser et exporter des CV lisibles par les ATS. Hors ligne, sans compte.',
        lang: 'fr',
        start_url: '/cv-ats/',
        scope: '/cv-ats/',
        display: 'standalone',
        orientation: 'any',
        theme_color: ACCENT,
        background_color: '#F8FAFC',
        categories: ['productivity', 'business'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,ttf,json}'],
        // Moteur PDF et lecteur pdfjs : nécessaires hors ligne, plus gros que la limite par défaut.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
