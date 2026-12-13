// 스토어 앱에서만 불러오는 기기 연동.
import { App } from "@capacitor/app";

// 안드로이드 뒤로 가기: 열린 입력 창을 닫고, 그다음에는 화면 왼쪽 위 버튼(돌아가기·홈)처럼 움직인다.
// 표지에서는 앱을 내려놓는다.
export function mountBackButton(dialog: HTMLDialogElement) {
  void App.addListener("backButton", () => {
    if (dialog.open) return dialog.close();
    const back = document.querySelector<HTMLButtonElement>(
      "#app header button[data-act=home], #app header button[data-act=edit]",
    );
    if (back) back.click();
    else void App.minimizeApp();
  });
}
