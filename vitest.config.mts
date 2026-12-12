import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    env: { LOG_LEVEL: 'silent' },
    coverage: {
      provider: 'v8',
      include: ['src/shared/kernel/**/*.ts', 'src/modules/*/{domain,application}/**/*.ts'],
      exclude: ['**/index.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
        'src/shared/kernel/**/*.ts': {
          statements: 80,
          branches: 80,
          functions: 80,
          lines: 80,
          perFile: true,
        },
        'src/modules/*/{domain,application}/**/*.ts': {
          statements: 80,
          branches: 80,
          functions: 80,
          lines: 80,
          perFile: true,
        },
      },
    },
  },
});
