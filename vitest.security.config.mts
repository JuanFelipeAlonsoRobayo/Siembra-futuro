import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['tests/security/seguridad.test.ts'],
    environment: 'node',
    env: {
      LOG_LEVEL: 'silent',
      BASE_URL: process.env.BASE_URL?.startsWith('http')
        ? process.env.BASE_URL
        : 'http://localhost:3000',
      SECURITY_COMPOSE_PROJECT: process.env.SECURITY_COMPOSE_PROJECT || 'siembra-futuro',
    },
    fileParallelism: false,
    testTimeout: 15_000,
    reporters: ['default', ['json', { outputFile: 'docs/entregable-3/evidencia/seguridad-despues.json' }]],
  },
});
