import type { Page } from "./content";
import { illustration } from "./doll";
import { unpack, fitHead } from "./stickers";

// Width is relative to the room. The transparent art on either side
// of a door can change width while its hinges and feet stay in place.
export const furniture = [
  {
    name: "장미 옷장",
    drawers: ["밑서랍"],
    actions: ["문 열기", "문 닫기"],
    width: 24,
    ratio: 532 / 338,
    openWidth: 460 / 338,
  },
  {
    name: "꽃잎 서랍장",
    drawers: ["위 칸", "가운데 칸", "아래 칸"],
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
  {
    name: "왕관 화장대",
    actions: ["거울 켜기", "거울 끄기"],
    width: 26,
    ratio: 458 / 429,
  },
  {
    name: "장난감 상자",
    actions: ["상자 열기", "상자 닫기"],
    width: 19,
    ratio: 343 / 430,
    openHeight: 403 / 343,
  },
  {
    name: "고양이 책장",
    actions: ["고양이 찾기", "숨바꼭질"],
    width: 30,
    ratio: 496 / 461,
  },
  {
    name: "간식 냉장고",
    actions: ["냉장고 열기", "냉장고 닫기"],
    width: 22,
    ratio: 424 / 375,
    openWidth: 526 / 400,
    hingeRight: true,
  },
  {
    name: "무지개 TV",
    actions: ["TV 켜기", "TV 끄기"],
    width: 18,
    ratio: 379 / 454,
  },
  {
    name: "강아지 의자",
    actions: ["강아지 재우기", "강아지 깨우기"],
    width: 21,
    ratio: 496 / 563,
  },
  {
    name: "회전목마 오르골",
    actions: ["오르골 열기", "오르골 닫기"],
    width: 16,
    ratio: 306 / 395,
    openHeight: 432 / 306,
  },
  {
    name: "빵 굽는 오븐",
    actions: ["빵 굽기", "빵 꺼내기"],
    width: 21,
    ratio: 461 / 396,
  },
  {
    name: "산호 수족관",
    actions: ["금붕어 부르기", "숨바꼭질"],
    width: 26,
    ratio: 438 / 530,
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
  drawers?: number;
  pose?: Pose;
  standingSize?: number;
  support?: { kind: number; on: boolean; index: number };
};
export type Rooms = { theme: number; layouts: Piece[][] };
export const actor = -1;
export type Pose = "sit" | "lie";
// Old saves used "on" for the chest's top drawer. The wardrobe's "on"
// always belongs to its doors. Each bit now represents one drawer.
const drawerMask = (p: Piece) => p.drawers ?? (p.kind === 1 && p.on ? 1 : 0);
export function drawerOpen(p: Piece, row: number) {
  const mask = drawerMask(p);
  return Boolean(mask & (1 << row));
}
export function toggleDrawer(p: Piece, row: number) {
  if (!furniture[p.kind]?.drawers?.[row]) return;
  p.drawers = drawerMask(p) ^ (1 << row);
  if (p.kind === 1) p.on = !!p.drawers;
}
// The lip extends just past the next seam when a drawer is pulled out.
export function drawerAt(p: Piece, y: number) {
  if (p.kind === 0 && y >= 0.8) return 0;
  if (p.kind !== 1) return undefined;
  if (y < (drawerOpen(p, 0) ? 0.395 : 0.352)) return 0;
  return y < (drawerOpen(p, 1) ? 0.615 : 0.577) ? 1 : 2;
}
export function bounds(piece: Piece) {
  const f = furniture[piece.kind];
  const rest =
    piece.kind === actor && piece.pose ? restFrame(piece) : undefined;
  const w = (rest?.width ?? f?.width ?? 28) * piece.size;
  const h = 1.5 * w * (rest?.ratio ?? f?.ratio ?? 500 / 320);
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
  const { w, maxW, maxH } = bounds({ ...piece, size: 1 });
  size = clamp(size, 0.6, Math.min(1.6, (wall ? 70 : 94) / maxH));
  const left = ((furniture[piece.kind]?.hingeRight ? w : maxW) * size) / 2;
  return {
    ...piece,
    size,
    x: clamp(x, left + 0.5, 99.5 - (maxW * size - left)),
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
      const row = records
        .filter(
          (p) =>
            p &&
            [p.x, p.y, p.size].every(Number.isFinite) &&
            Number.isInteger(p.kind) &&
            (p.kind === actor || !!furniture[p.kind]),
        )
        .map((p) => {
          if (p.kind !== actor || (p.pose !== "sit" && p.pose !== "lie")) {
            delete p.pose;
            delete p.standingSize;
          }
          if (!Number.isFinite(p.standingSize)) delete p.standingSize;
          if (
            p.support &&
            (!p.pose ||
              !Number.isInteger(p.support.index) ||
              p.support.index < 0 ||
              (p.pose === "lie"
                ? p.support.kind !== 3
                : ![4, 14].includes(p.support.kind)))
          )
            delete p.support;
          return position(p, p.x, p.y);
        });
      // Keep the furniture even if the invited page is no longer available.
      for (const p of row.slice()) {
        if (p.kind === actor && !pages.some((q) => q.id === p.page)) {
          const index = changePose(row, row.indexOf(p));
          row.splice(index, 1);
        }
      }
      return row;
    });
  } catch {
    return initialRooms();
  }
  return result;
}
// The paper, loose decorations and pets belong to the page. Move only
// the finished outfit, including worn pieces and hand-placed hair ornaments.
export function guest(page: Page, pose?: Pose) {
  const copy = structuredClone(page);
  unpack(copy);
  fitHead(copy);
  copy.stickers = copy.stickers.filter(
    (s) =>
      s.kind === "acc" && (s.fitted || (s.y < 28 && Math.abs(s.x - 50) < 21)),
  );
  if (pose) {
    copy.worn = { glasses: copy.worn?.glasses };
    copy.held = {};
  }
  if (pose === "lie") {
    copy.face = -1;
    copy.worn = {};
  }
  return illustration(copy, pose === "sit");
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

// A resting doll and its support move as a single layer. The furniture's
// previous state is restored on standing up or removing the doll.
function restFrame(p: Piece) {
  const support = p.support && furniture[p.support.kind];
  if (p.pose === "sit")
    return {
      width: support?.width ?? 38,
      ratio: p.support?.kind === 14 ? 450 / 350 : 462 / 538,
    };
  return support ?? { width: 42, ratio: 196 / 529 };
}
export function moveLayer(row: Piece[], from: number, to: number) {
  if (!row[from]) return -1;
  const target = clamp(to, 0, row.length - 1);
  row.splice(target, 0, ...row.splice(from, 1));
  return target;
}
export function changePose(row: Piece[], index: number, pose?: Pose) {
  const doll = row[index];
  if (doll?.kind !== actor || doll.pose === pose) return index;
  if (doll.support) {
    const { kind, on, index: slot } = doll.support;
    row.splice(slot, 0, piece(kind, doll.x, doll.y, doll.size, on));
    delete doll.support;
  }
  if (!doll.pose) doll.standingSize = doll.size;
  doll.size = doll.standingSize ?? doll.size;
  if (pose) doll.pose = pose;
  else {
    delete doll.pose;
    delete doll.standingSize;
  }
  if (pose) {
    // Use the closest suitable item already in the room.
    let best = Infinity;
    for (const [slot, p] of row.entries()) {
      if (!(pose === "lie" ? p.kind === 3 : p.kind === 4 || p.kind === 14))
        continue;
      const distance = Math.hypot((p.x - doll.x) * 1.5, p.y - doll.y);
      if (distance >= best) continue;
      best = distance;
      doll.support = { kind: p.kind, on: p.on, index: slot };
    }
    if (doll.support) {
      const [p] = row.splice(doll.support.index, 1);
      doll.x = p.x;
      doll.y = p.y;
      doll.size = p.size;
    }
  }
  Object.assign(doll, position(doll, doll.x, doll.y));
  return moveLayer(row, row.indexOf(doll), row.length - 1);
}
