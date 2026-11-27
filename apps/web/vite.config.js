import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// В dev-режиме запросы /api и /media проксируются на Django (runserver на 8000)
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8000',
      '/media': 'http://127.0.0.1:8000',
    },
  },
});
