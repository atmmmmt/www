import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Hawih React app.
// - `public/` holds the original site assets (assets/, uc-assets/, vendor/) copied verbatim.
// - Page bodies live as raw .html partials under src/pages and are imported with `?raw`.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2000,
  },
});
