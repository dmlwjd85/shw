# shw

[https://dmlwjd85.github.io/shw/](https://dmlwjd85.github.io/shw/)

Vite와 TypeScript로 만든 정적 사이트입니다. 첫 화면은 제목 `shw`와 준비 중 안내만 보여 줍니다. 앞으로 무엇을 만들지는 아직 정해지지 않았습니다.

GitHub Pages 프로젝트 사이트로 배포하므로 자산 경로는 `/shw/`를 기준으로 합니다.

## 개발

Node.js 22가 필요합니다.

```bash
npm install
npm run dev
```

개발 서버 주소는 [http://localhost:5173/shw/](http://localhost:5173/shw/)입니다. `vite.config.ts`의 `base`가 `/shw/`라서 루트 경로가 아닙니다.

## 테스트

```bash
npm test
```

Vitest가 `src/**/*.test.ts`를 한 번 실행하고 끝납니다.

## 빌드

```bash
npm run build
npm run preview
```

미리보기는 [http://localhost:4173/shw/](http://localhost:4173/shw/)입니다. `dist/index.html`의 스크립트와 스타일 주소는 `/shw/`로 시작합니다.

## 배포

Pages 소스는 이미 GitHub Actions(`build_type=workflow`)입니다.

1. 작업은 브랜치에서 하고 풀 리퀘스트를 엽니다.
2. CI 워크플로가 풀 리퀘스트와 push에서 `npm test`와 `npm run build`를 실행합니다.
3. `main`에 머지되면 배포 워크플로가 다시 테스트·빌드한 뒤 `actions/deploy-pages`로 GitHub Pages에 올립니다.
4. 배포 주소는 [https://dmlwjd85.github.io/shw/](https://dmlwjd85.github.io/shw/)입니다.

배포 워크플로는 `pages: write`, `id-token: write` 권한과 `pages` concurrency 그룹을 사용합니다. 진행 중인 배포는 취소하지 않습니다.
