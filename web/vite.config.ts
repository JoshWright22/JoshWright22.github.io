import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The client bundle lands in dist/app; prerender.mjs writes one HTML file per route into the repo root.
// publicDir is off: images and clips are served from the repo's own /assets.
export default defineConfig({
    plugins: [react(), tailwindcss()],
    base: '/',
    publicDir: false,
    build: { outDir: 'dist', assetsDir: 'app', emptyOutDir: true },
    ssr: { noExternal: ['lenis', 'gsap', '@gsap/react'] }
});
