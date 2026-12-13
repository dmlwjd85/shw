import { describe, it, expect } from "vitest";
import {
  selection,
  choices,
  parseTrial,
  shuffleItems,
  trialIds,
  allItems,
} from "./selection";
import { collections, counts } from "./content";
import { inventory, bundle } from "./catalog";

describe("설치판 확장팩 체험", () => {
  it("저장된 선택은 알려진 확장팩만 복원한다", () => {
    for (const raw of [
      null,
      "{",
      "null",
      "false",
      '["free","unknown","shw.collection.v1"]',
    ])
      expect(parseTrial(raw)).toEqual([]);
    expect(parseTrial(JSON.stringify(trialIds.concat(trialIds)))).toEqual(
      trialIds,
    );
    expect(selection([]).count).toBe(118);
    expect(selection(trialIds).count).toBe(281);
    expect(selection(trialIds).count).toBe(selection([bundle.sku]).count);
  });
  it("모든 조합에서 코디와 소품 선택이 가능하고 무작위 코디는 선택한 팩만 쓴다", () => {
    for (let bits = 0; bits < 32; bits++) {
      const ids = trialIds.filter((_, i) => bits & (1 << i));
      const { allow, enabled, count } = selection(ids);
      expect(count).toBe(inventory.filter((i) => enabled.has(i.pack)).length);
      for (let k = 0; k < 7; k++)
        expect(choices(4, k, 0, allow).length).toBeGreaterThan(0);
      for (const set of collections.keys()) {
        expect(choices(2, 0, set, allow).length).toBeGreaterThan(0);
        const items = shuffleItems(set, allow);
        (["skin", "hair", "outfit", "shoes", "accessory"] as const).forEach(
          (c, i) => expect(allow(c, items[i])).toBe(true),
        );
      }
    }
  });
  it("전체를 켜면 원래의 분류와 순서로 보인다", () => {
    for (const t of [1, 2, 3, 4, 5, 6])
      for (let k = 0; k < 7; k++) {
        const ids = choices(t, k, k, selection(trialIds).allow);
        expect(ids).toEqual(choices(t, k, k, allItems));
        if (t !== 2 && t !== 4) expect(ids).toHaveLength(counts[t]);
      }
  });
});
