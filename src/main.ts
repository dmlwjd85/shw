import { mountRoom } from "./playroom";
import "@fontsource/jua/korean.css";
import "./style.css";
import {
  createIcons,
  House,
  Music2,
  Armchair,
  Pencil,
  BookOpen,
  Plus,
  Download,
  RefreshCw,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Redo2,
  Dices,
  Check,
  Palette,
  Play,
  Pause,
  Trash2,
  RotateCw,
  Minus,
  Camera,
  Heart,
  Flower2,
  MapPin,
  Gift,
  CloudRain,
  Moon,
  Save,
  Image as Photo,
} from "lucide";
import {
  places,
  faces,
  type Hand,
  groups,
  tabs,
  counts,
  collections,
  collectionFor,
  outfitNames,
  boots,
  wardrobeIndex,
  hairNames,
  firstHat,
  hatNames,
  isHat,
  headDecor,
  decor,
  pets,
  props,
  handheld,
  gripNames,
  glasses,
  bags,
  gripSide,
  toggleGrip,
  fresh,
  save,
  escapeText as esc,
  type Page,
} from "./content";
import { weatherStill } from "./precipitation";
import { animateBook, weather } from "./motion";
import { place, fitHead, unpack, settleSticker, stickerSize } from "./stickers";
import { art, handBox, stickerGraphic, illustration, backdrop } from "./doll";
import { install, update, installed } from "./pwa";
import { isApp } from "./platform";
import {
  volumes,
  bookKey,
  ownedVolumes,
  canBuy,
  forSale,
  parseOwned,
  startVolume,
} from "./volumes";
import { createSpeaker, type Cue } from "./dialogue";
import { mountBubble } from "./bubble";
import { mountBgm } from "./bgm";
const app = document.querySelector<HTMLElement>("#app")!,
  dialog = document.querySelector("dialog")!,
  out = document.querySelector("output")!;
let timer = 0;
function toast(msg: string) {
  out.textContent = msg;
  clearTimeout(timer);
  timer = window.setTimeout(() => (out.textContent = ""), 4000);
}
// 스토어 앱에서만 쓰는 모듈. 빌드 때 정해지는 값으로 바로 갈라서 웹 빌드에는 들어가지 않게 한다.
const device =
  import.meta.env.MODE === "app"
    ? {
        native: () => import("./native"),
        photo: () => import("./photo"),
        store: () => import("./store"),
        ads: () => import("./ads"),
      }
    : undefined;
void device?.native().then((m) => m.mountBackButton(dialog));
const audio = mountBgm();
const bubble = mountBubble();
const speaker = createSpeaker();
let lastActive = Date.now();
function say(cue: Cue, target?: Element) {
  if (bubble.show(speaker.say(cue), target)) audio.chime(cue.type);
}
type Book = { name: string; cover: number; pages: Page[]; draft?: Page };
// 시리즈는 스토어 앱에만 있다. 가진 권마다 스티커북이 따로 저장되고,
// 구매 기록은 기기에 적어 두었다가 스토어에서 다시 확인한다.
const ownedKey = "shw.owned",
  volumeKey = "shw.volume";
