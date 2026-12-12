export const places = [
  "봄 소풍",
  "여름 바다",
  "가을 캠핑",
  "겨울 마을",
  "나의 방",
  "디저트 카페",
  "놀이공원",
  "생일 파티",
  "크리스마스",
  "달빛 정원",
  "바닷속 궁전",
  "구름 나라",
];
export const groups = [
  [0, 1, 2, 3],
  [4, 5, 6],
  [7, 8],
  [9, 10, 11],
];
export const tabs = [
  "인형",
  "헤어",
  "드레스",
  "구두",
  "장식",
  "동물",
  "스티커",
];
export const poses = ["안녕", "하트", "브이", "춤추기", "공주 인사"];
export const decor = [
  "벚꽃",
  "리본",
  "별",
  "나비",
  "딸기",
  "무지개",
  "하트",
  "체리",
  "튤립",
  "데이지",
  "초승달",
  "생일 케이크",
  "풍선",
  "마법봉",
  "막대 사탕",
  "컵케이크",
  "수박",
  "사탕",
  "비눗방울",
  "선물",
  "음표",
  "다이아몬드",
  "유니콘",
  "구름",
  "버섯",
  "조개",
  "눈꽃",
  "단풍",
  "트리",
  "편지",
];
export const pets = ["고양이", "토끼", "강아지"];
export const counts = [2, 8, 20, 8, 16, pets.length, decor.length];
export type Sticker = {
  n: number;
  x: number;
  y: number;
  size: number;
  angle: number;
};
export function fresh(bg: number) {
  return {
    id: crypto.randomUUID(),
    bg,
    items: [
      0,
      0,
      [3, 0, 1, 2, 4, 5, 6, 3, 9, 4, 2, 0][bg],
      4,
      0,
      bg === 9 ? 0 : -1,
    ],
    stickers: [] as Sticker[],
    pose: 0,
    title: places[bg],
  };
}
export type Page = ReturnType<typeof fresh>;
export function save(pages: Page[], page: Page) {
  return pages.some((p) => p.id === page.id)
    ? pages.map((p) => (p.id === page.id ? page : p))
    : [...pages, page];
}
export function escapeText(t: string) {
  return t
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}
