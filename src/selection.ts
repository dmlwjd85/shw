import {
  bundle,
  inventory,
  packs,
  unlockedPacks,
  type Category,
} from "./catalog";
import {
  collections,
  counts,
  firstHat,
  glasses,
  faces,
  headDecor,
  handheld,
  props,
  hatNames,
  wardrobeIndex,
} from "./content";

export type Allow = (category: Category, id: number) => boolean;
export const allItems: Allow = () => true;
export function selection(ids: string[]) {
  const enabled = unlockedPacks(ids);
  const visible = inventory.filter((i) => enabled.has(i.pack));
  const keys = new Set(visible.map((i) => i.category + ":" + i.id));
  const allow: Allow = (category, id) => keys.has(category + ":" + id);
  return { enabled, allow, count: visible.length };
}
export const trialIds = bundle.includes.map((k) => packs[k].sku);
export function parseTrial(raw: string | null) {
  try {
    const ids: unknown = JSON.parse(raw || "[]");
    if (Array.isArray(ids)) return trialIds.filter((id) => ids.includes(id));
  } catch {
    /* 새로 시작 */
  }
  return [];
}
const range = (n: number, start = 0) =>
  Array.from({ length: n }, (_, i) => start + i);
export function choices(tab: number, kind: number, set: number, allow: Allow) {
  if (tab === 0) return range(faces.length);
  if (tab === 4) {
    switch (kind) {
      case 0:
        return range(props.length).filter((i) => allow("prop", i));
      case 1:
        return headDecor.filter((i) => allow("accessory", i));
      case 2:
        return range(hatNames.length, firstHat).filter((i) =>
          allow("accessory", i),
        );
      case 3:
        return handheld.filter((i) => allow("prop", i));
      case 4:
        return range(glasses.length).filter((i) => allow("glasses", i));
      default:
        return range(6, kind === 6 ? 6 : 0).filter((i) => allow("bag", i));
    }
  }
  const category = (
    ["skin", "hair", "outfit", "shoes", "accessory", "pet", "sticker"] as const
  )[tab];
  return range(tab === 2 ? collections[set].count : counts[tab])
    .map((pos) => wardrobeIndex(tab, pos, set))
    .filter((i) => allow(category, i));
}
export function shuffleItems(set: number, allow: Allow) {
  const choose = (category: Category, pool: number[]) => {
    const ids = pool.filter((id) => allow(category, id));
    return ids[Math.floor(Math.random() * ids.length)];
  };
  const c = collections[set];
  return [
    choose("skin", range(counts[0])),
    choose("hair", range(counts[1])),
    choose("outfit", range(c.count, c.start)),
    choose("shoes", c.shoes ?? range(counts[3])),
    choose(
      "accessory",
      set < 2
        ? range(counts[4] / 2, set === 0 ? counts[4] / 2 : 0)
        : range(counts[4]),
    ),
    -1,
  ];
}
