import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mockApi from './mock-api.js';

// В dev-режиме запросы /api и /media проксируются на Django (runserver на 8000).
// `npm run mock` — вместо Django фейковый API в памяти (см. mock-api.js).
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'mock' && mockApi()],
  server: {
    proxy: mode === 'mock' ? undefined : {
      '/api': 'http://127.0.0.1:8000',
      '/media': 'http://127.0.0.1:8000',
    },
  },
}));
