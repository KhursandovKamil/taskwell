import { defineConfig } from 'vitest/config';
import path from 'node:path';

const APP_ROOT = path.resolve(__dirname);

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(APP_ROOT, 'src'),
      '@modules': path.resolve(APP_ROOT, 'src/modules'),
      '@store': path.resolve(APP_ROOT, 'src/store'),
      '@ui': path.resolve(APP_ROOT, 'src/ui'),
      '@api': path.resolve(APP_ROOT, 'src/api'),
      '@sagas': path.resolve(APP_ROOT, 'src/sagas'),
      '@types': path.resolve(APP_ROOT, 'src/types'),
      '@consts': path.resolve(APP_ROOT, 'src/consts'),
      '@hooks': path.resolve(APP_ROOT, 'src/hooks'),
      '@config': path.resolve(APP_ROOT, 'src/config'),
      '@utils': path.resolve(APP_ROOT, 'src/utils'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
