import { defineConfig } from 'vite';

/**
 * `base` is the URL prefix assets are served from.
 *  - Local dev / generic static hosting: "./" (relative – works anywhere).
 *  - GitHub Pages project site: the CI workflow sets BASE_PATH="/<repo-name>/".
 * Routing is hash-based, so no server rewrite rules are needed on either.
 */
export default defineConfig({
  base: process.env.BASE_PATH || './',
  build: { outDir: 'dist', sourcemap: false },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
  },
});
