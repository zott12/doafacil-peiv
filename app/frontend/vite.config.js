import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// PWA: manifest + service worker gerado pelo Workbox.
// - App shell (HTML/JS/CSS/ícones) fica em cache para abrir offline.
// - Listagens de campanhas e relatórios: NetworkFirst (tenta a rede, cai pro cache).
// - Rotas autenticadas e POST/PATCH nunca são cacheadas.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'DoaFácil — Doações da comunidade',
        short_name: 'DoaFácil',
        description: 'Encontre campanhas de instituições da sua cidade, registre sua doação e acompanhe a entrega.',
        lang: 'pt-BR',
        dir: 'ltr',
        start_url: '/?origem=pwa',
        scope: '/',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        orientation: 'portrait',
        background_color: '#faf7f2',
        theme_color: '#0f5e4f',
        categories: ['social', 'lifestyle'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Campanhas', url: '/campanhas', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Minhas doações', url: '/minhas-doacoes', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        ],
        screenshots: [
          { src: '/screenshots/mobile.png', sizes: '390x844', type: 'image/png', form_factor: 'narrow', label: 'Campanhas no celular' },
          { src: '/screenshots/desktop.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'Campanhas no computador' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url, request }) =>
              request.method === 'GET' && /\/api\/v1\/(campanhas|instituicoes|relatorios)(\/\d+)?(\?.*)?$/.test(url.pathname + url.search) && !url.pathname.includes('/minhas'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-publica',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 3 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: { cacheName: 'imagens', expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' },
  },
  preview: {
    port: 4173,
    proxy: { '/api': 'http://localhost:8080' },
  },
  test: { environment: 'jsdom' },
});
