import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const base = process.env.VITE_BASE_PATH || './';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/favicon.svg', 'icons/apple-touch-icon.svg', 'icons/icon-192.svg', 'icons/icon-512.svg'],
      manifest: {
        name: 'Global Copy Studio · 全球化文案裂变工作台',
        short_name: 'Global Copy',
        description: '本地优先、跨文化、多平台的全球化营销文案裂变工作台 PWA',
        theme_color: '#1d4ed8',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: './',
        scope: './',
        lang: 'zh-CN',
        icons: [
          {
            src: 'icons/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: 'icons/icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,json,woff2}'],
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024
      }
    })
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'dexie', 'lucide-react'],
          datasets: [
            './src/data/markets/north-america.json',
            './src/data/markets/europe.json',
            './src/data/markets/east-asia.json',
            './src/data/markets/southeast-asia.json',
            './src/data/markets/other-intl.json',
            './src/data/platforms/overseas.json',
            './src/data/platforms/domestic.json',
            './src/data/industries/industries.json',
            './src/data/industries/glossary-home-trade.json',
            './src/data/industries/glossary-consumer-tech.json',
            './src/data/templates/hooks.json',
            './src/data/templates/ctas.json',
            './src/data/templates/global-comparisons.json',
            './src/data/dictionaries/replacements.json'
          ]
        }
      }
    }
  }
});
