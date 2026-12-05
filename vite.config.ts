import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// `vite preview` sends the same security headers as production (vercel.json), so the e2e suite runs under the real CSP.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: { headers: { key: string; value: string }[] }[];
};
const securityHeaders = Object.fromEntries((vercel.headers[0]?.headers ?? []).map((h) => [h.key, h.value]));

export default defineConfig({
  preview: { headers: securityHeaders },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Poshra — order desk for social sellers',
        short_name: 'Poshra',
        description: 'Paste a customer chat, get a structured order. Works offline.',
        theme_color: '#093d31',
        background_color: '#f8f2e4',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallback: '/index.html' },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Libraries change far less often than app code: separate files let returning visitors keep them cached.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[/]+(react|react-dom|react-router|scheduler)[/]+/, priority: 2 },
            { name: 'vendor', test: /node_modules/, priority: 1 },
          ],
        },
      },
    },
  },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