function stored(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
let owned = ownedVolumes(isApp ? parseOwned(stored(ownedKey)) : []),
  volume = startVolume(stored(volumeKey), owned),
  prices: Record<string, string> = {};
function load(id: number) {
  let b: Book = {
    name: volumes.find((v) => v.id === id)!.name,
    cover: 0,
    pages: [],
  };
  try {
    b = JSON.parse(localStorage.getItem(bookKey(id)) || "null") || b;
    b.pages.forEach(fitHead);
    if (b.draft) fitHead(b.draft);
  } catch {
    toast("저장 공간을 확인해 주세요.");
  }
  return b;
}
let book = load(volume);
function persist() {
  try {
    localStorage.setItem(bookKey(volume), JSON.stringify(book));
    return true;
  } catch {
    toast("저장하지 못했어요. 기기 저장 공간을 확인해 주세요.");
    return false;
  }
}
let invite: string | undefined;
type Screen =
  | "room"
  | "home"
  | "themes"
  | "edit"
  | "finish"
  | "album"
  | "shelf";
let screen: Screen = "home",
  p = book.draft || fresh(9),
  group = 0,
  tab = 2,
  offset = 0,
  collection = 0,
  accessoryTab = 3,
  selected: number | Hand = -1,
  index = 0,
  play = 0,
  changing = false;
let past: Page[] = [],
  future: Page[] = [];
const icon = (s: string) => `<i data-lucide="${s}"></i>`;
const btn = (
  act: string,
  label: string,
  ic = "",
  c = "",
  title = "",
  disabled = false,
) =>
  `<button data-act="${act}" class="${c}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ""} ${disabled ? "disabled" : ""}>${ic ? icon(ic) : ""}${label}</button>`;
const home = () => btn("home", "", "house", "square", "홈");
const title = () => esc(book.name);
const header = (left: string, name: string, right: string) =>
  `<header><div>${left}</div><h1>${name}</h1><div>${right}</div></header>`;
const random = (n: number) => Math.floor(Math.random() * n);
const rings = "<aside></aside>";
const bg = (i: number) =>
  `linear-gradient(${backdrop(i)},${backdrop(i)}),url(./bg${i}.webp)`;
let motionOn = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let stopMotion = () => {};
function scene(page: Page, animate = false) {
  const graphic =
    screen === "edit"
      ? art(page.items, -1, page.bg, "", page.held, page.face, page.worn) +
        (["bent", "down"] as const)
          .map((side) => {
            const n = page.held?.[side];
            if (n === undefined) return "";
            return `<button class="hand-target ${selected === side ? "picked" : ""}" data-act="hand:${side}" style="${handBox(page.items[2], page.held, side)}" aria-label="${gripNames[n]} 크기 조절"></button>`;
          })
          .join("") +
        page.stickers
          .map(
            (s, i) =>
              `<span data-sticker="${i}" class="sticker ${i === selected ? "picked" : ""} ${s.kind === "acc" ? "wearable" : ""}" style="left:${s.x}%;top:${s.y}%;width:${s.size}cqw;height:${s.size * (s.ratio ?? 1)}cqw;transform:translate(-50%,-50%) rotate(${s.angle}deg)">${stickerGraphic(s, true)}${selected === i ? '<span class="resize" aria-hidden="true">↔</span>' : ""}</span>`,
          )
          .join("")
      : illustration(page);
  return `<div class="scene" style="background-image:${bg(page.bg)}">${motionOn ? weather(page.bg) : ""}<div class="canvas" ${animate && motionOn ? "data-live" : ""}>${graphic}</div></div>`;
}
function cover() {
  return `<section class="cover">${rings}<div class="portrait"><button data-act="stage" class="launch">${icon("music-2")}아이돌 무대</button></div><article><small>${volume > 1 ? `Vol.${volume} · ` : ""}나만의 인형 스티커북</small><h1>${title()}${btn("name", "", "pencil", "square", "옷장 이름 변경")}</h1>
${book.draft ? btn("resume", "이어서 꾸미기", "play", "primary") : ""}
${btn("new", "새로 꾸미기", "plus", book.draft ? "" : "primary")}
${btn("room", "방 꾸미기", "armchair", "soft")}
${btn("album", "내 작품집 · " + book.pages.length, "book-open")}
${isApp ? `<div class="pair">${btn("cover", "표지 꾸미기", "palette", "soft")}${btn("shelf", "시리즈", "gift", "soft")}</div>` : btn("cover", "표지 꾸미기", "palette", "soft")}
${isApp ? "" : `<footer>${btn("install", installed ? "설치됨" : "앱으로 설치", "download", "link")}${btn("update", "업데이트", "refresh-cw", "link")}</footer>`}</article></section>`;
}
function themes() {
  return (
    header(
      btn(changing ? "edit" : "home", "", "arrow-left", "square", "돌아가기"),
      "어디로 갈까?",
      btn("surprise", "랜덤", "dices"),
    ) +
    `<nav>${["계절", "장소", "특별한 날", "판타지", "날씨"].map((s, i) => btn("group:" + i, s, ["flower-2", "map-pin", "gift", "moon", "cloud-rain"][i], i === group ? "primary" : "")).join("")}</nav><section class="landscapes">${groups[group].map((i) => btn("place:" + i, `<img src="./bg${i}.webp" alt=""><span>${places[i]}</span>`)).join("")}</section>`
  );
}
const pager = (act: string, idx: number, n: number, extra = "") =>
  `<footer>${btn(act + ":-1", "", "chevron-left", "square", "이전", idx === 0)}${idx + 1} / ${n}${btn(act + ":1", "", "chevron-right", "square", "다음", idx >= n - 1)}${extra}</footer>`;
function editTools() {
  if (selected === -1)
    return btn("change", "배경", "image") + btn("shuffle", "랜덤", "dices");
  const current = selected;
  const hand = typeof current === "string";
  const size = hand ? (p.held.scale?.[current] ?? 0) : p.stickers[current].size;
  return (
    btn("smaller", "", "minus", "", "작게", size <= (hand ? -2 : 6)) +
    btn("bigger", "", "plus", "", "크게", size >= (hand ? 3 : 80)) +
    (hand ? "" : btn("rotate", "", "rotate-cw", "", "회전")) +
    btn("remove", "", "trash-2", "", hand ? "내려놓기" : "삭제") +
    btn("done", "", "check", "primary", "확인")
  );
}
function skinChoices() {
  return (
    '<div class="collections skin">피부색' +
    ["살구빛", "구릿빛"]
      .map((name, i) =>
        btn(
          "item:" + i,
          `<span class="swatch tone${i}">${p.items[0] === i ? icon("check") : ""}</span>` +
            name,
          "",
          p.items[0] === i ? "chosen" : "",
        ),
      )
      .join("") +
    "</div>"
  );
}
function editor() {
  const fitted = tab === 4 && accessoryTab >= 4;
  const eyewear = accessoryTab === 4;
  const worn = eyewear ? p.worn?.glasses : p.worn?.bag;
  const holding = tab === 4 && accessoryTab === 3;
  const accessories = tab === 4 && (accessoryTab === 0 || holding);
  const hats = tab === 4 && accessoryTab === 2;
  const wearingHat = isHat(p.items[4]);
  const clearItem =
    holding && (p.held?.bent !== undefined || p.held?.down !== undefined)
      ? btn("release", "손 비우기", "", "unhat")
      : fitted && worn !== undefined
        ? btn("item:" + worn, eyewear ? "안경 벗기" : "가방 벗기", "", "unhat")
        : wearingHat && (tab === 1 || hats)
          ? btn("unhat", "모자 벗기", "", "unhat")
          : "";
  const pageSize = tab === 5 ? pets.length : 6;
  const total = fitted
    ? eyewear
      ? glasses.length
      : 6
    : tab === 0
      ? faces.length
      : holding
        ? handheld.length
        : accessories
          ? props.length
          : tab === 4
            ? hats
              ? hatNames.length
              : headDecor.length
            : tab === 2
              ? collections[collection].count
              : counts[tab];
  const visible = Math.min(pageSize, total - offset * pageSize);
  return (
    header(
      home(),
      title(),
      btn("undo", "", "undo-2", "square", "실행 취소", !past.length) +
        btn("redo", "", "redo-2", "square", "다시 실행", !future.length) +
        btn("finish", "완성", "", "primary"),
    ) +
    `<section class="spread"><div class="paper">${scene(p)}<footer class="${selected === "down" || (typeof selected === "number" && selected >= 0 && p.stickers[selected].x > 50) ? "tools-left" : ""}">${editTools()}</footer></div>${rings}
<div class="paper closet"><nav>${tabs.map((t, i) => btn("tab:" + i, t, "", tab === i ? "active" : "")).join("")}</nav>
${tab === 0 ? skinChoices() : tab === 2 ? `<div class="collections outfits">${collections.map((c, k) => btn("set:" + k, c.name, "", collection === k ? "chosen" : "")).join("")}</div>` : tab === 4 ? `<div class="collections accessories">${[3, 4, 5, 6, 0, 1, 2].map((k) => btn("kind:" + k, ["붙이기", "장식", "모자", "손에 들기", "안경", "백팩", "숄더백"][k], "", accessoryTab === k ? "chosen" : "")).join("")}</div>` : tab === 1 ? `<div class="collections">${btn("tab:1", "헤어", "", "chosen")}${btn("kind:2", "모자 세트")}</div>` : ""}<div class="grid${tab === 5 ? " pets" : ""}">
${Array.from({ length: visible }, (_, j) => {
  const pos = offset * pageSize + j;
  if (tab === 0)
    return btn(
      "face:" + pos,
      art(p.items, 0, undefined, "", {}, pos) +
        ((p.face ?? 0) === pos ? icon("check") : ""),
      "",
      "item",
      faces[pos],
    );
  if (fitted) {
    const i = pos + (accessoryTab === 6 ? 6 : 0);
    const name = eyewear
      ? glasses[i] + (i < 6 ? " 안경" : " 선글라스")
      : bags[i] + (i < 6 ? " 백팩" : " 숄더백");
    return btn(
      "item:" + i,
      art(
        p.items,
        eyewear ? 8 : 9,
        undefined,
        "",
        {},
        0,
        eyewear ? { glasses: i } : { bag: i },
      ) + (worn === i ? icon("check") : ""),
      "",
      "item",
      name + (worn === i ? " 벗기" : " 착용"),
    );
  }
  const i =
      tab !== 4
        ? wardrobeIndex(tab, pos, collection)
        : holding
          ? handheld[pos]
          : accessories
            ? pos
            : hats
              ? firstHat + pos
              : headDecor[pos],
    items = [...p.items];
  items[accessories ? 7 : tab] = i;
  return btn(
    "item:" + i,
    art(items, accessories ? 7 : tab, undefined, "", {}, p.face) +
      (tab === 5 ? `<span>${pets[i]}</span>` : "") +
      ((
        holding
          ? p.held?.[gripSide(i)] === i
          : (tab < 4 || hats) &&
            !(tab === 1 && wearingHat) &&
            p.items[tab] === i
      )
        ? icon("check")
        : ""),
    "",
    "item",
    holding
      ? gripNames[i] + (p.held?.[gripSide(i)] === i ? " 내려놓기" : " 들기")
      : accessories
        ? props[i]
        : hats
          ? hatNames[i - firstHat]
          : tab === 1
            ? hairNames[i]
            : tab === 2 && i >= 20
              ? outfitNames[i - 20]
              : tab === 3 && i >= 16
                ? boots[i - 16]
                : tab === 6
                  ? decor[i]
                  : tab === 5
                    ? pets[i]
                    : tabs[tab] + " " + (i + 1),
  );
}).join(
  "",
)}</div>${tab === 5 ? "" : pager("offset", offset, Math.ceil(total / pageSize), clearItem)}</div></section>`
  );
}
function finish() {
  return (
    header(btn("edit", "다시 꾸미기", "arrow-left"), title(), home()) +
    `<section class="stage">${scene(p, true)}<article><h2>나만의 한 장이 완성됐어요!</h2>
${btn("motion", motionOn ? "움직임 멈추기" : "살짝 움직이기", motionOn ? "pause" : "play", "soft")}
${btn("rename", esc(p.title), "pencil", "link")}${btn("png", "사진 내려받기", "camera")}${btn("save", "작품집에 저장", "save")}${btn("visit", "방에 데려가기", "armchair", "soft")}${btn("next", "저장하고 다음 장", "chevron-right", "primary")}</article></section>`
  );
}
function album() {
  return (
    header(
      home(),
      "내 작품집",
      btn(
        "play",
        play ? "멈춤" : "자동 감상",
        play ? "pause" : "play",
        "",
        "",
        book.pages.length < 2,
      ),
    ) +
    (book.pages.length
      ? `<section class="gallery">${book.pages
          .slice(play ? index : index * 2, play ? index + 1 : index * 2 + 2)
          .map(
            (page, i) =>
              `<article><h2>${(play ? index : index * 2) + i + 1}. ${esc(page.title)}</h2>${scene(page, true)}${btn("open:" + ((play ? index : index * 2) + i), "다시 꾸미기", "pencil")}</article>`,
          )
          .join(
            "",
          )}</section>${pager("index", index, play ? book.pages.length : Math.ceil(book.pages.length / 2))}`
      : '<h2 class="empty">첫 작품을 만들어 볼까요?</h2>') +
    btn("new", "새 페이지", "plus", "primary")
  );
}
// 시리즈 책장(스토어 앱). 가진 권은 펼치고, 준비된 유료 권은 스토어 가격으로 산다.
function shelf() {
  return (
    header(home(), "시리즈", btn("restore", "구매 복원", "refresh-cw")) +
    `<section class="shelf">${volumes
      .map(
        (v) =>
          `<article><small>Vol.${v.id}</small><h2>${esc(v.name)}</h2>${
            owned.has(v.id)
              ? btn(
                  "volume:" + v.id,
                  v.id === volume ? "펼쳐 둔 책" : "펼치기",
                  "book-open",
                  "primary",
                  "",
                  v.id === volume,
                )
              : canBuy(v, owned)
                ? btn("buy:" + v.id, esc(prices[v.product!] ?? "구매"))
                : "<p>준비 중</p>"
          }</article>`,
      )
      .join("")}</section>`
  );
}
function render() {
  stopMotion();
  bubble.hide();
  // 광고는 스토어 앱의 표지 화면 아래에만 둔다.
  void device?.ads().then((m) => m.banner(screen === "home"));
  app.className = screen + " theme" + book.cover;
  if (screen === "room") {
    stopMotion = mountRoom(app, book.pages, toast, motionOn, invite);
    invite = undefined;
    return;
  }
  app.innerHTML = {
    home: cover,
    themes,
    edit: editor,
    finish,
    album,
    shelf,
  }[screen]();
  stopMotion = animateBook(app);
  createIcons({
    icons: {
      House,
      Music2,
      Armchair,
      Pencil,
      BookOpen,
      Plus,
      Download,
      RefreshCw,
      ArrowLeft,
      ChevronLeft,
      ChevronRight,
      Undo2,
      Redo2,
      Dices,
      Check,
      Palette,
      Play,
      Pause,
      Trash2,
      RotateCw,
      Minus,
      Camera,
      Heart,
      Flower2,
      MapPin,
      Gift,
      CloudRain,
      Moon,
      Save,
      Image: Photo,
    },
  });
}
function go(to: Screen) {
  clearInterval(play);
  play = 0;
  screen = to;
  selected = -1;
  render();
}
function draft() {
  book.draft = p;
  persist();
}
function openVolume(id: number) {
  volume = id;
  book = load(id);
  p = book.draft || fresh(9);
  past = [];
  future = [];
  try {
    localStorage.setItem(volumeKey, String(id));
  } catch {
    /* 저장이 안 되면 다음에 1권부터 열릴 뿐이다 */
  }
  go("home");
}
function setOwned(products: string[]) {
  owned = ownedVolumes(products);
  try {
    localStorage.setItem(ownedKey, JSON.stringify(products));
  } catch {
    /* 다음에 스토어에서 다시 확인한다 */
  }
  if (!owned.has(volume)) openVolume(1);
}
// 스토어에 구매 내역과 가격을 물어본다. 연결이 안 되면 기기에 적어 둔 기록을 그대로 쓴다.
async function syncStore(tell = false) {
  try {
    const store = await device!.store();
    setOwned(await store.purchased());
    prices = await store.prices(forSale());
    if (tell) toast("구매 내역을 다시 불러왔어요.");
  } catch {
    if (tell) toast("연결을 확인하고 다시 시도해 주세요.");
  }
  if (screen === "shelf") render();
}
async function purchase(id: number) {
  const v = volumes.find((x) => x.id === id);
  if (!v || !canBuy(v, owned)) return;
  try {
    const store = await device!.store();
    if (!(await store.buy(v.product!)))
      return toast("결제가 끝나면 책이 열려요.");
    setOwned([...new Set([...parseOwned(stored(ownedKey)), v.product!])]);
    openVolume(v.id);
    toast("새 스티커북이 생겼어요!");
  } catch {
    toast("구매를 마치지 못했어요.");
  }
}
function randomShoes(set: number) {
  const choices = collections[set].shoes;
  return choices ? choices[random(choices.length)] : random(counts[3]);
}
function snapshot() {
  past.push(structuredClone(p));
  if (past.length > 60) past.shift();
  future = [];
}
function showSelection() {
  if (tab >= 4) {
    offset =
      tab === 4 && accessoryTab === 4
        ? Math.floor((p.worn?.glasses ?? 0) / 6)
        : tab === 4 && accessoryTab === 2 && isHat(p.items[4])
          ? Math.floor((p.items[4] - firstHat) / 6)
          : 0;
    return;
  }
  if (tab === 2) collection = collectionFor(p.items[2]);
  const count = tab === 2 ? collections[collection].count : counts[tab];
  const pos = Array.from({ length: count }, (_, i) =>
    wardrobeIndex(tab, i, collection),
  ).indexOf(p.items[tab]);
  offset = Math.floor(Math.max(0, pos) / 6);
}
function edit(page: Page) {
  p = structuredClone(page);
  unpack(p);
  accessoryTab = 3;
  tab = 2;
  showSelection();
  past = [];
  future = [];
  draft();
  go("edit");
  say({ type: "bg", n: page.bg });
}
function choose(i: number) {
  if (changing) {
    snapshot();
    p.bg = i;
    draft();
    go("edit");
    say({ type: "bg", n: i });
  } else edit(fresh(i));
}
function input(label: string, value: string, fn: (s: string) => void) {
  dialog.innerHTML = `<form><h2>${label}</h2><input aria-label="${label}" maxlength="14" required value="${esc(value)}"><footer><button type="button">취소</button><button class="primary">확인</button></footer></form>`;
  dialog.querySelector("button")!.onclick = () => dialog.close();
  dialog.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault();
    const t = dialog.querySelector("input")!.value.trim();
    if (t) {
      fn(t);
      dialog.close();
      render();
    }
  };
  dialog.showModal();
  dialog.querySelector("input")!.select();
}
// 결제는 어른이 하도록, 결제 창을 열기 전에 곱셈 문제를 낸다.
function askGrownUp(then: () => void) {
  const a = 3 + random(7),
    b = 12 + random(8);
  input(`어른에게 보여 주세요. ${a} × ${b} = ?`, "", (t) => {
    if (Number(t) === a * b) then();
    else toast("답이 맞지 않아요.");
  });
}
function add(i: number, x?: number, y?: number) {
  snapshot();
  let cue: Cue;
  if (tab === 4 && accessoryTab >= 4) {
    const slot = accessoryTab === 4 ? "glasses" : "bag";
    const worn = (p.worn ??= {});
    if (worn[slot] === i) {
      delete worn[slot];
      cue = { type: "item.off" };
    } else {
      worn[slot] = i;
      cue = { type: slot };
    }
    selected = -1;
  } else if (tab === 4 && accessoryTab === 3) {
    toggleGrip(p, i);
    const side = gripSide(i);
    selected = p.held[side] === undefined ? -1 : side;
    cue =
      p.held[side] === undefined
        ? { type: "hold.release" }
        : { type: "held", name: gripNames[i] };
  } else if (tab >= 4) {
    const kind =
      tab === 6 ? "st" : tab === 5 ? "pet" : accessoryTab ? "acc" : "prop";
    selected = place(p, kind, i, x, y);
    cue =
      tab === 5
        ? { type: "pet", n: i }
        : tab === 6 || accessoryTab === 1
          ? { type: "decor" }
          : accessoryTab === 2
            ? { type: "hat" }
            : { type: "prop" };
  } else {
    selected = -1;
    if (tab === 1 && isHat(p.items[4])) p.items[4] = -1;
    p.items[tab] = i;
    if (tab < 2) fitHead(p);
    cue =
      tab === 0
        ? { type: "skin" }
        : tab === 1
          ? { type: "hair", name: hairNames[i] }
          : tab === 2
            ? { type: "outfit", collection: collectionFor(i) }
            : { type: "shoes", boots: i >= 16 && i < 16 + boots.length };
  }
  draft();
  render();
  say(cue);
}
// A quick tap after dragging can produce touchend without a click on mobile.
// Activate once, only for a single tap released over the same sticker tool.
app.addEventListener(
  "touchend",
  (event) => {
    if (
      selected === -1 ||
      !event.cancelable ||
      event.touches.length ||
      event.changedTouches.length !== 1
    )
      return;
    const button = (event.target as Element).closest<HTMLButtonElement>(
      ".paper footer button",
    );
    if (!button) return;
    const { clientX, clientY } = event.changedTouches[0];
    if (!button.contains(document.elementFromPoint(clientX, clientY))) return;
    event.preventDefault();
    button.click();
  },
  { passive: false },
);
app.addEventListener("click", async (e) => {
  const b = (e.target as Element).closest("button");
  if (
    !b &&
    (e.target as Element).closest(".canvas,.cover .portrait") &&
    !(e.target as Element).closest(".sticker,.hand-target")
  )
    return say({ type: "tap" }, e.target as Element);
  if (!b?.dataset.act || b.disabled) return;
  const [act, num] = b.dataset.act!.split(":"),
    i = Number(num);
  switch (act) {
    case "home":
      return go("home");
    case "name":
      return input("옷장 이름", book.name, (t) => {
        book.name = t;
        persist();
      });
    case "rename":
      return input("작품 이름", p.title, (t) => {
        p.title = t;
        draft();
      });
    case "cover":
      book.cover = (book.cover + 1) % 3;
      persist();
      break;
    case "install":
    case "update":
      b.disabled = true;
      try {
        toast(act === "install" ? await install() : await update());
      } catch {
        toast("연결을 확인하고 다시 시도해 주세요.");
      } finally {
        b.disabled = false;
      }
      return;
    case "room":
      return go("room");
    case "shelf":
      return go("shelf");
    case "volume":
      if (owned.has(i)) openVolume(i);
      return;
    case "buy":
      return askGrownUp(() => void purchase(i));
    case "restore":
      return void syncStore(true);
    case "album":
      index = 0;
      return go("album");
    case "play":
      if (play) {
        clearInterval(play);
        play = 0;
        index = Math.floor(index / 2);
      } else {
        index *= 2;
        play = window.setInterval(() => {
          index = (index + 1) % book.pages.length;
          render();
        }, 4500);
      }
      break;
    case "stage":
    case "open":
    case "new":
      if (
        book.draft &&
        !confirm(
          "이어서 꾸미던 작품을 임시 저장해 둘까요? 취소하면 현재 화면에 머물러요.",
        )
      )
        return;
      if (book.draft) {
        book.pages = save(book.pages, book.draft);
        delete book.draft;
        if (!persist()) return;
      }
      if (act === "open") return edit(book.pages[i]);
      if (act === "stage") return edit(fresh(12));
      changing = false;
      return go("themes");
    case "change":
      changing = true;
      return go("themes");
    case "resume":
      return edit(book.draft!);
    case "group":
      group = i;
      break;
    case "place":
      return choose(i);
    case "surprise":
      return choose(random(places.length));
    case "tab":
      tab = i;
      showSelection();
      selected = -1;
      break;
    case "release":
      snapshot();
      p.held = {};
      selected = -1;
      draft();
      render();
      return say({ type: "hold.release" });
    case "unhat":
      snapshot();
      p.items[4] = -1;
      selected = -1;
      draft();
      render();
      return say({ type: "hat.off" });
    case "kind":
      tab = 4;
      accessoryTab = i;
      showSelection();
      selected = -1;
      break;
    case "set":
      collection = i;
      offset = 0;
      break;
    case "offset":
      offset += i;
      break;
    case "index":
      index += i;
      break;
    case "face":
      snapshot();
      p.face = i;
      selected = -1;
      draft();
      render();
      return say({ type: "face", n: i });
    case "hand":
      selected = num === "bent" ? "bent" : "down";
      break;
    case "item":
      return add(i);
    case "finish":
      draft();
      go("finish");
      return say({ type: "finish" });
    case "edit":
      return go("edit");
    case "motion":
      motionOn = !motionOn;
      break;
    case "png":
      try {
        await download();
      } catch {
        toast("사진을 만들 수 없어요. 다시 시도해 주세요.");
        return;
      }
      return say({ type: "png" });
    case "visit":
    case "save":
    case "next":
      book.pages = save(book.pages, structuredClone(p));
      delete book.draft;
      if (!persist()) {
        book.draft = p;
        return;
      }
      index = Math.floor(book.pages.findIndex((q) => q.id === p.id) / 2);
      changing = false;
      if (act === "visit") {
        invite = p.id;
        return go("room");
      }
      toast("작품집에 저장했어요!");
      go(act === "next" ? "themes" : "album");
      return act === "next" ? undefined : say({ type: "save" });
    case "undo":
      future.push(p);
      p = past.pop()!;
      showSelection();
      selected = -1;
      draft();
      render();
      return say({ type: "undo" });
    case "redo":
      past.push(p);
      p = future.pop()!;
      showSelection();
      selected = -1;
      draft();
      break;
    case "shuffle":
      snapshot();
      p.stickers = p.stickers.filter((s) => !s.fitted);
      p.face = random(faces.length);
      p.items = p.items.map((_, j) =>
        j === 5
          ? -1
          : j === 2
            ? collections[collection].start +
              random(collections[collection].count)
            : j === 3
              ? randomShoes(collection)
              : j === 4 && collection < 2
                ? (collection === 0 ? counts[j] / 2 : 0) + random(counts[j] / 2)
                : random(counts[j]),
      );
      unpack(p);
      selected = -1;
      showSelection();
      draft();
      render();
      return say({ type: "shuffle" });
    case "done":
      selected = -1;
      break;
    case "remove":
    case "rotate":
    case "smaller":
    case "bigger": {
      snapshot();
      if (typeof selected === "string") {
        if (act === "remove") {
          toggleGrip(p, p.held[selected]!);
          selected = -1;
        } else {
          const scale = (p.held.scale ??= {});
          scale[selected] = Math.max(
            -2,
            Math.min(3, (scale[selected] ?? 0) + (act === "bigger" ? 1 : -1)),
          );
        }
        draft();
        break;
      }
      const s = p.stickers[selected];
      s.fitted = false;
      if (act === "remove") {
        p.stickers.splice(selected, 1);
        selected = -1;
      } else if (act === "rotate") s.angle += 30;
      else s.size = stickerSize(s.size + (act === "bigger" ? 3 : -3));
      draft();
      break;
    }
  }
  render();
});
render();
if (device) void syncStore();
// 처음 인사(처음 온 친구에게는 소개 인사), 그리고 한동안 가만히 있을 때 한마디.
{
  const seenKey = "shw.dialogue.1";
  let first = true;
  try {
    first = !localStorage.getItem(seenKey);
    localStorage.setItem(seenKey, "1");
  } catch {
    /* 저장이 안 되면 그냥 인사만 */
  }
  say({ type: "greet", first, hour: new Date().getHours() });
}
for (const type of ["pointerdown", "keydown"])
  document.addEventListener(type, () => (lastActive = Date.now()), true);
