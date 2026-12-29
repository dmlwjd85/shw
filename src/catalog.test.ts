import { it, expect } from "vitest";
import {
  counts,
  places,
  faces,
  bags,
  glasses,
  gripNames,
  collections,
  fresh,
  pets,
} from "./content";
import { furniture, themes, initialRooms } from "./rooms";
import { place } from "./stickers";
import {
  groups,
  contents,
  packs,
  bundle,
  packKeys,
  inventory,
  itemsIn,
  unlockedPacks,
  availableProducts,
  type Category,
} from "./catalog";

it("모든 아이템을 한 팩에만 배정하고 기존 번호를 유지한다", () => {
  const sizes: Record<Category, number> = {
    skin: counts[0],
    face: faces.length,
    hair: counts[1],
    outfit: counts[2],
    shoes: counts[3],
    accessory: counts[4],
    pet: counts[5],
    sticker: counts[6],
    prop: gripNames.length,
    glasses: glasses.length,
    bag: bags.length,
    theme: themes.length,
    furniture: furniture.length,
    background: places.length,
  };
  for (const category of groups) {
    const rows = inventory.filter((i) => i.category === category);
    expect(
      rows.map((i) => i.id).sort((a, b) => a - b),
      category,
    ).toEqual(Array.from({ length: sizes[category] }, (_, i) => i));
    expect(rows.every((i) => i.name?.length > 0)).toBe(true);
  }
  expect(inventory.filter((i) => i.added)).toHaveLength(24);
  expect(inventory).toHaveLength(293);
  expect(itemsIn("free").filter((i) => i.category === "outfit")).toHaveLength(
    32,
  );
});
it("무료와 각 팩의 배경과 기본 방을 다른 구매 없이 사용할 수 있다", () => {
  for (const key of packKeys) {
    const canUse = (category: Category, id: number) =>
      id < 0 ||
      [contents.free, contents[key]].some((c) => c[category]?.includes(id));
    for (const bg of contents[key].background ?? []) {
      const page = fresh(bg);
      (
        ["skin", "hair", "outfit", "shoes", "accessory", "pet"] as const
      ).forEach((category, i) =>
        expect(
          canUse(category, page.items[i]),
          key + " " + bg + " " + category,
        ).toBe(true),
      );
    }
    for (const theme of contents[key].theme ?? [])
      for (const p of initialRooms().layouts[theme])
        expect(canUse("furniture", p.kind)).toBe(true);
  }
  for (const c of collections)
    expect(
      contents.free.outfit?.some((n) => n >= c.start && n < c.start + c.count),
    ).toBe(true);
});
it("중복 복원과 해지, 전집, 알 수 없는 상품에 대한 권한이 맞다", () => {
  expect(unlockedPacks(["unknown"])).toEqual(new Set(["free"]));
  expect(unlockedPacks([packs.stage.sku, packs.stage.sku])).toEqual(
    new Set(["free", "stage"]),
  );
  expect(unlockedPacks([bundle.sku, packs.stage.sku])).toEqual(
    new Set(packKeys),
  );
  expect(unlockedPacks([])).toEqual(new Set(["free"]));
  expect(bundle.price).toBeLessThan(
    bundle.includes.reduce((s, p) => s + packs[p].price, 0),
  );
});
it("새 동물을 포함한 열두 마리의 첫 배치 위치가 한 장 안에 있다", () => {
  const p = fresh(1);
  pets.forEach((_, n) => place(p, "pet", n));
  expect(new Set(p.stickers.map((s) => [s.x, s.y].join(","))).size).toBe(12);
  for (const s of p.stickers)
    expect(Math.min(s.y, 100 - s.y)).toBeGreaterThanOrEqual(s.size * 0.32);
});

it("구매 내역 확인 전과 전집 구매 후에는 판매를 중단하고 보유 팩과 겹치는 상품을 제외한다", () => {
  expect(availableProducts(undefined)).toEqual([]);
  expect(availableProducts([])).toHaveLength(6);
  expect(availableProducts([])).toContain(bundle.sku);
  expect(availableProducts([packs.stage.sku])).toEqual([
    packs.royal.sku,
    packs.weather.sku,
    packs.animal.sku,
    packs.room.sku,
  ]);
  expect(availableProducts([bundle.sku])).toEqual([]);
});
