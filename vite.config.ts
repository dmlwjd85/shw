import { defineConfig } from 'vitest/config';

// GitHub Pages 프로젝트 사이트: https://dmlwjd85.github.io/shw/
export default defineConfig({
  base: '/shw/',
  plugins: [{
    name: 'playground-start',
    transformIndexHtml: {
      order: 'post' as const,
      handler(html: string) {
        if (!html.includes('bichum-trial.js')) return html;
        return html.replace(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g,
        (_, url) => '<script type="module">if (window.bichumReady) await window.bichumReady; await import(' + JSON.stringify(url) + ')</script>');
      },
    },
  }],
  build: { rollupOptions: { input: ['index.html', 'packs.html'] } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
