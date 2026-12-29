import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {visualizer} from 'rollup-plugin-visualizer';

const libarchiveVersion: string = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, 'node_modules/libarchive.js/package.json'), 'utf8'),
).version;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      visualizer({
        open: false,
        gzipSize: true,
        filename: 'stats.html',
      }),
      VitePWA({
        registerType: 'prompt',
        includeAssets: [],
        includeManifestIcons: false,
        manifest: {
          id: '/',
          name: 'Blue Codet',
          short_name: 'Blue Codet',
          description: 'Doctor de Seguridad, Doctor Legal, Aprende, Navaja y Contención. Suite gratuita que funciona 100% sin conexión.',
          lang: 'es',
          theme_color: '#1E5FC9',
          background_color: '#F4F8FC',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
          globIgnores: ['**/*.md', '**/*.py', '**/assets/aistudio/**', '**/assets/firebase-sdk-*.js', 'vendor/libarchive/**', 'health.json', 'og-image.png'],
          navigateFallbackDenylist: [/^\/health\.json$/, /^\/robots\.txt$/, /^\/bolsa\//, /^\/api\//],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({url, sameOrigin}) => sameOrigin && url.pathname.startsWith('/vendor/libarchive/'),
              handler: 'CacheFirst',
              options: {
                cacheName: `libarchive-v${libarchiveVersion}`,
                cacheableResponse: {
                  statuses: [200],
                },
                expiration: {
                  maxEntries: 6,
                },
              },
            },
            {
              urlPattern: ({url, sameOrigin}) => sameOrigin && url.pathname === '/cosmos.webp',
              handler: 'CacheFirst',
              options: {
                cacheName: 'cosmos-bg-v1',
                cacheableResponse: {
                  statuses: [200],
                },
                expiration: {
                  maxEntries: 2,
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // libarchive.js includes an unused fallback `new URL("./worker-bundle.js", import.meta.url)`
      // that causes Vite to emit a duplicate 60 KB worker in dist/assets/, while archiveReader.ts
      // always loads /vendor/libarchive/worker-bundle.js (right next to libarchive.wasm).
      {
        name: 'drop-duplicate-libarchive-worker',
        apply: 'build',
        generateBundle(_options, bundle): void {
          for (const key of Object.keys(bundle)) {
            if (/^assets\/worker-bundle-.*\.js$/.test(key)) {
              delete bundle[key];
            }
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'qrcode'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      target: 'es2022',
      modulePreload: {polyfill: false},
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'firebase-sdk';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
