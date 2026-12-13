import { expect, it } from "vitest";
import { chimeSamples, soundFor } from "./chime";

it("말풍선 상황에 맞는 음색으로 짧게 재생한다", () => {
  expect(soundFor("tap")).toBe("hello");
  expect(soundFor("idle")).toBe("soft");
  expect(soundFor("outfit")).toBe("pop");
  expect(soundFor("pet")).toBe("pet");
  expect(soundFor("finish")).toBe("sparkle");
  expect(soundFor("save")).toBe("sparkle");
});
it("효과음에 무음이나 과한 피크가 없고 양 끝은 부드럽게 이어진다", () => {
  for (const rate of [44100, 48000]) {
    for (const sound of ["hello", "soft", "pop", "pet", "sparkle"] as const) {
      const samples = chimeSamples(sound, rate);
      const peak = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      expect(peak).toBeGreaterThan(0.03);
      expect(peak).toBeLessThan(0.16);
      expect(samples.length / rate).toBeLessThan(0.55);
      expect(samples[0]).toBe(0);
      expect(samples.at(-1)).toBeCloseTo(0, 6);
    }
  }
});
