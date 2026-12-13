import { isHat, type Page, type Sticker } from "./content";
import { anchor } from "./doll";

// Slot 4 stores the worn hat, while slot 1 remembers the uncovered hair.
// A loose sticker elsewhere on the page is still a movable decoration.
function onHead(s: Sticker) {
  return (
    s.kind === "acc" && (s.fitted || (Math.abs(s.x - 50) < 17 && s.y < 22))
  );
}
export function wearHat(page: Page, n: number) {
  page.items[4] = n;
  page.stickers = page.stickers.filter((s) => !onHead(s));
}
export function fitHead(page: Page) {
  // Older versions stored worn hats as adjustable stickers.
  const worn = page.stickers.findLast((s) => isHat(s.n) && onHead(s));
  if (worn) wearHat(page, worn.n);
  else if (isHat(page.items[4])) wearHat(page, page.items[4]);
  const [a, b] = page.items;
  for (const s of page.stickers)
    if (s.kind === "acc" && s.fitted) Object.assign(s, anchor(s.n, b, a));
}
export function place(
  page: Page,
  kind: NonNullable<Sticker["kind"]>,
  n: number,
  x?: number,
  y?: number,
) {
  const [a, b] = page.items;
  const dropped = x !== undefined && y !== undefined;
  const count = page.stickers.filter((s) => s.kind === kind).length;
  const s: Sticker = {
    kind,
    n,
    x: count % 2 ? 84 : 16,
    y: 36 + (Math.floor(count / 2) % 4) * 14,
    size: kind === "st" ? 16 : 23,
    angle: 0,
  };
  if (kind === "st" && n >= 30) s.size = [35, 18, 31, 17, 17, 14][n - 30] ?? 16;
  if (kind === "acc") {
    if (isHat(n)) {
      wearHat(page, n);
      return -1;
    }
    Object.assign(s, anchor(n, b, a));
    s.fitted = !dropped;
    // Exchange a fitted hat or headset without disturbing hand-placed pieces.
    if (!dropped && n >= 20)
      page.stickers = page.stickers.filter(
        (t) => !(t.kind === "acc" && t.fitted && t.n >= 20),
      );
  }
  if (kind === "pet") {
    // Fill both sides from the feet up. Reuse a free spot after a move or deletion.
    s.size = 26;
    if (!dropped) {
      for (let slot = 0; slot < 12; slot++) {
        // Start left-facing animals on the right.
        const right = n >= 7 ? slot % 2 === 0 : slot % 2 === 1;
        s.x = right ? 82 : 17.66;
        s.y = 100 - (Math.floor(slot / 2) + 0.5) * (100 / 6);
        if (
          // Sticker sizes use page width. Convert the vertical half-size
          // to percent of the 320 × 500 page height.
          !page.stickers.some(
            (other) =>
              other.kind === "pet" &&
              Math.abs(s.x - other.x) < (s.size + other.size) / 2 &&
              Math.abs(s.y - other.y) <
                ((s.size + other.size) / 2) * (320 / 500),
          )
        )
          break;
      }
    }
  }
  if (dropped) {
    s.x = x;
    s.y = y;
  }
  page.stickers.push(s);
  return settleSticker(page);
}
// After a drag, the last sticker is the one just brought to the front.
export function settleSticker(page: Page) {
  const s = page.stickers.at(-1);
  if (s && onHead(s)) {
    if (isHat(s.n)) {
      wearHat(page, s.n);
      return -1;
    }
    if (isHat(page.items[4])) page.items[4] = -1;
  }
  return page.stickers.length - 1;
}
// Earlier books stored one head decoration and pet in fixed slots.
export function unpack(page: Page) {
  for (const slot of [4, 5]) {
    const n = page.items[slot];
    if (n < 0 || (slot === 4 && isHat(n))) continue;
    place(page, slot === 4 ? "acc" : "pet", n);
    page.items[slot] = -1;
  }
}

export function stickerSize(size: number) {
  return Math.max(6, Math.min(80, Math.round(size)));
}
