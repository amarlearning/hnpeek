import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// /api runs in the Worker: start `npm run preview` (wrangler dev on :8787) alongside `npm run dev`.
export default defineConfig({ plugins: [react()], server: { proxy: { '/api': 'http://localhost:8787' } } });
