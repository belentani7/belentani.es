import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const page = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // Rutas relativas: el mismo build sirve en raiz, en subcarpeta y desde file://
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2022',
    assetsInlineLimit: 2048,
    rollupOptions: {
      input: {
        artista: page('./index.html'),
        universo: page('./universo/index.html'),
        lab: page('./lab/index.html'),
      },
    },
  },
  server: {
    port: 4174,
    strictPort: true,
  },
});
