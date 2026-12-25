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