setInterval(() => {
  if (
    document.hidden ||
    dialog.open ||
    screen === "room" ||
    screen === "themes" ||
    Date.now() - lastActive < 25000
  )
    return;
  lastActive = Date.now();
  say({ type: "idle" });
}, 5000);
document.addEventListener("pointerdown", (e) => {
  if (
    screen !== "edit" ||
    selected === -1 ||
    !e.isPrimary ||
    (e.target as Element).closest("button,.sticker,dialog")
  )
    return;
  selected = -1;
  render();
});
app.addEventListener("pointerdown", (e) => {
  if (screen !== "edit" || !e.isPrimary) return;
  const target = (e.target as Element).closest<HTMLElement>(".item,.sticker");
  if (!target || target.dataset.act?.startsWith("face:")) return;
  const area = app.querySelector(".canvas")!.getBoundingClientRect();
  const existing = target.dataset.sticker !== undefined;
  const k = Number(
    existing ? target.dataset.sticker : target.dataset.act!.split(":")[1],
  );
  const point = (v: PointerEvent) => [
    ((v.clientX - area.left) * 100) / area.width,
    ((v.clientY - area.top) * 100) / area.height,
  ];
  const [startX, startY] = point(e);
  const initial = existing ? { ...p.stickers[k] } : null;
  const resizing = existing && !!(e.target as Element).closest(".resize");
  const radius = (v: PointerEvent) =>
    Math.hypot(
      v.clientX - area.left - (initial!.x * area.width) / 100,
      v.clientY - area.top - (initial!.y * area.height) / 100,
    );
  let moving = false;
  target.setPointerCapture(e.pointerId);
  target.onpointermove = (v) => {
    if (!moving && Math.hypot(v.clientX - e.clientX, v.clientY - e.clientY) < 6)
      return;
    if (!moving && existing) snapshot();
    moving = true;
    if (existing) {
      const [x, y] = point(v),
        s = p.stickers[k];
      s.fitted = false;
      if (resizing) {
        s.size = stickerSize(
          (initial!.size * radius(v)) / Math.max(1, radius(e)),
        );
        target.style.width = s.size + "cqw";
        target.style.height = s.size * (s.ratio ?? 1) + "cqw";
        return;
      }
      s.x = Math.max(4, Math.min(96, initial!.x + x - startX));
      s.y = Math.max(4, Math.min(96, initial!.y + y - startY));
      target.style.left = s.x + "%";
      target.style.top = s.y + "%";
    } else
      target.style.transform =
        "translate(" +
        (v.clientX - e.clientX) +
        "px," +
        (v.clientY - e.clientY) +
        "px)";
    target.style.zIndex = "10";
  };
  target.onpointercancel = () => {
    draft();
    render();
  };
  target.onpointerup = (v) => {
    target.onpointermove = null;
    if (existing) {
      if (moving && !resizing) {
        p.stickers.push(...p.stickers.splice(k, 1));
      }
      selected = moving && !resizing ? settleSticker(p) : k;
      draft();
      render();
    } else if (moving) {
      const [x, y] = point(v);
      if (
        (tab < 4 || (x >= 0 && x <= 100)) &&
        y >= 0 &&
        y <= 100 &&
        v.clientX < area.right + 50
      )
        add(k, Math.max(5, Math.min(95, x)), Math.max(5, Math.min(95, y)));
      else render();
    }
  };
});
async function embedSprites(svg: string) {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  await Promise.all(
    Array.from(doc.querySelectorAll("image")).map(async (node) => {
      const response = await fetch(node.getAttribute("href")!);
      if (!response.ok) throw new Error("Sprite unavailable");
      const reader = new FileReader();
      const data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        response
          .blob()
          .then((blob) => reader.readAsDataURL(blob))
          .catch(reject);
      });
      node.setAttribute("href", data);
    }),
  );
  return new XMLSerializer().serializeToString(doc.documentElement);
}
async function download() {
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d")!;
  canvas.width = 960;
  canvas.height = 1500;
  const page = structuredClone(p);
  const captureTime = performance.now() / 1000;
  async function draw(url: string) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.max(960 / img.width, 1500 / img.height);
    ctx.drawImage(
      img,
      (960 - img.width * scale) / 2,
      (1500 - img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    );
  }
  await draw("./bg" + page.bg + ".webp");
  ctx.fillStyle = backdrop(page.bg);
  ctx.fillRect(0, 0, 960, 1500);
  if (motionOn) weatherStill(ctx, page.bg, captureTime);
  await draw(
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        await embedSprites(
          illustration(page).replace(
            "<svg ",
            '<svg width="960" height="1500" ',
          ),
        ),
      ),
  );
  if (device) {
    const { savePhoto } = await device.photo();
    toast(await savePhoto(canvas.toDataURL(), page.title));
    return;
  }
  const link = document.createElement("a");
  link.download = page.title + ".png";
  link.href = canvas.toDataURL();
  link.click();
}
