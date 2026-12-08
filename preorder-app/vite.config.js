import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In local dev, /api is served by scripts/dev-api.mjs on port 8788.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8788' } },
});
