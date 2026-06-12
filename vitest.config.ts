import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@rent-vs-buy/calculations': path.resolve(
        __dirname,
        'packages/calculations/src/index.ts',
      ),
      '@rent-vs-buy/comparison-engine': path.resolve(
        __dirname,
        'packages/comparison-engine/src/index.ts',
      ),
      '@rent-vs-buy/types': path.resolve(__dirname, 'packages/types/src/index.ts'),
      'server-only': path.resolve(__dirname, 'tests/server-only-shim.ts'),
      '@': path.resolve(__dirname, 'apps/web/src'),
    },
  },
});
