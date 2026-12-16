/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  server: { port: 5201, proxy: { '/api': 'http://localhost:5202' } },
  test: { globals: true, environment: 'node' },
});
