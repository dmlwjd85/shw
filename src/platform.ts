// 스토어 앱(Capacitor)으로 빌드할 때만 true. `vite build --mode app`에서 정해지고
// 웹 빌드에서는 false라서 앱 전용 코드는 실행되지 않는다.
export const isApp = import.meta.env.MODE === "app";
