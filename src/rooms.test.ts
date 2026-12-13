import { it, expect } from "vitest";
import { counts, firstHat, fresh } from "./content";
import { asset } from "./doll";
import {
  actor,
  changePose,
  moveLayer,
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
  expect(furniture.length).toBe(18);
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

it("한 칸씩 앞뒤로 보내고 저장해도 가구 상태가 그대로다", () => {
  const rooms = initialRooms();
  const row = rooms.layouts[0];
  const [window, wardrobe, cabinet, lamp, flowers] = row;
  toggleDrawer(cabinet, 1);
  expect(moveLayer(row, 2, 3)).toBe(3);
  expect(row).toEqual([window, wardrobe, lamp, cabinet, flowers]);
  expect(moveLayer(row, 3, 2)).toBe(2);
  expect(moveLayer(row, 2, -1)).toBe(0);
  expect(moveLayer(row, 0, row.length)).toBe(row.length - 1);
  expect(restoreRooms(JSON.stringify(rooms), []).layouts[0]).toEqual([
    window,
    wardrobe,
    lamp,
    flowers,
    cabinet,
  ]);
  expect(drawerOpen(cabinet, 1)).toBe(true);
});
it("가까운 의자에 앉고 침대로 옮겼다가 일어나면 인형과 가구가 복원된다", () => {
  const rooms = initialRooms();
  const page = fresh(0);
  const sofa = piece(4, 17, 85);
  const chair = piece(14, 76, 83, 0.6, true);
  const bed = piece(3, 48, 91, 1.2, true);
  const doll = { ...piece(actor, 70, 82, 1.1), page: page.id };
  const row = (rooms.layouts[0] = [sofa, chair, bed, doll]);
  const seated = changePose(row, 3, "sit");
  expect(row).toHaveLength(3);
  expect(row[seated]).toMatchObject({
    pose: "sit",
    size: 0.6,
    support: { kind: 14, on: true },
  });
  expect(restoreRooms(JSON.stringify(rooms), []).layouts[0]).toEqual([
    sofa,
    chair,
    bed,
  ]);
  const restored = restoreRooms(JSON.stringify(rooms), [page]).layouts[0];
  const lying = changePose(restored, moveLayer(restored, seated, 0), "lie");
  expect(restored).toContainEqual(chair);
  expect(restored[lying]).toMatchObject({
    pose: "lie",
    size: 1.2,
    support: { kind: 3, on: true },
  });
  changePose(restored, lying);
  expect(restored).toHaveLength(4);
  expect(restored).toContainEqual(bed);
  expect(restored.at(-1)).toEqual({
    ...piece(actor, 48, 91, 1.1),
    page: page.id,
  });
});
it("빈 방에서도 쉴 수 있고 일어난 뒤 원래 가방과 손 소품이 남는다", () => {
  const page = fresh(0);
  page.worn = { bag: 2 };
  page.held = { bent: 1 };
  const row = [{ ...piece(actor, 50, 87), page: page.id }];
  for (const pose of ["sit", "lie", undefined] as const) {
    changePose(row, 0, pose);
    expect(row).toHaveLength(1);
    expect(row[0].support).toBeUndefined();
    const drawing = guest(page, row[0].pose);
    expect(drawing.includes(asset("bag2"))).toBe(!pose);
    expect(drawing.includes(asset("grip1_0"))).toBe(!pose);
  }
});
it("누울 때만 양쪽 눈을 감고 일어나면 원래 표정과 안경이 돌아온다", () => {
  const page = fresh(0);
  page.face = 2;
  page.worn = { glasses: 3 };
  for (const skin of [0, 1])
    for (let i = 0; i < 24; i++) {
      page.items[0] = skin;
      page.items[1] = i % 16;
      page.items[4] = i < 16 ? -1 : firstHat + i - 16;
      const rest = guest(page, "lie");
      expect(rest).toContain("sleeping-eyes");
      expect(rest).not.toContain("spectacles");
      const awake = guest(page);
      expect(awake).not.toContain("sleeping-eyes");
      expect(awake).toContain("spectacles");
      expect(awake).toContain(asset(skin ? "face6" : "face1"));
    }
});
it("앉을 때 모든 옷의 무릎선을 잡고 서면 원래 옷으로 돌아온다", () => {
  const page = fresh(0);
  for (let i = 0; i < counts[2]; i++) {
    page.items[2] = i;
    page.items[3] = i % counts[3];
    const sitting = guest(page, "sit");
    expect(sitting).toContain("kneecap");
    expect(sitting).not.toMatch(/NaN|undefined|Infinity|sleeping-eyes/);
    expect(guest(page)).not.toContain("kneecap");
  }
});
