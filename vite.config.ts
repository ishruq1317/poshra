import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// GitHub Pages serves the app under /<repo>/; every other host serves it from the root.
const base = process.env.BASE_PATH ?? '/';

// Static hosts such as GitHub Pages cannot send response headers, so the policy ships inside the built page.
// It blocks inline and third-party scripts and any network call that is not to the app's own origin.
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
const cspMeta: Plugin = {
  name: 'csp-meta',
  apply: 'build', // the dev server needs inline scripts for hot reload
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
};

export default defineConfig({
  base,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    cspMeta,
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
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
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
