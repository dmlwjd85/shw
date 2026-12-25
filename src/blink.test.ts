import { expect, it } from "vitest";
import { closure, blinkDuration } from "./blink";
import { counts, faces, firstHat, fresh, hatNames } from "./content";
import { illustration } from "./doll";
import { guest } from "./rooms";

it("눈을 짧게 감았다가 더 천천히 뜨고 긴 프레임 뒤에는 열린 상태로 돌아온다", () => {
  expect(closure(0)).toBe(0);
  expect(closure(39)).toBeCloseTo(0.5);
  expect(closure(78)).toBe(1);
  expect(closure(110)).toBe(1);
  expect(closure(167.5)).toBeCloseTo(0.5);
  expect(closure(blinkDuration)).toBe(0);
  expect(closure(10000)).toBe(0);
});

it("헤어와 모자별로 깨어 있는 표정에만 안경 뒤에 빈 눈꺼풀 레이어를 둔다", () => {
  const p = fresh(0);
  p.worn = { glasses: 0 };
  for (let a = 0; a < counts[0]; a++) {
    for (let h = 0; h < counts[1] + hatNames.length; h++) {
      p.items[0] = a;
      p.items[1] = h % counts[1];
      p.items[4] = h < counts[1] ? -1 : firstHat + h - counts[1];
      for (let f = 0; f < faces.length; f++) {
        p.face = f;
        for (const svg of [illustration(p), guest(p, "sit")]) {
          expect(svg).not.toContain("data-lash");
          if (f === 4) {
            expect(svg).not.toContain("data-eyes");
          } else {
            const index = svg.indexOf(`data-eyes="${f}" data-tone="${a}"`);
            expect(index).toBeGreaterThan(-1);
            expect(svg.indexOf('class="spectacles"')).toBeGreaterThan(index);
          }
        }
        const sleeping = guest(p, "lie");
        expect(sleeping).toContain('class="sleeping-eyes"');
        expect(sleeping).not.toContain("data-eyes");
      }
    }
  }
});
