import { it, expect } from "vitest";
import { fresh } from "./content";
import { asset } from "./doll";
import {
  actor,
  drawerOpen,
  drawerAt,
  toggleDrawer,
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
  expect(furniture.length).toBe(15);
  furniture.forEach((f) => expect(new Set(f.actions).size).toBe(2));
  for (let i = actor; i < furniture.length; i++)
    for (const size of [0.4, 1, 2]) {
      const original = piece(i, 50, 80, 1, true);
      for (const x of [-10, 110])
        for (const y of [-10, 110]) {
          const moved = position(original, x, y, size);
          const { w, maxW, maxH } = bounds(moved);
          const left = (furniture[i]?.hingeRight ? w : maxW) / 2;
          expect(moved.x - left).toBeGreaterThan(0);
          expect(moved.x + maxW - left).toBeLessThan(100);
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
it("세 서랍의 모든 조합을 이동하고 저장해도 각 칸이 독립적이다", () => {
  for (let mask = 0; mask < 8; mask++) {
    const rooms = initialRooms();
    const cabinet = rooms.layouts[0][2];
    for (let i = 0; i < 3; i++) if (mask & (1 << i)) toggleDrawer(cabinet, i);
    rooms.layouts[0][2] = position(cabinet, 40, 85, 1.4);
    const restored = restoreRooms(JSON.stringify(rooms), []).layouts[0][2];
    expect(restored.on).toBe(mask !== 0);
    for (const [i, y] of [0.25, 0.47, 0.69].entries()) {
      expect(drawerAt(restored, y)).toBe(i);
      expect(drawerOpen(restored, i)).toBe(Boolean(mask & (1 << i)));
      toggleDrawer(restored, i);
      expect(restored.drawers).toBe(mask ^ (1 << i));
      toggleDrawer(restored, i);
    }
  }
});
it("예전 서랍장의 첫 칸과 옷장 문은 새 서랍을 열어도 유지된다", () => {
  const old = piece(1, 40, 80, 1, true);
  expect(drawerOpen(old, 0)).toBe(true);
  toggleDrawer(old, 2);
  expect(old.drawers).toBe(5);
  const wardrobe = piece(0, 20, 85, 1, true);
  expect(drawerAt(wardrobe, 0.5)).toBeUndefined();
  expect(drawerAt(wardrobe, 0.87)).toBe(0);
  expect(drawerOpen(wardrobe, 0)).toBe(false);
  toggleDrawer(wardrobe, 0);
  expect(wardrobe.on).toBe(true);
  wardrobe.on = false;
  expect(drawerOpen(wardrobe, 0)).toBe(true);
});
