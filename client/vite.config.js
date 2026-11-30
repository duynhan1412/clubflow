import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Forward relative /api requests to the local Node mock in both dev and preview.
const apiProxy = {
  '/api': {
    target: 'http://localhost:3001',
    changeOrigin: true,
  },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
});
