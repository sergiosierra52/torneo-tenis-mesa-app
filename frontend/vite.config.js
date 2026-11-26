import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // En desarrollo, las llamadas a /api se envían al backend
    proxy: { '/api': { target: process.env.VITE_BACKEND || 'http://localhost:3001', changeOrigin: true } }
  },
  test: { environment: 'jsdom', globals: true, testTimeout: 30000 }
});
