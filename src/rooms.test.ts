import { it, expect } from "vitest";
import { fresh } from "./content";
import { asset } from "./doll";
import {
  actor,
  bounds,
  furniture,
  guest,
  initialRooms,
  piece,
  position,
  restoreRooms,
  themes,
  vacancy,
} from "./rooms";

it("가구마다 두 동작이 있고 열린 상태도 가장자리에서 잘리지 않는다", () => {
  expect(furniture.length).toBe(9);
  furniture.forEach((f) => expect(new Set(f.actions).size).toBe(2));
  for (let i = actor; i < furniture.length; i++)
    for (const size of [0.4, 1, 2]) {
      const original = piece(i, 50, 80, 1, true);
      for (const x of [-10, 110])
        for (const y of [-10, 110]) {
          const moved = position(original, x, y, size);
          const { maxW, maxH } = bounds(moved);
          expect(moved.x - maxW / 2).toBeGreaterThan(0);
          expect(moved.x + maxW / 2).toBeLessThan(100);
          expect(moved.y - maxH).toBeGreaterThan(0);
          expect(moved.y).toBeLessThan(100);
          expect(moved.y < 75).toBe(i === 2);
          expect(moved.on).toBe(true);
        }
    }
});
it("각 방의 가구와 인형, 마지막 테마가 독립적으로 저장된다", () => {
  const page = fresh(4);
  const rooms = initialRooms();
  expect(rooms.layouts.length).toBe(themes.length);
  rooms.theme = 2;
  rooms.layouts[0] = [];
  rooms.layouts[1][0].on = false;
  for (const list of rooms.layouts) {
    list.push({ ...vacancy(list, actor), page: page.id });
  }
  const serialized = JSON.stringify(rooms);
  expect(restoreRooms(serialized, [page])).toEqual(rooms);
  expect(restoreRooms(serialized, []).layouts[0]).toEqual([]);
  expect(restoreRooms("bad", [])).toEqual(initialRooms());
});
it("작품의 코디와 표정은 유지하고 배경에 붙인 스티커는 두고 온다", () => {
  const page = fresh(4);
  page.face = 1;
  page.held = { bent: 1, down: 0 };
  page.worn = { bag: 2, glasses: 3 };
  page.stickers.push({ kind: "pet", n: 8, x: 24, y: 76, size: 24, angle: 0 });
  const saved = structuredClone(page);
  const draw = guest(page);
  expect(draw).toContain(asset("face0"));
  expect(draw).toContain(asset("d23"));
  expect(draw).toContain(asset("grip1_0"));
  expect(draw).toContain(asset("grip0_0"));
  expect(draw).toContain(asset("bag2"));
  expect(draw).toContain(asset("acc16"));
  expect(draw).toContain("spectacles");
  expect(draw).not.toContain(asset("pet8"));
  expect(page).toEqual(saved);
});
