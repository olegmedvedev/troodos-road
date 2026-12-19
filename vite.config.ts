import { defineConfig } from 'vite';

// relative base: the same build must work on GitHub Pages (/troodos-road/) and inside Capacitor
export default defineConfig({ base: './', server: { port: 5173, strictPort: true } });
