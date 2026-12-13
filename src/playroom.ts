import { type Allow, allItems } from "./selection";
import "./playroom.css";
import {
  createIcons,
  House,
  Armchair,
  Maximize,
  Minimize,
  Undo2,
  Trash2,
  Plus,
  Minus,
  Check,
  Layers,
  Shirt,
  Heart,
  Wallpaper,
  Hand,
  ArrowDownToLine,
} from "lucide";
import { type Page, escapeText } from "./content";
import { animateBook } from "./motion";
import {
  type Rooms,
  type Piece,
  actor,
  bounds,
  drawerAt,
  drawerOpen,
  toggleDrawer,
  position,
  guest,
  vacancy,
  roomKey,
  restoreRooms,
  themes,
  furniture,
  initialRooms,
} from "./rooms";

const icons = {
  House,
  Armchair,
  Maximize,
  Minimize,
  Undo2,
  Trash2,
  Plus,
  Minus,
  Check,
  Layers,
  Shirt,
  Heart,
  Wallpaper,
  Hand,
  ArrowDownToLine,
};
const icon = (name: string) => `<i data-lucide="${name}"></i>`;
const tool = (
  action: string,
  image: string,
  label: string,
  show = false,
  disabled = false,
) =>
  `<button data-room="${action}" aria-label="${label}" title="${label}" ${disabled ? "disabled" : ""}>${icon(image)}${show ? label : ""}</button>`;
// CSS 변수 속 상대 주소가 스타일시트가 있는 assets 폴더를 가리키지 않게 한다.
const roomRoot = new URL(import.meta.env.BASE_URL + "rooms/", document.baseURI)
  .href;
const src = (id: number, on = false) =>
  `${roomRoot}piece${2 * id + Number(on)}.webp`;
const background = (i: number) => `${roomRoot}theme${i}.webp`;
const placeStyle = (p: Piece) => {
  const { w, h } = bounds(p);
  return `left:${p.x}%;bottom:${100 - p.y}%;width:${w}%;height:${h}%`;
};
function artwork(p: Piece) {
  const { kind } = p;
  const f = furniture[kind];
  const closed = `<img draggable="false" alt="" src="${src(kind)}">`;
  const drawers = (f.drawers ?? [])
    .map(
      (_, i) =>
        `<i aria-hidden="true" class="drawer row-${i}${drawerOpen(p, i) ? " pulled" : ""}" style="--cloth:url('${src(1, true)}');--panel:url('${src(0)}')"></i>`,
    )
    .join("");
  if (kind === 1) return closed + drawers;
  return (
    closed +
    `<img draggable="false" alt="" style="${f.hingeRight ? "left:0;transform:none;" : ""}width:${(f.openWidth ?? 1) * 100}%;height:${(f.openHeight ?? 1) * 100}%" src="${src(kind, true)}">` +
    drawers
  );
}

let audio: AudioContext | undefined;
function melody(musicBox = false) {
  if (!window.AudioContext) return;
  try {
    const ctx = (audio ??= new AudioContext());
    void ctx.resume().catch(() => {});
    const notes = musicBox
      ? [988, 784, 659, 784, 1175, 1047]
      : [523, 659, 784, 988, 1047, 784, 1047];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + 0.18 * i;
      const wave = ctx.createOscillator(),
        volume = ctx.createGain();
      wave.frequency.value = freq;
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(0.066, start + 0.013);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
      wave.connect(volume).connect(ctx.destination);
      wave.start(start);
      wave.stop(start + 0.72);
    });
  } catch {
    /* Audio is optional in embedded browsers. */
  }
}

