import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // no CI do GitHub Pages, DEPLOY_BASE=/songlesser/
  base: process.env.DEPLOY_BASE ?? '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Songlesser',
        short_name: 'Songlesser',
        description: 'Adivinhe a música ouvindo trechos de décimos de segundo.',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#121212',
        theme_color: '#121212',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // só o shell do app; áudio e APIs externas sempre vêm da rede
        globPatterns: ['**/*.{js,css,html,png,svg}'],
        navigateFallbackDenylist: [/^\/callback/],
      },
    }),
  ],
  server: {
    host: '127.0.0.1', // a redirect URI do Spotify usa 127.0.0.1 (localhost não é mais aceito)
    port: 5173,
    strictPort: true, // a redirect URI do Spotify aponta para 5173
  },
});
