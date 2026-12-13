import type { Page } from "./content";
import { illustration } from "./doll";
import { unpack, fitHead } from "./stickers";

// Width is relative to the room. The transparent art on either side
// of a door can change width while its hinges and feet stay in place.
export const furniture = [
  {
    name: "장미 옷장",
    actions: ["문 열기", "문 닫기"],
    width: 24,
    ratio: 532 / 338,
    openWidth: 460 / 338,
  },
  {
    name: "꽃잎 서랍장",
    actions: ["서랍 열기", "서랍 닫기"],
    width: 21,
    ratio: 386 / 461,
  },
  {
    name: "리본 창문",
    actions: ["창문 열기", "창문 닫기"],
    width: 24,
    ratio: 495 / 453,
    openWidth: 500 / 453,
  },
  {
    name: "고양이 침대",
    actions: ["고양이 재우기", "고양이 깨우기"],
    width: 35,
    ratio: 390 / 529,
  },
  {
    name: "민트 소파",
    actions: ["곰돌이 앉히기", "곰돌이 치우기"],
    width: 31,
    ratio: 410 / 538,
  },
  {
    name: "수정 램프",
    actions: ["불 켜기", "불 끄기"],
    width: 14,
    ratio: 547 / 268,
  },
  {
    name: "별빛 피아노",
    actions: ["열고 연주하기", "덮개 닫기"],
    width: 29,
    ratio: 461 / 480,
  },
  {
    name: "다과 테이블",
    actions: ["간식 차리기", "간식 치우기"],
    width: 24,
    ratio: 300 / 500,
    openHeight: 370 / 300,
  },
  {
    name: "장미 화분",
    actions: ["꽃 피우기", "꽃봉오리로"],
    width: 14,
    ratio: 542 / 356,
    openWidth: 370 / 356,
    openHeight: 554 / 542,
  },
];
export const themes = ["장미 궁전", "숲속 오두막", "달빛 다락방", "진주 궁전"];
export const roomKey = "shw.rooms.1";
export type Piece = {
  kind: number;
  page?: string;
  x: number;
  y: number;
  size: number;
  on: boolean;
};
export type Rooms = { theme: number; layouts: Piece[][] };
export const actor = -1;
export function bounds(piece: Piece) {
  const f = furniture[piece.kind];
  const w = (f?.width ?? 28) * piece.size;
  const h = 1.5 * w * (f?.ratio ?? 500 / 320);
  return {
    w,
    h,
    maxW: w * (f?.openWidth ?? 1),
    maxH: h * (f?.openHeight ?? 1),
  };
}
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(x, max));
export function position(
  piece: Piece,
  x: number,
  y: number,
  size = piece.size,
): Piece {
  const wall = piece.kind === 2;
  const { maxW, maxH } = bounds({ ...piece, size: 1 });
  size = clamp(size, 0.6, Math.min(1.6, (wall ? 70 : 94) / maxH));
  const half = (maxW * size) / 2;
  return {
    ...piece,
    size,
    x: clamp(x, half + 0.5, 99.5 - half),
    y: clamp(y, Math.max(wall ? 26 : 78, maxH * size + 1), wall ? 72 : 99),
  };
}
export function piece(
  kind: number,
  x: number,
  y: number,
  size = 1,
  on = false,
): Piece {
  return position({ kind, x, y, size, on }, x, y);
}
export function initialRooms(): Rooms {
  return {
    theme: 0,
    layouts: [
      [
        piece(2, 70, 52, 0.99),
        piece(0, 19, 81),
        piece(1, 70, 80, 0.98),
        piece(5, 90, 83, 0.94),
        piece(8, 34, 92, 0.83, true),
      ],
      [
        piece(2, 31, 50, 0.92, true),
        piece(5, 9, 82, 0.87, true),
        piece(4, 30, 86, 0.93, true),
        piece(8, 87, 83, 1.05, true),
        piece(7, 77, 95, 0.87, true),
      ],
      [
        piece(6, 21, 82, 1, true),
        piece(5, 64, 82, 1, true),
        piece(3, 81, 90, 0.99, true),
      ],
      [
        piece(2, 61, 49, 0.92, true),
        piece(8, 92, 86, 0.85, true),
        piece(4, 76, 84),
        piece(1, 17, 82),
        piece(7, 62, 94, 0.86, true),
      ],
    ],
  };
}
// Keep the room separate from the sticker book, including old drafts.
export function restoreRooms(raw: string | null, pages: Page[]): Rooms {
  const result = initialRooms();
  if (!raw) return result;
  try {
    const saved: Rooms = JSON.parse(raw);
    if (Number.isInteger(saved.theme) && themes[saved.theme])
      result.theme = saved.theme;
    result.layouts = result.layouts.map((fallback, i) => {
      const records = saved.layouts?.[i];
      if (!Array.isArray(records)) return fallback;
      return records
        .filter(
          (p) =>
            p &&
            [p.x, p.y, p.size].every(Number.isFinite) &&
            Number.isInteger(p.kind) &&
            (p.kind === actor
              ? pages.some((q) => q.id === p.page)
              : !!furniture[p.kind]),
        )
        .map((p) => position(p, p.x, p.y));
    });
  } catch {
    return initialRooms();
  }
  return result;
}
// The paper, loose decorations and pets belong to the page. Move only
// the finished outfit, including worn pieces and hand-placed hair ornaments.
export function guest(page: Page) {
  const copy = structuredClone(page);
  unpack(copy);
  fitHead(copy);
  copy.stickers = copy.stickers.filter(
    (s) =>
      s.kind === "acc" && (s.fitted || (s.y < 28 && Math.abs(s.x - 50) < 21)),
  );
  return illustration(copy);
}
export function vacancy(items: Piece[], kind: number) {
  const wall = kind === 2;
  const candidates = [50, 55, 45, 28, 72, 15, 85, 40, 60, 20, 80, 9, 91];
  let best = piece(kind, 50, wall ? 53 : 95),
    cost = Infinity;
  for (const y of wall ? [53, 68, 44] : kind === actor ? [94] : [95, 82, 89]) {
    for (const x of candidates) {
      const next = piece(kind, x, y);
      const { w, h } = bounds(next);
      let score = Math.abs(x - 50) * 0.02;
      for (const other of items) {
        if ((other.kind === 2) !== wall) continue;
        const b = bounds(other);
        score +=
          Math.max(0, (w + b.w) / 2 - Math.abs(next.x - other.x)) *
          Math.max(
            0,
            Math.min(next.y, other.y) - Math.max(next.y - h, other.y - b.h),
          );
      }
      if (score < cost) {
        cost = score;
        best = next;
      }
    }
  }
  return best;
}
