// 시리즈(스티커북) 목록과 구매 상태. 화면이나 기기 기능에 기대지 않는 규칙만 둔다.
export type Volume = {
  id: number;
  name: string;
  /** 구글 플레이에 등록하는 인앱 상품 ID. 무료 권에는 없다. 한 번 등록하면 바꿀 수 없다. */
  product?: string;
  /** 이 권의 옷과 소품이 게임에 들어 있는지. false면 '준비 중'으로만 보이고 살 수 없다. */
  ready: boolean;
};

export const volumes: Volume[] = [
  { id: 1, name: "별빛 옷장", ready: true },
  { id: 2, name: "아이돌 데뷔", product: "vol2_idol_debut", ready: false },
  { id: 3, name: "공주님의 하루", product: "vol3_princess_day", ready: false },
  {
    id: 4,
    name: "나만의 드림하우스",
    product: "vol4_dream_house",
    ready: false,
  },
  { id: 5, name: "마법학교", product: "vol5_magic_school", ready: false },
];

/** 권마다 스티커북이 따로 저장된다. 1권은 예전부터 쓰던 자리 그대로다. */
export const bookKey = (id: number) => "shw.book." + id;

/**
 * 가진 권의 번호. 무료 권은 늘 들어 있고, 나머지는 결제가 끝난 상품 ID로 정한다.
 * 옷과 소품을 쓸 수 있는지는 지금 펼친 책이 아니라 이 집합으로 정해야
 * 산 것을 어느 책에서나 섞어 쓸 수 있다.
 */
export function ownedVolumes(products: Iterable<string>) {
  const bought = new Set(products);
  return new Set(
    volumes
      .filter((v) => !v.product || bought.has(v.product))
      .map((v) => v.id),
  );
}

/** 살 수 있는 권: 내용이 준비됐고 아직 갖지 않은 유료 권. */
export const canBuy = (v: Volume, owned: Set<number>) =>
  v.ready && !!v.product && !owned.has(v.id);

/** 가격을 물어볼 상품 ID. */
export const forSale = () =>
  volumes.flatMap((v) => (v.ready && v.product ? [v.product] : []));

/** 저장해 둔 구매 기록(상품 ID 목록)을 읽는다. 깨진 값은 빈 목록으로 본다. */
export function parseOwned(raw: string | null): string[] {
  try {
    const list: unknown = JSON.parse(raw || "[]");
    return Array.isArray(list)
      ? list.filter((s): s is string => typeof s === "string")
      : [];
  } catch {
    return [];
  }
}

/** 다시 열 권. 저장된 번호가 가진 권이 아니면 1권으로 돌아간다. */
export function startVolume(raw: string | null, owned: Set<number>) {
  const id = Number(raw);
  return owned.has(id) ? id : 1;
}
