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
  "아이돌 무대",
];
export const groups = [
  [0, 1, 2, 3],
  [4, 5, 6],
  [12, 7, 8],
  [9, 10, 11],
];
export const tabs = ["인형", "헤어", "코디", "신발", "소품", "동물", "스티커"];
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
export const props = [
  "진주 가방",
  "마이크",
  "카메라",
  "응원봉",
  "체인 가방",
  "버블티",
  "토끼 인형",
  "롤러스케이트",
  "꽃다발",
  "하늘 가방",
  "미러볼",
  "선글라스",
];
// Props retain the same IDs in the movable sticker collection.
export const handheld = [1, 0, 3, 4, 5, 9, 8, 2, 6, 11];
export type Hand = "bent" | "down";
export type Held = Partial<Record<Hand, number>> & {
  scale?: Partial<Record<Hand, number>>;
};
export function gripSide(n: number): Hand {
  return [1, 3, 5, 8].includes(n) ? "bent" : "down";
}
export function toggleGrip(page: Page, n: number) {
  if (!handheld.includes(n)) return;
  const side = gripSide(n);
  const held = (page.held ??= {});
  if (held.scale) delete held.scale[side];
  if (held[side] === n) delete held[side];
  else held[side] = n;
}
export const faces = [
  "반짝 미소",
  "헤이즐 주근깨",
  "파란 눈의 깜짝 표정",
  "초록빛 윙크",
  "활짝 웃음",
  "보랏빛 미소",
];
export const pets = ["고양이", "토끼", "강아지"];
export const hairNames = [
  "웨이브 올림머리",
  "긴 웨이브",
  "양갈래 컬",
  "굵은 땋은 머리",
  "핑크 웨이브",
  "리본 양갈래",
  "골드 웨이브",
  "양갈래 땋은 머리",
  "초코 단발",
  "낮은 포니테일",
  "픽시컷",
  "허니 중단발",
  "올림머리",
  "짧은 양갈래",
  "긴 생머리",
  "옆으로 땋은 머리",
];
// Hat IDs stay in the original accessory range so saved books remain compatible.
export const hatNames = [
  "네이비 베레모와 단발",
  "리본 베레모와 양갈래",
  "체크 베레모와 옆 땋기",
  "별 베레모와 웨이브",
  "나비 캡과 단발",
  "데님 캡과 양갈래",
  "체인 캡과 생머리",
  "민트 캡과 옆 땋기",
];
export const firstHat = 24;
export const isHat = (n: number) =>
  n >= firstHat && n < firstHat + hatNames.length;
export const longSkirts = [
  "리본 블라우스와 데님 롱스커트",
  "핑크 니트와 쉬폰 캉캉치마",
  "네이비 세일러와 체크 롱스커트",
  "민트 재킷과 데이지 롱스커트",
  "라일락 별빛 롱드레스",
  "하트 재킷과 블랙 플리츠",
];
export const firstLongSkirt = 32;
export const counts = [
  2,
  hairNames.length,
  firstLongSkirt + longSkirts.length,
  16,
  32,
  pets.length,
  decor.length,
];
export type Sticker = {
  n: number;
  kind?: "st" | "acc" | "prop" | "pet";
  ratio?: number;
  fitted?: boolean;
  x: number;
  y: number;
  size: number;
  angle: number;
};
export const looks = [
  "라일락 바시티",
  "네이비 프레피",
  "핑크 발레코어",
  "데님 온 데님",
  "체리 스포티",
  "펄 트위드",
  "민트 테니스",
  "버터 니트",
  "실버 카고",
  "라벤더 발레",
  "체크 피크닉",
  "스카이 마린",
];
// IDs 0–19, 0–7 and 0–15 belong to the original wardrobe and saved books.
export const collections = [
  { name: "아이돌", start: 20, count: 12 },
  { name: "드레스", start: 0, count: 20 },
  { name: "긴치마", start: firstLongSkirt, count: longSkirts.length },
];
export function collectionFor(outfit: number) {
  return collections.findIndex(
    ({ start, count }) => outfit >= start && outfit < start + count,
  );
}
export function wardrobeIndex(tab: number, pos: number, collection: number) {
  if (tab === 2) return collections[collection].start + pos;
  if (tab === 1 || tab === 3 || tab === 4)
    return (pos + counts[tab] / 2) % counts[tab];
  return pos;
}
export const headDecor = Array.from({ length: counts[4] }, (_, i) =>
  wardrobeIndex(4, i, 0),
).filter((n) => !isHat(n));
export function fresh(bg: number) {
  return {
    id: crypto.randomUUID(),
    bg,
    face: 0,
    items: [
      0,
      [9, 12, 15, 11, 8, 13, 10, 14, 9, 11, 14, 15, 8][bg],
      [22, 26, 27, 25, 23, 30, 24, 29, 9, 4, 11, 5, 20][bg],
      [10, 15, 9, 14, 11, 9, 12, 4, 2, 4, 6, 5, 8][bg],
      [18, 31, 24, 22, 16, 26, 28, 3, 10, 0, 5, 11, 20][bg],
      bg === 9 ? 0 : -1,
    ],
    stickers: [] as Sticker[],
    held: {} as Held,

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
