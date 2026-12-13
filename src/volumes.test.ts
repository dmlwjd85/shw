import { expect, it } from "vitest";
import {
  bookKey,
  canBuy,
  forSale,
  ownedVolumes,
  parseOwned,
  startVolume,
  volumes,
} from "./volumes";

it("1권은 무료이고 예전 저장 자리를 그대로 쓴다", () => {
  expect(volumes[0]).toMatchObject({ id: 1, name: "별빛 옷장", ready: true });
  expect(volumes[0].product).toBeUndefined();
  expect(bookKey(1)).toBe("shw.book.1");
});

it("권 번호와 상품 ID, 저장 자리는 서로 겹치지 않는다", () => {
  const paid = volumes.slice(1);
  expect(volumes.map((v) => v.id)).toEqual([1, 2, 3, 4, 5]);
  expect(new Set(paid.map((v) => v.product)).size).toBe(paid.length);
  expect(new Set(volumes.map((v) => bookKey(v.id))).size).toBe(volumes.length);
  // 구글 플레이 상품 ID 규칙: 소문자나 숫자로 시작하고 소문자, 숫자, 밑줄, 마침표만 쓴다.
  for (const v of paid) expect(v.product).toMatch(/^[a-z0-9][a-z0-9_.]*$/);
});

it("산 권만 가진 것으로 치고, 무료 권은 늘 가진다", () => {
  expect([...ownedVolumes([])]).toEqual([1]);
  expect([...ownedVolumes(["vol3_princess_day", "모르는 상품"])]).toEqual([
    1, 3,
  ]);
});

it("준비되지 않았거나 이미 가진 권은 살 수 없다", () => {
  const ready = { id: 9, name: "시험", product: "test", ready: true };
  expect(canBuy(ready, new Set([1]))).toBe(true);
  expect(canBuy(ready, new Set([1, 9]))).toBe(false);
  expect(canBuy({ ...ready, ready: false }, new Set([1]))).toBe(false);
  expect(canBuy(volumes[0], new Set())).toBe(false);
  expect(forSale()).toEqual(
    volumes.flatMap((v) => (v.ready && v.product ? [v.product] : [])),
  );
});

it("깨진 구매 기록은 빈 목록으로 읽는다", () => {
  expect(parseOwned(null)).toEqual([]);
  expect(parseOwned("{")).toEqual([]);
  expect(parseOwned('{"a":1}')).toEqual([]);
  expect(parseOwned('["vol2_idol_debut",3]')).toEqual(["vol2_idol_debut"]);
});

it("갖지 않은 권으로는 시작하지 않는다", () => {
  expect(startVolume("3", new Set([1, 3]))).toBe(3);
  expect(startVolume("3", new Set([1]))).toBe(1);
  expect(startVolume(null, new Set([1]))).toBe(1);
  expect(startVolume("이상한 값", new Set([1]))).toBe(1);
});
