import { playCatalog } from './src/play-products.ts';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// 웹: GitHub Pages 프로젝트 사이트 https://dmlwjd85.github.io/shw/ (base '/shw/', dist)
// 스토어 앱: `vite build --mode app`으로 빌드해 Capacitor가 담아 가는 묶음 (base './', dist-app)
export default defineConfig(({ mode }) => {
  const app = mode === 'app';
  const preview = app && loadEnv(mode, '.', 'VITE_').VITE_PACK_PREVIEW === '1';
  return {
    base: app ? './' : '/shw/',
    // 상품 구성안 페이지(packs.html)는 검토용이라 웹에만 싣고 앱 묶음에는 넣지 않는다.
    build: app
      ? { outDir: 'dist-app' }
      : { rollupOptions: { input: ['index.html', 'packs.html'] } },
    plugins: app
      ? [
          {
            name: 'shw-app-html',
            generateBundle() {
              if (preview) return;
              this.emitFile({
                type: 'asset',
                fileName: 'play-products.json',
                source: JSON.stringify(playCatalog, null, 2),
              });
            },
            // 앱에서는 상태 표시줄과 내비게이션 바 자리를 네이티브가 비워 주도록
            // viewport-fit=cover를 뺀다. 넣어 두면 화면이 그 아래까지 깔린다.
            transformIndexHtml: (html: string) =>
              html.replace(', viewport-fit=cover', ''),
          },
        ]
      : [],
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
