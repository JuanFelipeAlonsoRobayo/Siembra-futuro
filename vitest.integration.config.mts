import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['tests/integration/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['tests/integration/global-setup.ts'],
    // Las pruebas comparten la misma base de datos: se ejecutan en serie.
    fileParallelism: false,
    testTimeout: 15_000,
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ?? 'postgres://siembra:siembra@localhost:54329/siembra',
      LOG_LEVEL: 'silent',
    },
  },
});
