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
  "꽃바람 언덕",
  "한여름 폭염",
  "장대비 거리",
  "함박눈 광장",
];
export const groups = [
  [0, 1, 2, 3],
  [4, 5, 6],
  [12, 7, 8],
  [9, 10, 11],
  [13, 14, 15, 16],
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
  "장미 지붕 동물집",
  "리본 밥그릇",
  "하트 방석",
  "민트 털실",
  "방울 목걸이",
  "발바닥 쿠키",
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
export const gripNames = [
  ...props,
  "하트 진주 가방",
  "캐러멜 사첼",
  "고양이 가방",
  "민트 퀼팅백",
  "꽃 바구니",
  "데님 토트백",
  "휴대용 선풍기",
  "세 가지 맛 아이스크림",
  "하트 휴대폰",
  "별 마법봉",
  "빙글빙글 사탕",
  "해바라기 꽃다발",
  "라벤더 라디오",
  "테디베어",
  "리본 롤러스케이트",
  "캠핑 랜턴",
  "탬버린",
  "여행 가방",
];
export const handheld = [
  1, 0, 3, 4, 5, 9, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26,
  27, 28, 29, 8, 2, 6, 11,
];
export const glasses = [
  "금테 동그리",
  "초코 사각",
  "로즈 캣아이",
  "보라 뿔테",
  "실버 팔각",
  "핑크 하트",
  "햇살 브라운",
  "블랙 시크",
  "체리 캣아이",
  "바다빛 미러",
  "보라빛 미러",
  "베리 하트",
];
export const bags = [
  "토끼 리본",
  "스포츠 네이비",
  "숲속 캠핑",
  "가죽 책가방",
  "곰돌이",
  "별빛 날개",
  "핑크 퀼팅",
  "브라운 새들",
  "라일락 고양이",
  "데이지 데님",
  "초승달",
  "체리 리본",
];
export type Worn = { glasses?: number; bag?: number };
export type Hand = "bent" | "down";
export type Held = Partial<Record<Hand, number>> & {
  scale?: Partial<Record<Hand, number>>;
};
export function gripSide(n: number): Hand {
  return [1, 3, 5, 8].includes(n) || (n >= 18 && n < 24) ? "bent" : "down";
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
// Keep the original three sticker IDs in saved books.
export const pets = [
  "고양이",
  "토끼",
  "강아지",
  "아기 붉은여우",
  "아기 호랑이",
  "아기 늑대",
  "아기 고릴라",
  "아기 북극여우",
  "아기 북극곰",
  "아기 판다",
  "아기 사슴",
  "아기 펭귄",
];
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
// Append new collections without changing any saved outfit or shoe IDs.
export const firstSeasonal = firstLongSkirt + longSkirts.length;
export const seasons = [
  {
    name: "봄",
    shoes: [0, 4, 5, 8, 9, 10, 15],
    outfits: [
      "벚꽃 트위드",
      "민트 바람막이",
      "꽃잎 카디건",
      "라일락 트렌치코트",
      "새싹 바시티",
      "살구 우비",
    ],
  },
  {
    name: "여름",
    shoes: [0, 1, 3, 4, 5, 6, 7],
    outfits: [
      "바다 세일러",
      "레몬 데이지",
      "수박 소풍",
      "민트 마린",
      "체리 체크",
      "야자수 리조트",
    ],
  },
  {
    name: "가을",
    shoes: [13, 14, 16, 17, 18],
    outfits: [
      "개나리 우비",
      "단풍 트렌치코트",
      "베리 꽈배기 니트",
      "바다색 우비",
      "크림 코듀로이",
      "올리브 야상",
    ],
  },
  {
    name: "겨울",
    shoes: [19, 20, 21],
    outfits: [
      "눈꽃 패딩",
      "체리 목도리 코트",
      "라일락 양털 코트",
      "밤하늘 파카",
      "복숭아 털 코트",
      "포근한 노르딕 니트",
    ],
  },
];
export const boots = [
  "노랑 장화",
  "빨강 장화",
  "캐러멜 롱부츠",
  "눈꽃 방한 부츠",
  "체리 방한 부츠",
  "분홍 방한 부츠",
];
// These sets follow all four seasons in saved pages, even though the
// wardrobe groups them next to the long skirts.
export const firstPants =
  firstSeasonal + seasons.flatMap((s) => s.outfits).length;
export const pants = [
  "체리 자수 와이드진",
  "곰돌이 카고 팬츠",
  "라일락 데님 멜빵바지",
  "네이비 줄무늬 슬랙스",
  "복숭아 리본 조거",
  "데이지 코듀로이 팬츠",
];
export const tracksuits = [
  "체리 레드 트랙 세트",
  "스카이 바람막이 조거",
  "핑크 벨벳 부츠컷",
  "블랙 골드 트레이닝복",
  "민트 러닝 세트",
  "보라빛 댄스 트레이닝복",
];
export const counts = [
  2,
  hairNames.length,
  firstPants + pants.length + tracksuits.length,
  16 + boots.length,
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
export const outfitNames = [
  ...looks,
  ...longSkirts,
  ...seasons.flatMap((s) => s.outfits),
  ...pants,
  ...tracksuits,
];
// IDs 0–19, 0–7 and 0–15 belong to the original wardrobe and saved books.
export const collections: {
  name: string;
  start: number;
  count: number;
  shoes?: number[];
}[] = [
  {
    name: "아이돌",
    start: 20,
    count: 12,
    shoes: [8, 9, 10, 11, 12, 13, 14, 15],
  },
  { name: "드레스", start: 0, count: 20, shoes: [0, 1, 2, 3, 4, 5, 6, 7] },
  { name: "긴치마", start: firstLongSkirt, count: longSkirts.length },
  {
    name: "바지",
    start: firstPants,
    count: pants.length,
    shoes: [8, 9, 10, 11, 12, 13, 14],
  },
  {
    name: "트레이닝복",
    start: firstPants + pants.length,
    count: tracksuits.length,
    shoes: [8, 10, 11, 12, 15],
  },
  ...seasons.map(({ name, outfits, shoes }, index) => ({
    name,
    shoes,
    start: firstSeasonal + index * 6,
    count: outfits.length,
  })),
];
export function hasCuffs(n: number) {
  return n >= 20 && (n < firstSeasonal + 6 || n >= firstSeasonal + 12);
}
export function collectionFor(outfit: number) {
  return collections.findIndex(
    ({ start, count }) => outfit >= start && outfit < start + count,
  );
}
export function wardrobeIndex(tab: number, pos: number, collection: number) {
  if (tab === 2) return collections[collection].start + pos;
  if (tab === 5) return (pos + 7) % pets.length;
  if (tab === 3)
    return pos < boots.length ? 16 + pos : (pos - boots.length + 8) % 16;
  if (tab === 1 || tab === 4) return (pos + counts[tab] / 2) % counts[tab];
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
      [9, 12, 15, 11, 8, 13, 10, 14, 9, 11, 14, 15, 8, 1, 12, 8, 11][bg],
      [39, 44, 51, 57, 23, 30, 24, 29, 9, 4, 11, 5, 20, 38, 45, 50, 56][bg],
      [15, 6, 18, 20, 11, 9, 12, 4, 2, 4, 6, 5, 8, 4, 1, 16, 19][bg],
      [18, 31, 26, 22, 16, 26, 28, 3, 10, 0, 5, 11, 20, 18, 16, -1, 22][bg],
      bg === 9 ? 0 : -1,
    ],
    stickers: [] as Sticker[],
    held: {} as Held,
    worn: {} as Worn,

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
