import { defineConfig } from 'vite';

// SHARE=1 (set by scripts/build-standalone.mjs): one JS file, no split chunks, so the single-file preview has the
// lazily imported 3D loader inside it too
export default defineConfig({
  server: { host: false, allowedHosts: ["born-packs-broadcast-assumed.trycloudflare.com"] },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 800,
    rollupOptions: process.env.SHARE ? { output: { inlineDynamicImports: true } } : {},
  },
});
