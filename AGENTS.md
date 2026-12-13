# 에이전트 작업 지침

이 저장소에서 사람과 대화할 때는 한국어를 사용합니다.

## 작업 방식

- `main`에 직접 커밋하지 않습니다. 브랜치를 만들고 풀 리퀘스트를 엽니다.
- `npm test`가 통과하고 CI의 테스트와 빌드도 통과한 뒤에만 머지합니다.
- `main`에 머지되면 GitHub Actions가 GitHub Pages로 자동 배포합니다. 배포를 위해 따로 명령을 실행하지 않습니다.
- 배포 주소: https://dmlwjd85.github.io/shw/
- 사이트 `base`는 `/shw/`입니다. 자산 경로와 링크를 이 기준으로 유지합니다.
- 스토어 앱은 같은 코드를 `npm run build:app`(`base` `./`, 출력 `dist-app`)으로 빌드해 `android/`의 Capacitor 프로젝트에 담습니다. 앱에서만 달라지는 동작은 `src/platform.ts`의 `isApp`으로 가릅니다. 자세한 내용은 `docs/store.md`.
- 시리즈 목록과 상품 ID는 `src/volumes.ts`, 애드몹 ID는 `store.config.json`에 있습니다. 결제(`src/store.ts`)와 광고(`src/ads.ts`)는 스토어 앱에서만 불러옵니다. 광고는 아동 대상 설정을 유지하고 표지 화면 배너 하나만 둡니다.
- 스토어 제출, 서명 키, 결제는 저장소 주인이 직접 합니다. 키와 비밀번호를 저장소에 넣지 않습니다.
