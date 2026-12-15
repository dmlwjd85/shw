import { expect, it } from "vitest";
import { fileName } from "./photo";

it("작품 이름으로 사진 파일 이름을 만든다", () => {
  expect(fileName("봄 소풍")).toBe("봄 소풍.png");
  expect(fileName("  별빛   무대 ")).toBe("별빛 무대.png");
});
it("파일 이름에 쓸 수 없는 글자는 빼고, 남는 글자가 없으면 기본 이름을 쓴다", () => {
  expect(fileName('a/b\\c:d*e?"f<g>h|i')).toBe("a b c d e f g h i.png");
  expect(fileName("..숨김")).toBe("숨김.png");
  expect(fileName(" / ")).toBe("별빛 옷장.png");
});
