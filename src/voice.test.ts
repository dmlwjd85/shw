import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { expect, it } from "vitest";
import { lines } from "./dialogue";
import { voiceId } from "./voiceId";
import {
  loadVoicePrefs,
  saveVoicePrefs,
  voiceKey,
  voiceDelay,
  lead,
} from "./voice";
import { bgmKey, duckRatio, bgmLevel } from "./bgm";

const all = [...new Set(Object.values(lines).flat() as string[])];

it("대사마다 안정적이고 서로 다른 음성 파일 이름이 나온다", () => {
  expect(voiceId("안녕!")).toBe(voiceId("안녕!"));
  expect(voiceId("안녕!")).not.toBe(voiceId("안녕?"));
  expect(voiceId("안녕!")).toMatch(/^v[0-9a-f]{8}$/);
  expect(new Set(all.map(voiceId)).size).toBe(all.length);
});
it("모든 대사에 녹음 파일이 있고, 쓰이지 않는 파일은 없다", () => {
  const want = new Set(all.map((t) => voiceId(t) + ".mp3"));
  const have = new Set(readdirSync("public/voice"));
  expect(all.filter((t) => !have.has(voiceId(t) + ".mp3"))).toEqual([]);
  expect([...have].filter((f) => !want.has(f))).toEqual([]);
});
it("녹음 파일은 작고 비어 있지 않다(총 6MB 이하, 한 줄 60KB 이하)", () => {
  let sum = 0;
  for (const f of readdirSync("public/voice")) {
    const n = statSync("public/voice/" + f).size;
    expect(n).toBeGreaterThan(2000);
    expect(n).toBeLessThan(60000);
    sum += n;
  }
  expect(sum).toBeLessThan(6 * 1024 * 1024);
});
it("녹음 파일은 설치용 미리받기 목록에 들어가지 않는다", () => {
  expect(readFileSync("stamp.mjs", "utf8")).toContain('.endsWith(".mp3")');
});
it("목소리 설정은 새 저장 키에 따로 저장되고 기존 키를 건드리지 않는다", () => {
  const mem = new Map<string, string>();
  const store = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
  };
  expect(loadVoicePrefs(store)).toEqual({ on: true });
  saveVoicePrefs({ on: false }, store);
  expect([...mem.keys()]).toEqual([voiceKey]);
  expect(loadVoicePrefs(store)).toEqual({ on: false });
  mem.set(voiceKey, "not json");
  expect(loadVoicePrefs(store)).toEqual({ on: true });
  mem.set(voiceKey, '{"on":"yes"}');
  expect(loadVoicePrefs(store)).toEqual({ on: true });
  expect(voiceKey).not.toBe("shw.book.1");
  expect(voiceKey).not.toBe(bgmKey);
  expect(existsSync("public/voice")).toBe(true);
});
it("목소리가 나는 동안 배경음악은 낮아지지만 완전히 꺼지지는 않는다", () => {
  expect(duckRatio).toBeGreaterThan(0.1);
  expect(duckRatio).toBeLessThan(0.6);
  expect(bgmLevel * duckRatio).toBeGreaterThan(0.02);
});
it("말풍선 효과음이 켜져 있으면 효과음이 끝난 뒤에 목소리가 시작된다", () => {
  expect(voiceDelay(true)).toBeGreaterThanOrEqual(0.53);
  expect(voiceDelay(false)).toBe(lead);
});
