/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          const normalized = id.replace(/\\/g, '/');

          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }

          if (
            normalized.includes('/node_modules/lucide-react/') ||
            normalized.includes('/node_modules/canvas-confetti/') ||
            normalized.includes('/node_modules/lz-string/')
          ) {
            return 'vendor-ui';
          }

          if (/\/src\/data\/module0[1-5]Data(?:\.[jt]sx?)?$/.test(normalized)) {
            return 'curriculum-sec0';
          }

          if (/\/src\/data\/module(?:0[6-9]|10)Data(?:\.[jt]sx?)?$/.test(normalized)) {
            return 'curriculum-sec1';
          }

          if (/\/src\/data\/module1[1-5]Data(?:\.[jt]sx?)?$/.test(normalized)) {
            return 'curriculum-sec2';
          }

          if (/\/src\/data\/moduleR\d+Data(?:\.[jt]sx?)?$/.test(normalized)) {
            return 'curriculum-red';
          }

          if (/\/src\/data\/moduleB\d+Data(?:\.[jt]sx?)?$/.test(normalized)) {
            return 'curriculum-blue';
          }

          if (/\/src\/data\/moduleP\d+Data(?:\.[jt]sx?)?$/.test(normalized)) {
            return 'curriculum-purple';
          }

          if (/\/src\/data\/(?:roadmapData|incidentsData|blitzData)(?:\.[jt]sx?)?$/.test(normalized)) {
            return 'roadmap-data';
          }

          return undefined;
        },
      },
    },
  },
  server: {
    open: true, // Автоматически открывать браузер при запуске
    host: true, // Доступ с мобильных устройств в локальной сети
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
  },
})
