// 그림 안에 두면 화면 회전, 스크롤, 책장 넘김에도 인형과 함께 움직인다.
export function mountBubble() {
  const el = document.createElement("div");
  el.className = "bubble";
  el.setAttribute("aria-hidden", "true");
  let timer = 0;
  function hide() {
    clearTimeout(timer);
    el.remove();
  }
  function show(text: string, target?: Element) {
    hide();
    const picture =
      target?.closest(".scene,.portrait") ??
      document.querySelector(".scene,.cover .portrait");
    if (!picture) return false;
    el.textContent = text;
    picture.append(el);
    timer = window.setTimeout(hide, 2800 + text.length * 60);
    return true;
  }
  return { show, hide };
}
