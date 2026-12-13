// 인형 옆에 잠깐 떴다 사라지는 말풍선. 터치를 막지 않는다(pointer-events: none).
const anchors = [".scene .canvas", ".cover .portrait"];

export function mountBubble(host: HTMLElement = document.body) {
  const el = document.createElement("div");
  el.className = "bubble";
  el.setAttribute("aria-hidden", "true");
  el.hidden = true;
  host.append(el);
  let timer = 0;
  function reposition() {
    if (el.hidden) return;
    const target = anchors
      .map((q) => document.querySelector<HTMLElement>(q))
      .find(Boolean);
    const r = target?.getBoundingClientRect();
    if (!r || r.width < 80) {
      el.hidden = true;
      return;
    }
    el.style.maxWidth = Math.round(r.width * 0.84) + "px";
    el.style.left = Math.round(r.left + r.width / 2) + "px";
    el.style.top = Math.round(r.top + Math.max(8, r.height * 0.03)) + "px";
  }
  function hide() {
    clearTimeout(timer);
    el.hidden = true;
    el.classList.remove("show");
  }
  function show(text: string) {
    clearTimeout(timer);
    el.textContent = text;
    el.hidden = false;
    el.classList.remove("show");
    void el.offsetWidth; // 말풍선이 다시 톡 튀어나오게
    el.classList.add("show");
    reposition();
    timer = window.setTimeout(hide, 2800 + text.length * 60);
  }
  addEventListener("resize", reposition);
  return { show, hide, reposition, el };
}
