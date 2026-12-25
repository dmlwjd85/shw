import { bundle, itemsIn, packs } from "./catalog";
import { parseTrial, selection, trialIds } from "./selection";

const key = "shw.preview.packs";
const covers = [
  "bg12.webp",
  "bg10.webp",
  "bg16.webp",
  "rooms/theme2.webp",
  "rooms/theme1.webp",
];
export function trial() {
  let ids: string[] = [];
  try {
    ids = parseTrial(localStorage.getItem(key));
  } catch {
    /* 기기 저장 불가 */
  }
  return {
    allow: selection(ids).allow,
    change(i: number) {
      const sku = trialIds[i];
      if (i === -1) ids = [];
      else if (i === -2) ids = trialIds.slice();
      else if (sku)
        ids = ids.includes(sku)
          ? ids.filter((id) => id !== sku)
          : [...ids, sku];
      this.allow = selection(ids).allow;
      try {
        localStorage.setItem(key, JSON.stringify(ids));
        return true;
      } catch {
        return false;
      }
    },
    panel() {
      const { enabled, count } = selection(ids);
      return `<section class="trial-list"><div class="trial-intro"><strong>지금 쓸 수 있는 아이템 ${count}종</strong>
      <span>기본 옷장 ${itemsIn("free").length}종은 항상 열려요.<br>결제 없이 원하는 팩을 켜고 꺼 보세요.</span></div>
      ${bundle.includes
        .map((k, i) => {
          const cover =
            k === "animal"
              ? '<img class="trial-pet" alt="" src="' +
                new URL("./sprites/pet9.webp", import.meta.url).href +
                '">'
              : '<img alt="" src="./' + covers[i] + '">';
          const active = enabled.has(k);
          return `<button data-act="trial:${i}" aria-pressed="${active}">${cover}<span>${packs[k].name} · ${itemsIn(k).length}종<small>${packs[k].summary}</small></span><b>${active ? "켜짐" : "꺼짐"}</b></button>`;
        })
        .join("")}
      </section><footer class="trial-actions"><button data-act="trial:-1">기본만</button><button data-act="trial:-2">모두 켜기</button><button class="primary" data-act="home">완료</button></footer>`;
    },
  };
}
