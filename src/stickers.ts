import type { Page, Sticker } from "./content";
import { anchor } from "./doll";

export function fitHead(page: Page) {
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
  if (kind === "acc") {
    Object.assign(s, anchor(n, b, a));
    s.fitted = !dropped;
    // Exchange a fitted hat or headset without disturbing hand-placed pieces.
    if (!dropped && n >= 20)
      page.stickers = page.stickers.filter(
        (t) => !(t.kind === "acc" && t.fitted && t.n >= 20),
      );
  }
  if (kind === "pet")
    Object.assign(s, {
      x: count % 2 ? 82 : 17.66,
      y: 86 - (count % 4) * 3,
      size: 29,
    });
  if (dropped) {
    s.x = x;
    s.y = y;
  }
  return page.stickers.push(s) - 1;
}
// Earlier books stored one head decoration and pet in fixed slots.
export function unpack(page: Page) {
  for (const slot of [4, 5]) {
    const n = page.items[slot];
    if (n < 0) continue;
    place(page, slot === 4 ? "acc" : "pet", n);
    page.items[slot] = -1;
  }
}
