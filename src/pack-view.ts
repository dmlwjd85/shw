import "@fontsource/jua/korean.css";
import "./pack-view.css";
import {
  categories,
  groups,
  inventory,
  itemsIn,
  packKeys,
  packs,
  bundle,
  unlockedPacks,
  type Item,
  type Pack,
} from "./catalog";
import { art } from "./doll";
import { escapeText } from "./content";

const select = (query: string) => document.querySelector<HTMLElement>(query)!;
const won = (amount: number) =>
  amount ? amount.toLocaleString("ko-KR") + "원" : "무료";
const nav = select("nav"),
  list = select("#list");
const covers: Record<Pack, string> = {
  free: "./cover.webp",
  stage: "./bg12.webp",
  royal: "./bg10.webp",
  weather: "./bg16.webp",
  room: "./rooms/theme2.webp",
  animal: "./bg0.webp",
};
function picture({ category, id }: Pick<Item, "category" | "id">) {
  const image = (src: string) => `<img src="${src}" loading="lazy" alt="">`;
  const items = [0, 8, 0, 0, -1, -1, -1, -1];
  switch (category) {
    case "background":
      return image(`./bg${id}.webp`);
    case "theme":
      return image(`./rooms/theme${id}.webp`);
    case "furniture":
      return image(`./rooms/piece${2 * id + 1}.webp`);
    case "face":
      return art(items, 0, undefined, "", {}, id);
    case "skin":
      items[0] = id;
      return art(items, 0);
    case "glasses":
      return art(items, 8, undefined, "", {}, 0, { glasses: id });
    case "bag":
      return art(items, 9, undefined, "", {}, 0, { bag: id });
    default: {
      const slot = {
        hair: 1,
        outfit: 2,
        shoes: 3,
        accessory: 4,
        pet: 5,
        sticker: 6,
        prop: 7,
      }[category];
      items[slot] = id;
      return art(items, slot);
    }
  }
}
const hero: Partial<Record<Pack, string>> = {
  stage: art([0, 5, 22, 10, -1, -1], -1, undefined, "", { bent: 3 }),
  royal: art([0, 6, 4, 5, 0, -1]),
  weather: art([0, 11, 56, 19, 22, -1]),
  animal: picture({ category: "pet", id: 9 }),
  room: picture({ category: "furniture", id: 15 }),
};
const standard = bundle.includes.reduce(
  (total, p) => total + packs[p].price,
  0,
);
nav.innerHTML = packKeys
  .map((key) => {
    const p = packs[key];
    return `<button data-pack="${key}"><div class="cover ${key}" style="background-image:url('${covers[key]}')">${hero[key] ?? ""}</div>
 <strong>${p.name}</strong><span>${itemsIn(key).length}종 · ${won(p.price)}</span></button>`;
  })
  .join("");
select("#bundle").innerHTML =
  `<div><strong>첫 번째 전집 · 확장팩 5개</strong><small>지금 구성한 다섯 팩을 한 번에 소장해요. 이후 출시할 팩은 제외돼요.</small></div><div><s>${won(standard)}</s> <b>${won(bundle.price)}</b></div><button data-pack="all">전체 ${inventory.length}종 보기</button>`;
type View = Pack | "all";
function render(key: View, withBase = false) {
  const all = key === "all";
  const p = all ? bundle : packs[key];
  const access = unlockedPacks([p.sku]);
  const rows = inventory.filter(
    (i) => (withBase || all || i.pack === key) && access.has(i.pack),
  );
  document
    .querySelectorAll<HTMLElement>("[data-pack]")
    .forEach((el) =>
      el.setAttribute("aria-pressed", String(el.dataset.pack === key)),
    );
  list.innerHTML = `<div class="heading"><div><h2>${p.name} <em>${rows.length}종</em></h2><p>${all ? "기본 옷장과 확장팩 5개를 합친 구성이에요." : packs[key].summary}</p></div>
 ${!all && key !== "free" ? `<label><input type="checkbox" ${withBase ? "checked" : ""}> 기본 무료 포함</label>` : ""}</div>
 <div class="tags">${groups
   .map((c) => {
     const n = rows.filter((i) => i.category === c).length;
     return n ? `<a href="#${c}">${categories[c]} ${n}</a>` : "";
   })
   .join("")}</div>
 ${groups
   .map((c) => {
     const group = rows.filter((i) => i.category === c);
     if (!group.length) return "";
     return `<h3 id="${c}">${categories[c]} <em>${group.length}</em></h3><div class="items ${c}">${group.map((i) => `<figure>${picture(i)}<figcaption>${escapeText(i.name)}${i.added ? "<small>새로 추가</small>" : ""}${all || withBase ? `<small>${packs[i.pack].name}</small>` : ""}${i.detail ? `<small>${i.detail}</small>` : ""}</figcaption></figure>`).join("")}</div>`;
   })
   .join("")}`;
  const check = list.querySelector("input");
  if (check) check.onchange = () => render(key, check.checked);
}
function current(): View {
  const k = new URLSearchParams(location.search).get("pack");
  return k === "all" || packKeys.includes(k as Pack) ? (k as View) : "free";
}
document.querySelectorAll<HTMLElement>("[data-pack]").forEach(
  (btn) =>
    (btn.onclick = () => {
      const key = btn.dataset.pack as View;
      history.replaceState(null, "", "?pack=" + key);
      render(key);
    }),
);
select("#export").onclick = () => {
  const rows = [
    [
      "팩",
      "상품 ID",
      "팩 제안가(원)",
      "분류",
      "분류 키",
      "저장 번호",
      "아이템",
      "추가 여부",
      "사용법",
    ],
    ...inventory.map((i) => [
      packs[i.pack].name,
      packs[i.pack].sku || "free",
      packs[i.pack].price,
      categories[i.category],
      i.category,
      i.id,
      i.name,
      i.added ? "신규" : "기존",
      i.detail,
    ]),
  ];
  const csv = rows
    .map((row) =>
      row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.download = "별빛옷장-아이템-구성표.csv";
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
render(current());
