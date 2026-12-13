import {
  bags,
  boots,
  decor,
  faces,
  glasses,
  gripNames,
  hairNames,
  hatNames,
  outfitNames,
  pets,
  places,
  handheld,
  props,
} from "./content";
import { furniture, themes } from "./rooms";

// 제안 가격은 구성 검토용이다. 결제 시에는 반드시 스토어의 현지 가격을 쓴다.
export const packs = {
  free: {
    name: "기본 옷장",
    price: 0,
    sku: "",
    summary: "사계절 코디부터 무대, 반려동물과 나만의 방까지",
  },
  stage: {
    name: "아이돌 데뷔",
    price: 1900,
    sku: "shw.stage.v1",
    summary: "무대 의상과 응원봉, 리허설을 마친 뒤엔 디저트 카페로",
  },
  royal: {
    name: "공주와 마법",
    price: 2500,
    sku: "shw.royal.v1",
    summary: "화려한 드레스와 왕관으로 꾸미는 동화 속 하루",
  },
  weather: {
    name: "사계절 여행",
    price: 2500,
    sku: "shw.weather.v1",
    summary: "꽃바람부터 함박눈까지 날씨에 맞춰 떠나는 여행",
  },
  animal: {
    name: "아기 동물 친구들",
    price: 1500,
    sku: "shw.animal.v1",
    summary: "아기 동물을 만나고 집과 간식, 장난감으로 꾸며요",
  },
  room: {
    name: "꿈의 집",
    price: 2900,
    sku: "shw.room.v1",
    summary: "세 가지 테마에 열고 켜고 연주할 수 있는 가구를 놓아요",
  },
} as const;
export const bundle = {
  name: "첫 번째 전집",
  sku: "shw.collection.v1",
  price: 7900,
  includes: ["stage", "royal", "weather", "animal", "room"],
} as const;
export type Pack = keyof typeof packs;
export const packKeys = Object.keys(packs) as Pack[];
export const categories = {
  outfit: "의상",
  hair: "헤어",
  shoes: "신발",
  accessory: "헤어 장식·모자",
  prop: "소품",
  glasses: "안경·선글라스",
  bag: "백팩·숄더백",
  pet: "동물",
  sticker: "스티커",
  background: "배경",
  theme: "방 테마",
  furniture: "가구",
  face: "얼굴",
  skin: "피부색",
};
export type Category = keyof typeof categories;
export const groups = Object.keys(categories) as Category[];
const names: Record<Category, readonly string[]> = {
  outfit: [
    "클로버 드레스",
    "해바라기 드레스",
    "하늘 레이스",
    "딸기 체크 드레스",
    "보라빛 캉캉",
    "복숭아 장미",
    "바다 세일러 드레스",
    "하트 리본 드레스",
    "라일락 공주",
    "눈꽃 산타",
    "새싹 정원",
    "튤립 리본",
    "데님 레이스",
    "진주 프릴",
    "자수정 드레스",
    "인어공주",
    "오렌지꽃",
    "별빛 실크",
    "분홍 다이아",
    "포도빛 벨벳",
    ...outfitNames,
  ],
  hair: hairNames,
  shoes: [
    "민트 리본",
    "골드 스트랩",
    "눈꽃 부츠",
    "핑크 스트랩",
    "라일락 리본",
    "살구 리본",
    "민트 플랫",
    "레드 메리제인",
    "라일락 스니커즈",
    "검정 메리제인",
    "핑크 스니커즈",
    "네이비 스니커즈",
    "빨강 스니커즈",
    "검정 부츠",
    "크림 부츠",
    "하늘 리본",
    ...boots,
  ],
  accessory: [
    "보석 왕관",
    "민트 리본",
    "벚꽃 빗핀",
    "나비 핀",
    "해바라기 핀",
    "초승달 핀",
    "장미 리본",
    "딸기 핀",
    "별 핀",
    "에메랄드",
    "꽃 화관",
    "라일락 장미",
    "체리 핀",
    "새잎 핀",
    "모란 핀",
    "하트 보석",
    "은별 핀",
    "네이비 리본",
    "핑크 리본핀",
    "보라 하트핀",
    "별 헤드폰",
    "리본 헤드폰",
    "크림 귀마개",
    "민트 귀마개",
    ...hatNames,
  ],
  prop: gripNames,
  glasses,
  bag: bags,
  pet: pets,
  sticker: decor,
  background: places,
  theme: themes,
  furniture: furniture.map((f) => f.name),
  face: faces,
  skin: ["살구빛", "구릿빛"],
};
// 저장 번호를 그대로 사용한다. 붙이기와 손에 들기는 소품 하나의 두 가지 사용법이다.
const ids = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);
export const contents: Record<Pack, Partial<Record<Category, number[]>>> = {
  free: {
    outfit: [
      0, 1, 3, 6, 12, 15, 20, 23, 24, 29, 32, 33, 39, 40, 44, 46, 51, 52, 57,
      58,
    ],
    hair: [2, 8, 9, 10, 11, 12, 14, 15],
    shoes: [0, 4, 6, 8, 11, 12, 15, 16, 18, 20],
    accessory: [1, 2, 3, 4, 6, 7, 8, 12, 16, 18, 20, 22, 24, 26, 28, 31],
    prop: [0, 1, 2, 5, 6, 8, 9, 11, 13, 17, 19, 25],
    glasses: [0, 1, 5, 6, 7, 11],
    bag: [0, 3, 6, 9],
    pet: [0, 1, 2],
    sticker: [0, 1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 14, 15, 18, 19, 29],
    background: [0, 1, 2, 3, 4, 6, 7, 12],
    theme: [0],
    furniture: [0, 1, 2, 4, 5, 8],
    face: ids(0, 5),
    skin: [0, 1],
  },
  stage: {
    outfit: [21, 22, 25, 26, 27, 28, 30, 31],
    hair: [4, 5, 13],
    shoes: [9, 10, 13],
    accessory: [17, 19, 21, 29, 30],
    prop: [3, 4, 7, 10, 20, 24, 26, 28],
    glasses: [2, 4, 8],
    bag: [1, 11],
    sticker: [20, 21],
    background: [5],
  },
  royal: {
    outfit: [2, 4, 5, 7, 8, 9, 10, 11, 13, 14, 16, 17, 18, 19, 35, 36],
    hair: [0, 6, 7],
    shoes: [2, 3, 5, 7, 14],
    accessory: [0, 5, 9, 10, 11, 15, 25, 27],
    prop: [12, 15, 21, 22],
    glasses: [3],
    bag: [5, 10],
    sticker: [10, 13, 22, 23, 25, 28],
    background: [8, 9, 10, 11],
  },
  weather: {
    outfit: [
      34, 37, 38, 41, 42, 43, 45, 47, 48, 49, 50, 53, 54, 55, 56, 59, 60, 61,
    ],
    hair: [1, 3],
    shoes: [1, 17, 19, 21],
    accessory: [13, 14, 23],
    prop: [16, 18, 23, 27, 29],
    glasses: [9, 10],
    bag: [2, 7],
    sticker: [9, 16, 17, 24, 26, 27],
    background: [13, 14, 15, 16],
  },
  animal: { pet: ids(3, 11), sticker: ids(30, 35), bag: [4, 8], prop: [14] },
  room: { theme: [1, 2, 3], furniture: [3, 6, 7, ...ids(9, 17)] },
};
export function itemsIn(pack: Pack) {
  return groups.flatMap((category) =>
    (contents[pack][category] ?? []).map((id) => ({
      pack,
      category,
      id,
      name: names[category][id],
      added:
        (category === "pet" && id >= 9) ||
        (category === "sticker" && id >= 30) ||
        (category === "furniture" && id >= 15),
      detail:
        category === "prop"
          ? [
              handheld.includes(id) ? "손에 들기" : "",
              id < props.length ? "붙이기" : "",
            ]
              .filter(Boolean)
              .join(" · ")
          : category === "furniture"
            ? furniture[id].actions.join(" · ")
            : "",
    })),
  );
}
export const inventory = packKeys.flatMap(itemsIn);
export type Item = (typeof inventory)[number];
// 검증된 비소모성 상품 ID 목록으로만 권한을 계산한다. 향후 팩은 기존 전집에 자동 포함하지 않는다.
export function unlockedPacks(activeSkus: readonly string[]) {
  const result = new Set<Pack>(["free"]);
  for (const pack of packKeys)
    if (activeSkus.includes(packs[pack].sku)) result.add(pack);
  if (activeSkus.includes(bundle.sku))
    for (const key of bundle.includes) result.add(key);
  return result;
}

// 구매 내역을 확인하기 전에는 결제할 상품을 제안하지 않는다.
export function availableProducts(activeSkus: readonly string[] | undefined) {
  if (!activeSkus) return [];
  const owned = unlockedPacks(activeSkus);
  const singles = packKeys
    .filter((key) => !owned.has(key))
    .map((key) => packs[key].sku);
  return bundle.includes.some((key) => owned.has(key))
    ? singles
    : [...singles, bundle.sku];
}
