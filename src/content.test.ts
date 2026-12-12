import { expect, it } from "vitest";
import { fresh, save, groups, places, counts, escapeText } from "./content";
import { art } from "./doll";
it("새 페이지는 추가하고 편집은 원래 자리를 유지한다", () => {
  const a = fresh(0),
    b = fresh(5);
  const pages = save(save([], a), b);
  expect(save(pages, { ...a, title: "벚꽃" })).toEqual([
    { ...a, title: "벚꽃" },
    b,
  ]);
  expect(a.title).toBe(places[0]);
});
it("모든 배경과 소품을 렌더링한다", () => {
  expect(groups.flat().sort((a, b) => a - b)).toEqual(places.map((_, i) => i));
  for (const bg of groups.flat())
    expect(art(fresh(bg).items)).not.toMatch(/undefined|="NaN/);
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < counts[j]; k++) {
      const p = fresh(0);
      p.items[j] = k;
      expect(art(p.items, j)).not.toMatch(/undefined|="NaN/);
    }
});
it("이름은 텍스트로만 표시한다", () =>
  expect(escapeText('<"&')).toBe("&lt;&quot;&amp;"));
it("옷장과 인형에 그림 파일을 사용하고 기존 작품의 소품 번호를 유지한다", () => {
  const old = [1, 2, 4, 4, 0, 2];
  {
    const drawing = art(old);
    expect(drawing.match(/<image /g)).toHaveLength(5);
    expect(drawing).not.toContain("<text");
  }
  for (const tab of [3, 4, 5, 6]) {
    for (let index = 0; index < counts[tab]; index++) {
      const items = [...old];
      items[tab] = index;
      expect(art(items, tab)).toContain("<image href=");
    }
  }
  expect(old).toEqual([1, 2, 4, 4, 0, 2]);
});
import { Spring } from "./motion";
it("가벼운 바람이 멎으면 옷자락도 자연스럽게 멈춘다", () => {
  const hem = new Spring(3.2);
  for (let i = 0; i < 30; i++) hem.step(1, 1 / 30);
  expect(hem.value).toBeGreaterThan(0.8);
  for (let i = 0; i < 120; i++) hem.step(0, 1 / 30);
  expect(Math.abs(hem.value)).toBeLessThan(0.001);
});
import { collections, wardrobeIndex, looks } from "./content";
it("아이돌 코디와 드레스, 신발, 장식에 빠지거나 겹치는 번호가 없다", () => {
  expect(looks).toHaveLength(collections[0].count);
  for (const tab of [2, 3, 4]) {
    const ids = (tab === 2 ? collections : [{ count: counts[tab] }]).flatMap(
      ({ count }, set) =>
        Array.from({ length: count }, (_, i) => wardrobeIndex(tab, i, set)),
    );
    expect(ids.sort((a, b) => a - b)).toEqual(
      Array.from({ length: counts[tab] }, (_, i) => i),
    );
  }
});
it("두 인형의 모든 헤어가 옷 앞에 놓이고 장식에는 불투명도 보정이 적용된다", () => {
  for (let a = 0; a < counts[0]; a++)
    for (let b = 0; b < counts[1]; b++)
      for (let n = 0; n < counts[2]; n++) {
        const svg = art([a, b, n, n % counts[3], n, -1]);
        expect(svg).not.toMatch(/undefined|NaN/);
        expect(svg).toMatch(/class="gown".*class="head".*feFuncA/s);
      }
});
