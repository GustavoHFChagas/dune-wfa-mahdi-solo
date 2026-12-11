import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@models': path.resolve(__dirname, 'src/models'),
      '@logic': path.resolve(__dirname, 'src/logic'),
      '@wire': path.resolve(__dirname, 'src/wire'),
      '@adapters': path.resolve(__dirname, 'src/adapters'),
      '@controllers': path.resolve(__dirname, 'src/controllers'),
      '@diplomat': path.resolve(__dirname, 'src/diplomat'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/logic/**/*.ts', 'src/adapters/**/*.ts'],
    },
  },
});
