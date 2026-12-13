import { defineConfig } from 'vitest/config';

// GitHub Pages 프로젝트 사이트: https://dmlwjd85.github.io/shw/
export default defineConfig({
  base: '/shw/',
  build: { rollupOptions: { input: ['index.html', 'packs.html'] } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