export function mountRoom(
  app: HTMLElement,
  pages: Page[],
  toast: (s: string) => void,
  motion: boolean,
  invite?: string,
  allow: Allow = allItems,
) {
  let rooms: Rooms;
  try {
    rooms = restoreRooms(localStorage.getItem(roomKey), pages);
  } catch {
    rooms = initialRooms();
    toast("저장 공간을 확인해 주세요.");
  }
  if (!allow("theme", rooms.theme)) rooms.theme = 0;
  const furnitureIds = [...furniture.keys()].filter((i) =>
    allow("furniture", i),
  );
  const items = () => rooms.layouts[rooms.theme];
  const pageOf = (p: Piece) => pages.find((q) => q.id === p.page)!;
  const history: Piece[][] = [];
  let selected = -1,
    tab = 0,
    full = false,
    stop = () => {};
  const save = () => {
    try {
      localStorage.setItem(roomKey, JSON.stringify(rooms));
    } catch {
      toast("방을 저장할 공간이 부족해요.");
    }
  };
  function remember() {
    history.push(structuredClone(items()));
    if (history.length > 45) history.shift();
  }
  function add(kind: number, id?: string) {
    const existing = id ? items().findIndex((p) => p.page === id) : -1;
    if (existing >= 0) {
      selected = existing;
      return;
    }
    remember();
    const p = vacancy(items(), kind);
    if (id) p.page = id;
    items().push(p);
    selected = items().length - 1;
  }
  if (invite) {
    add(actor, invite);
    save();
  }
  app.innerHTML = `<div class="studio">
 <header><div><button data-act="home" class="square" aria-label="홈">${icon("house")}</button>${tool("undo", "undo-2", "되돌리기")}</div>
 <h1>나의 방</h1><div>${tool("full", "maximize", "전체화면", true)}</div></header>
 <div class="room-body"><div class="room-left">
 <div class="room-frame"><div class="room-stage" aria-label="내가 꾸민 방"></div>${tool("exit", "minimize", "전체화면 닫기")}</div>
 <div class="room-tools"></div></div>
 <div class="room-tray"><nav>${["가구", "내 인형", "테마"].map((name, i) => tool("tab:" + i, ["armchair", "heart", "wallpaper"][i], name, true)).join("")}</nav>
 <div class="room-choices"></div><div class="room-note" aria-live="polite"></div></div></div></div>`;
  const root = app.querySelector<HTMLElement>(".studio")!;
  const stage = root.querySelector<HTMLElement>(".room-stage")!;
  const tray = root.querySelector<HTMLElement>(".room-choices")!;
  const note = root.querySelector<HTMLElement>(".room-note")!;
  const bar = root.querySelector<HTMLElement>(".room-tools")!;
  const undo = root.querySelector<HTMLButtonElement>('[data-room="undo"]')!;
  const refresh = () => createIcons({ icons });
  function label(p: Piece) {
    if (p.kind === actor) return escapeText(pageOf(p).title) + " 인형";
    const f = furniture[p.kind];
    const rows =
      f.drawers?.map(
        (name, i) => name + (drawerOpen(p, i) ? " 열림" : " 닫힘"),
      ) ?? [];
    if (p.kind !== 1) rows.unshift(f.actions[Number(p.on)]);
    return f.name + " " + rows.join(", ");
  }
  function scene() {
    stop();
    root.style.setProperty("--wall", `url("${background(rooms.theme)}")`);
    stage.innerHTML = items()
      .map((p, i) => {
        const doll = p.kind === actor;
        return `<button class="fitting k${p.kind}${doll ? " guest" : ""}" data-room="touch:${i}" aria-label="${label(p)}" aria-pressed="${p.on}" style="${placeStyle(p)}">
 ${doll ? `<span ${motion ? "data-live" : ""}>${guest(pageOf(p))}</span>` : artwork(p)}
 </button>`;
      })
      .join("");
    stop = animateBook(stage);
    controls();
  }
  function actions(p: Piece) {
    if (p.kind === actor)
      return `<button data-act="open:${pages.indexOf(pageOf(p))}" class="change-look">${icon("shirt")}옷 갈아입기</button>`;
    const f = furniture[p.kind];
    const main =
      p.kind === 1
        ? ""
        : `<button data-room="touch:${selected}" class="try">${f.actions[Number(p.on)]}</button>`;
    if (!f.drawers) return main;
    return `<div class="drawer-tools">${main}${f.drawers
      .map(
        (name, i) =>
          `<button data-room="drawer:${i}" aria-pressed="${drawerOpen(p, i)}" class="try">${name}</button>`,
      )
      .join("")}</div>`;
  }
  function controls() {
    undo.disabled = !history.length;
    const p = items()[selected];
    Array.from(stage.children).forEach((b, i) =>
      b.classList.toggle("chosen", i === selected && !full),
    );
    bar.innerHTML = !p
      ? `<span>${icon("hand")}눌러서 놀고, 끌어서 옮겨요</span>`
      : actions(p) +
        tool("shrink", "minus", "작게", false, p.size <= 0.601) +
        tool(
          "grow",
          "plus",
          "크게",
          false,
          p.size >= position(p, p.x, p.y, 2).size - 0.001,
        ) +
        tool(
          "layer",
          "layers",
          "맨 앞으로",
          false,
          selected === items().length - 1,
        ) +
        tool("back", "arrow-down-to-line", "맨 뒤로", false, selected === 0) +
        tool("remove", "trash-2", "방에서 빼기") +
        tool("done", "check", "선택 해제");
    refresh();
  }
  function choices() {
    root
      .querySelectorAll("nav button")
      .forEach((el, k) => el.setAttribute("aria-pressed", String(k === tab)));
    tray.className = "room-choices category" + tab;
    if (tab === 0)
      tray.innerHTML = furnitureIds
        .sort(
          (a, b) =>
            Number(b >= 15) - Number(a >= 15) ||
            Number(b >= 9) - Number(a >= 9),
        )
        .map(
          (i) =>
            `<button data-room="add:${i}"><img alt="" src="${src(i)}">${furniture[i].name}</button>`,
        )
        .join("");
    else if (tab === 1) {
      tray.innerHTML =
        pages
          .map(
            (page, i) =>
              `<button data-room="invite:${i}">${guest(page)}<span>${escapeText(page.title)}</span></button>`,
          )
          .join("") +
        `<button data-act="new" class="new-guest">${icon("plus")}인형 만들기</button>`;
    } else
      tray.innerHTML = [...themes.keys()]
        .filter((i) => allow("theme", i))
        .map(
          (i) =>
            `<button data-room="theme:${i}" aria-pressed="${rooms.theme === i}"><img src="${background(i)}" alt="">${themes[i]}</button>`,
        )
        .join("");
    note.textContent = [
      `가구 ${furnitureIds.length}종 · 눌러서 방에 놓아요`,
      pages.length
        ? "작품집에서 인형을 골라요"
        : "인형을 완성하고 방에 데려와요",
      "방마다 따로 저장돼요",
    ][tab];
    tray.scrollTop = 0;
    refresh();
  }
  function toggle(i: number, drawer?: number) {
    const p = items()[i];
    const el = stage.children[i] as HTMLButtonElement;
    selected = full ? -1 : i;
    if (p.kind === actor) {
      if (motion)
        el.animate(
          [
            { transform: "translateX(-50%)" },
            { transform: "translate(-50%,-4%)" },
            { transform: "translateX(-50%)" },
          ],
          { duration: 360 },
        );
    } else {
      remember();
      if (drawer !== undefined) {
        toggleDrawer(p, drawer);
        el.querySelector(".row-" + drawer)?.classList.toggle(
          "pulled",
          drawerOpen(p, drawer),
        );
      } else p.on = !p.on;
      el.setAttribute("aria-pressed", String(p.on));
      el.setAttribute("aria-label", label(p));
      if (p.on && (p.kind === 6 || p.kind === 15)) melody(p.kind === 15);
      if (drawer === undefined && p.on && motion) {
        const symbol = [
          "✦",
          "♡",
          "❀",
          "z",
          "♡",
          "✦",
          "♪",
          "♡",
          "❀",
          "✦",
          "♡",
          "♡",
          "❄",
          "✦",
          "z",
          "♪",
          "♡",
          "○",
        ][p.kind];
        for (let j = 0; j < 3; j++) {
          const fx = document.createElement("b");
          fx.textContent = symbol;
          fx.setAttribute("aria-hidden", "true");
          fx.style.cssText = `left:${25 + j * 24}%;animation-delay:${j * 0.12}s`;
          fx.onanimationend = () => fx.remove();
          el.append(fx);
        }
      }
      save();
    }
    controls();
  }
  function immersive(yes: boolean) {
    full = yes;
    root.classList.toggle("immersive", yes);
    selected = -1;
    controls();
    root
      .querySelector<HTMLElement>(
        yes ? '[data-room="exit"]' : '[data-room="full"]',
      )
      ?.focus();
  }
  function exit() {
    immersive(false);
    if (document.fullscreenElement === app)
      void document.exitFullscreen().catch(() => {});
  }
  const fsChange = () => {
    if (!document.fullscreenElement && full) immersive(false);
  };
  const escape = (e: KeyboardEvent) => {
    if (e.key === "Escape" && full) exit();
  };
  document.addEventListener("fullscreenchange", fsChange);
  document.addEventListener("keydown", escape);
  let dragged: Element | null = null;
  root.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("button");
    if (!b?.dataset.room) {
      if (e.target === stage) {
        selected = -1;
        controls();
      }
      return;
    }
    if (dragged === b && e.detail) {
      dragged = null;
      return;
    }
    const [act, arg] = b.dataset.room.split(":");
    const i = Number(arg);
    const row = items();
    const p = row[selected];
    switch (act) {
      case "full":
        immersive(true);
        if (app.requestFullscreen && !document.fullscreenElement)
          void app.requestFullscreen().catch(() => {});
        return;
      case "exit":
        return exit();
      case "undo":
        if (!history.length) return;
        rooms.layouts[rooms.theme] = history.pop()!;
        selected = -1;
        break;
      case "tab":
        tab = i;
        return choices();
      case "theme":
        if (rooms.theme !== i) {
          history.length = 0;
          rooms.theme = i;
          selected = -1;
        }
        choices();
        break;
      case "add":
        add(i);
        break;
      case "invite":
        add(actor, pages[i].id);
        break;
      case "drawer":
        return toggle(selected, i);
      case "touch": {
        // offsetY is in local coordinates even in the rotated fullscreen room.
        const y =
          e.detail && b.parentElement === stage
            ? e.offsetY / b.offsetHeight
            : 0;
        return toggle(i, drawerAt(row[i], y));
      }
      case "done":
        selected = -1;
        return controls();
      default:
        if (!p) return;
        remember();
        if (act === "remove") {
          row.splice(selected, 1);
          selected = -1;
        }
        if (act === "layer") {
          row.splice(selected, 1);
          selected = row.push(p) - 1;
        }
        if (act === "back") {
          row.splice(selected, 1);
          row.unshift(p);
          selected = 0;
        }
        if (act === "grow" || act === "shrink")
          row[selected] = position(
            p,
            p.x,
            p.y,
            p.size + (act === "grow" ? 0.1 : -0.1),
          );
    }
    save();
    scene();
  });
  stage.addEventListener("pointerdown", (e) => {
    dragged = null;
    const b = (e.target as Element).closest<HTMLButtonElement>(".fitting");
    if (!b || !e.isPrimary || e.button !== 0 || full) return;
    const i = Number(b.dataset.room!.split(":")[1]);
    const original = items()[i],
      rect = stage.getBoundingClientRect();
    b.setPointerCapture(e.pointerId);
    let moved: Piece | undefined;
    b.onpointermove = (v) => {
      const dx = v.clientX - e.clientX,
        dy = v.clientY - e.clientY;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      b.classList.add("moving");
      moved = position(
        original,
        original.x + (dx * 100) / rect.width,
        original.y + (dy * 100) / rect.height,
      );
      b.style.cssText = placeStyle(moved);
    };
    b.onpointerup = b.onpointercancel = (v) => {
      b.onpointermove = b.onpointerup = b.onpointercancel = null;
      b.classList.remove("moving");
      if (!moved) return;
      dragged = b;
      if (v.type === "pointercancel") {
        b.style.cssText = placeStyle(original);
        return;
      }
      remember();
      items()[i] = moved;
      selected = i;
      save();
      controls();
    };
  });
  choices();
  scene();
  return () => {
    stop();
    document.removeEventListener("fullscreenchange", fsChange);
    document.removeEventListener("keydown", escape);
    if (full) exit();
  };
}
