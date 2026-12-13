import { it, expect } from "vitest";
import { playCatalog, matchesPlayProduct } from "./play-products";
import { availableProducts } from "./catalog";

it("출시 앱과 5개 확장팩, 전집의 구글 플레이 상품 구성이 일치한다", () => {
  expect(playCatalog.packageName).toBe("com.jjaem.shw");
  expect(playCatalog.appName).toBe("별빛 옷장");
  const ids = playCatalog.products.map((p) => p.productId);
  expect(ids).toEqual(availableProducts([]));
  expect(new Set(ids).size).toBe(6);
  for (const id of ids) {
    expect(matchesPlayProduct("com.jjaem.shw", id)).toBe(true);
    expect(matchesPlayProduct("com.jjaem.shw.preview", id)).toBe(false);
    expect(matchesPlayProduct("com.jjaem.boardgameworld", id)).toBe(false);
  }
  expect(matchesPlayProduct("com.jjaem.shw", "unknown")).toBe(false);
});
