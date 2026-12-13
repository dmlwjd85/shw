import { isApp } from "./platform";

type InstallEvent = Event & { prompt: () => Promise<void> };
let promptEvent: InstallEvent | undefined;
let applied = false;
export let installed =
  matchMedia("(display-mode: standalone)").matches ||
  Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptEvent = e as InstallEvent;
});
window.addEventListener("appinstalled", () => {
  installed = true;
  document
    .querySelectorAll("[data-act=install]")
    .forEach((b) => (b.textContent = "설치됨"));
});
// 스토어 앱은 화면 묶음을 앱 안에 담고 스토어가 업데이트하므로 서비스 워커를 쓰지 않는다.
const reg =
  !isApp && "serviceWorker" in navigator
    ? navigator.serviceWorker
        .register("./sw.js", { updateViaCache: "none" })
        .catch(() => undefined)
    : undefined;
navigator.serviceWorker?.addEventListener("controllerchange", () => {
  if (applied) location.reload();
});
export async function install() {
  if (installed) return "이미 설치했어요.";
  if (promptEvent) {
    const e = promptEvent;
    promptEvent = undefined;
    await e.prompt();
    return "";
  }
  return /iPhone|iPad/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    ? "Safari에서 공유 버튼을 누르고 ‘홈 화면에 추가’를 선택해 주세요."
    : "브라우저 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 찾아보세요. 설치를 지원하는 브라우저에서 이용할 수 있어요.";
}
export async function update() {
  if (!navigator.onLine) return "인터넷에 연결한 뒤 다시 확인해 주세요.";
  const r = await reg;
  if (!r) return "이 브라우저에서는 업데이트를 확인할 수 없어요.";
  await r.update();
  const w = r.installing;
  if (w && w.state !== "installed")
    await new Promise<void>((resolve, reject) => {
      w.addEventListener("statechange", () => {
        if (w.state === "installed" || w.state === "activated") resolve();
        if (w.state === "redundant") reject();
      });
    });
  if (!r.waiting) return "최신 버전이에요.";
  if (!confirm("새 버전이 있어요. 작품은 그대로 두고 앱을 다시 열까요?"))
    return "나중에 다시 업데이트할 수 있어요.";
  applied = true;
  r.waiting.postMessage("activate");
  return "새 버전을 열고 있어요.";
}
