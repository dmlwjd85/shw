import { expect, it } from "vitest";
import { fresh, save, groups, places, counts, escapeText } from "./content";
import { art } from "./doll";
it("새 페이지는 추가하고 편집은 원래 자리를 유지한다", () => {
  const a = fresh(0),
    b = fresh(5);
  const pages = save(save([], a), b);
  expect(save(pages, { ...a, pose: 3 })).toEqual([{ ...a, pose: 3 }, b]);
  expect(a.pose).toBe(0);
});
it("모든 배경과 포즈를 렌더링한다", () => {
  expect(groups.flat()).toEqual(places.map((_, i) => i));
  for (const bg of groups.flat())
    for (let pose = 0; pose < 5; pose++)
      expect(art(fresh(bg).items, pose)).not.toMatch(/undefined|="NaN/);
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < counts[j]; k++) {
      const p = fresh(0);
      p.items[j] = k;
      expect(art(p.items, -1, j)).not.toMatch(/undefined|="NaN/);
    }
});
it("이름은 텍스트로만 표시한다", () =>
  expect(escapeText('<"&')).toBe("&lt;&quot;&amp;"));
it("옷장과 포즈에 그림 파일을 사용하고 기존 작품의 소품 번호를 유지한다", () => {
  const old = [1, 2, 4, 4, 0, 2];
  for (let pose = -1; pose < 5; pose++) {
    const drawing = art(old, pose);
    expect(drawing.match(/<image /g)).toHaveLength(5);
    expect(drawing).not.toContain("<text");
  }
  for (const tab of [3, 4, 5, 6]) {
    for (let index = 0; index < counts[tab]; index++) {
      const items = [...old];
      items[tab] = index;
      expect(art(items, -1, tab)).toContain("<image href=");
    }
  }
  expect(old).toEqual([1, 2, 4, 4, 0, 2]);
});
