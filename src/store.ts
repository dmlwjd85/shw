import { registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { availableProducts, bundle, itemsIn, packs } from "./catalog";
import { escapeText as esc } from "./content";
import { selection } from "./selection";
import "./store.css";

type History = { owned: string[]; pending: string[]; retry: string[] };
type Notice = "changed" | "cancelled" | "failed";
type Prices = Record<string, string>;
export interface Play {
  cached(): Promise<{ owned: string[] }>;
  sync(): Promise<History>;
  prices(): Promise<{ prices: Prices }>;
  buy(options: { sku: string; price: string }): Promise<void>;
  addListener(
    name: "purchaseUpdate",
    listener: (event: { status: Notice }) => void,
  ): Promise<unknown>;
}

const covers = [
  "bg12.webp",
  "bg10.webp",
  "bg16.webp",
  "bg2.webp",
  "rooms/theme1.webp",
];
const products = [
  ...bundle.includes.map((key, i) => ({
    ...packs[key],
    count: itemsIn(key).length,
    image:
      key === "animal"
        ? new URL("./sprites/pet9.webp", import.meta.url).href
        : "./" + covers[i],
  })),
  {
    ...bundle,
    image: "./icon192.png",
    count: bundle.includes.reduce((n, k) => n + itemsIn(k).length, 0),
    summary: "위 확장팩 5개 모두 포함 · 이후 출시 팩 제외",
  },
];

export function createStore(
  play: Play,
  visible: () => boolean,
  redraw: () => void,
) {
  let history: History = { owned: [], pending: [], retry: [] };
  let access = selection([]);
  let prices: Prices = {};
  let busy = false,
    resync = false,
    ready = false,
    note = "";
  let retryTimer: number | undefined;
  let flowTimer: number | undefined;
  let waiting = false;

  function paint() {
    if (visible()) redraw();
  }
  function blocked() {
    return [...history.owned, ...history.pending, ...history.retry];
  }
  function canBuy(sku: string) {
    return (
      visible() &&
      ready &&
      !busy &&
      !waiting &&
      !!prices[sku] &&
      availableProducts(blocked()).some((id) => id === sku)
    );
  }
  function endFlow() {
    waiting = false;
    window.clearTimeout(flowTimer);
  }
  function done() {
    busy = false;
    paint();
    if (resync) {
      resync = false;
      void refresh();
    }
  }
  async function refresh(restore = false, retry = true) {
    if (busy) {
      resync = true;
      return;
    }
    busy = true;
    ready = false;
    prices = {};
    if (restore) note = "";
    window.clearTimeout(retryTimer);
    paint();
    try {
      const next = await play.sync();
      const added = next.owned.some((id) => !history.owned.includes(id));
      history = next;
      access = selection(history.owned);
      if (restore)
        note = history.owned.length
          ? "구매 내역을 복원했어요."
          : "복원할 구매 내역이 없어요.";
      else if (added) note = "구매한 확장팩이 열렸어요.";
      if (next.retry.length && retry)
        retryTimer = window.setTimeout(() => void refresh(false, false), 15000);
      if (visible()) {
        prices = (await play.prices()).prices;
        ready = true;
      }
    } catch {
      // A connection failure does not replace a previously confirmed entitlement list.
      if (retry)
        retryTimer = window.setTimeout(() => void refresh(false, false), 15000);
    } finally {
      done();
    }
  }
  async function start() {
    try {
      await play.addListener("purchaseUpdate", ({ status }) => {
        endFlow();
        note =
          status === "cancelled"
            ? "구매를 취소했어요."
            : status === "failed"
              ? "결제가 완료되지 않았어요."
              : "";
        void refresh();
      });
      const cached = await play.cached();
      if (!history.owned.length && !ready) {
        history.owned = cached.owned;
        access = selection(history.owned);
      }
    } catch {
      /* Offline or not running inside the Play build. */
    }
    await refresh();
  }
  async function order(sku: string, price: string) {
    if (!canBuy(sku) || price !== prices[sku]) return;
    busy = true;
    waiting = true;
    note = "";
    paint();
    try {
      await play.buy({ sku, price });
      // Launching the sheet is not a purchase. Only sync() can grant access.
      if (waiting)
        flowTimer = window.setTimeout(() => {
          endFlow();
          void refresh();
        }, 90000);
    } catch (e) {
      endFlow();
      const code = (e as { code?: string })?.code;
      note =
        code === "RECHECK_PRICE"
          ? "가격이 바뀌었어요. 다시 확인해 주세요."
          : code === "OVERLAP"
            ? "구매 내역을 다시 확인했어요."
            : "결제창을 열지 못했어요.";
      resync = true;
    } finally {
      done();
    }
  }
  function status() {
    if (waiting) return "Google Play에서 결제 결과를 확인하고 있어요.";
    if (busy) return "Google Play에서 구매 내역을 확인하고 있어요.";
    if (!ready)
      return "Google Play에 연결하지 못했어요. 연결 후 다시 시도해 주세요.";
    if (history.retry.length)
      return "결제 확인 중이에요. 다시 결제하지 말고 구매 복원을 눌러 주세요.";
    if (history.pending.length)
      return "승인 대기 중인 팩은 결제가 완료되면 열려요.";
    if (note) return note;
    if (!Object.keys(prices).length && !history.owned.length)
      return "현재 구매 가능한 상품이 없어요. 구매 복원은 가능해요.";
    return "한 번 구매하면 같은 Google Play 계정에서 다시 사용할 수 있어요.";
  }
  function panel() {
    const allowed = availableProducts(blocked());
    const cards = products.map(({ sku, name, image, count, summary }, i) => {
      const owned =
        history.owned.includes(sku) || history.owned.includes(bundle.sku);
      const overlap = !allowed.some((id) => id === sku);
      const label = owned
        ? "보유 중"
        : history.pending.includes(sku)
          ? "승인 대기"
          : history.retry.includes(sku)
            ? "확인 중"
            : overlap
              ? "중복 제외"
              : busy || waiting
                ? "확인 중"
                : prices[sku] || "판매 대기";
      return `<button class="pack-card" data-act="order:${i}" ${canBuy(sku) ? "" : "disabled"} ${owned ? 'data-owned="true"' : ""}>
       <img alt="" src="${image}"><span>${name} · ${count}종<small>${summary}</small></span><b>${esc(label)}</b></button>`;
    });
    return `<section class="pack-grid">${cards.join("")}</section>
    <footer class="store-foot"><span role="status">${esc(status())}</span>
    <button data-act="restore" ${busy || waiting ? "disabled" : ""}>${ready ? "구매 복원" : "다시 시도"}</button></footer>`;
  }
  function confirmOrder(dialog: HTMLDialogElement, index: number) {
    const product = products[index];
    if (!product || !canBuy(product.sku) || dialog.open) return;
    const { sku, name, count, summary } = product;
    const price = prices[sku];
    dialog.innerHTML = `<div class="parent-check"><h2>${name} · ${count}종</h2><p>${summary}</p><p>일회성 구매 · ${esc(price)}<br>Google Play에서 결제를 확인해 주세요.</p>
    <footer><button>취소</button><button class="primary">구매 계속하기</button></footer></div>`;
    const [cancel, ok] = dialog.querySelectorAll("button");
    cancel.onclick = () => dialog.close();
    ok.onclick = () => {
      dialog.close();
      void order(sku, price);
    };
    dialog.showModal();
  }
  return {
    start,
    panel,
    confirmOrder,
    refresh,
    get checkingOut() {
      return waiting;
    },
    get allow() {
      return access.allow;
    },
    get count() {
      return access.count;
    },
    resume() {
      endFlow();
      void refresh();
    },
    enter() {
      note = "";
      void refresh();
    },
  };
}

export function parentCheck(dialog: HTMLDialogElement, enter: () => void) {
  if (dialog.open) return;
  const a = 23 + Math.floor(Math.random() * 65),
    b = 12 + Math.floor(Math.random() * 8);
  dialog.innerHTML = `<form class="parent-check"><h2>보호자 확인</h2>
  <label>보호자께서 계산한 값을 입력해 주세요.<br><strong>${a} × ${b}</strong>
  <input inputmode="numeric" autocomplete="off" maxlength="4" required aria-label="계산 결과"></label>
  <small role="alert"></small><footer><button type="button">취소</button><button class="primary">확인</button></footer></form>`;
  const field = dialog.querySelector("input")!;
  dialog.querySelector("button")!.onclick = () => dialog.close();
  dialog.querySelector("form")!.onsubmit = (event) => {
    event.preventDefault();
    if (field.value.trim() !== String(a * b)) {
      dialog.querySelector("small")!.textContent =
        "계산 결과를 다시 확인해 주세요.";
      field.select();
      return;
    }
    dialog.close();
    enter();
  };
  dialog.showModal();
}

export function mountStore(
  visible: () => boolean,
  redraw: () => void,
  leave: () => void,
) {
  const store = createStore(registerPlugin<Play>("PlayStore"), visible, redraw);
  void store.start();
  void App.addListener("appStateChange", ({ isActive }) => {
    if (isActive) store.resume();
    else if (visible() && !store.checkingOut) leave();
  }).catch(() => {});
  return { store, parentCheck };
}
