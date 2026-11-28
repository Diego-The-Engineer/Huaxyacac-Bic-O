import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// SENIOR-NOTE: en desarrollo, Vite reenvía /api al backend -> mismo origen, sin problemas de CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:8080' },
  },
});
