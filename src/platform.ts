// 스토어 앱(Capacitor)으로 빌드할 때만 true. `vite build --mode app`에서 정해지고
// 웹 빌드에서는 false라서 앱 전용 코드는 실행되지 않는다.
// 앱 전용 모듈을 불러오는 곳(src/main.ts의 device)은 이 값을 거치지 않고 같은 조건을 직접 쓴다.
// 그래야 웹 빌드에서 그 모듈이 통째로 빠진다.
export const isApp = import.meta.env.MODE === "app";
