import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev-only proxy (ignored by `vite build` / production).
// Defaults to live hnpeek.com so Dissected works with `npm run dev` alone; override with VITE_API_PROXY=http://localhost:8787 for local Wrangler.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: process.env.VITE_API_PROXY || 'https://hnpeek.com', changeOrigin: true },
    },
  },
});
