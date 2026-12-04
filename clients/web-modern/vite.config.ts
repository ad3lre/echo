import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import { gifUnfurlPlugin } from './vite/gifUnfurlPlugin';

const BASE = '/modern/';

/** Inject Inter preload once Vite knows the hashed font URL. */
function interFontPreloadPlugin(): Plugin {
  return {
    name: 'echo-inter-font-preload',
    transformIndexHtml(html, ctx) {
      const bundle = ctx.bundle;
      if (!bundle) return html;
      const font = Object.values(bundle).find(
        (item) =>
          item.type === 'asset' &&
          typeof item.fileName === 'string' &&
          /InterVariable(?!-Italic)/.test(item.fileName) &&
          item.fileName.endsWith('.woff2'),
      );
      if (!font || font.type !== 'asset') return html;
      const href = `${BASE}${font.fileName}`;
      const tag = `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`;
      return html.replace('</head>', `    ${tag}\n  </head>`);
    },
  };
}

export default defineConfig(({ command }) => {
  // Production purity: demo fallback is compile-time disabled unless explicitly
  // opted in via env. Dev server keeps opt-in enabled for local smoke tests.
  const demoEnabled =
    process.env.VITE_ECHO_DEMO === '1' ||
    (command === 'serve' && process.env.VITE_ECHO_DEMO !== '0');

  return {
    base: BASE,
    define: {
      __ECHO_DEMO_ENABLED__: JSON.stringify(demoEnabled),
    },
    plugins: [react(), gifUnfurlPlugin(), interFontPreloadPlugin()],
    server: {
      port: 5181,
      host: '127.0.0.1',
      strictPort: true,
      proxy: {
        '/api': { target: 'http://127.0.0.1:3000', changeOrigin: true },
        '/socket.io': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
          ws: true,
        },
      },
    },
    preview: {
      port: 4181,
      host: '127.0.0.1',
      strictPort: true,
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      target: 'es2022',
      assetsInlineLimit: 0,
      modulePreload: {
        resolveDependencies(filename, deps) {
          if (!filename.includes('index-')) return deps;
          return deps.filter(
            (dep) =>
              dep.includes('react-vendor') || /\/index-[^/]+\.js$/.test(dep),
          );
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react-dom')) return 'react-vendor';
            if (id.includes('node_modules/react/')) return 'react-vendor';
            if (id.includes('node_modules/scheduler')) return 'react-vendor';
            if (
              id.includes('node_modules/marked') ||
              id.includes('node_modules/dompurify') ||
              id.includes('node_modules/twemoji')
            ) {
              return 'markdown';
            }
            if (id.includes('node_modules/lucide-react')) return 'icons-lucide';
            if (id.includes('node_modules/boring-avatars')) return 'avatars';
            if (id.includes('/channel-icons/iconCatalog'))
              return 'icon-catalog';
          },
        },
      },
    },
  };
});
