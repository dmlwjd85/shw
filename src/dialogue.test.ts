import { expect, it } from "vitest";
import {
  lines,
  total,
  createSpeaker,
  topicsFor,
  timeTopic,
  type Cue,
} from "./dialogue";
import {
  faces,
  pets,
  places,
  hairNames,
  gripNames,
  collections,
} from "./content";
import { loadPrefs, savePrefs, songs, bgmKey } from "./bgm";

const all = Object.values(lines).flat() as string[];

it("대사는 모두 합쳐 150줄 이상이고 서로 다르다", () => {
  expect(total).toBeGreaterThanOrEqual(150);
  expect(new Set(all).size).toBe(all.length);
});
it("말투와 길이: 짧은 반말이고 문장부호로 끝나며 빈칸·금지어가 없다", () => {
  const banned = [
    "못생",
    "뚱뚱",
    "바보",
    "멍청",
    "죽",
    "때리",
    "미워",
    "꺼져",
    "대박",
    "레전드",
    "ㅋ",
    "ㅎ",
    "{",
    "}",
  ];
  for (const s of all) {
    expect(s.trim(), s).toBe(s);
    expect(s.length, s).toBeLessThanOrEqual(30);
    expect(s, s).toMatch(/[.!?~]$/);
    expect(s, s).not.toMatch(/요[.!?~]*$/);
    expect(s, s).not.toMatch(/습니다|입니다/);
    for (const w of banned) expect(s.includes(w), s + " / " + w).toBe(false);
  }
});
it("표정·동물·배경·시간대마다 전용 대사가 있다", () => {
  for (let i = 0; i < faces.length; i++)
    expect(
      lines[("face." + i) as keyof typeof lines]?.length,
    ).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < pets.length; i++)
    expect(
      lines[("pet." + i) as keyof typeof lines]?.length,
    ).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < places.length; i++)
    expect(
      lines[("bg." + i) as keyof typeof lines]?.length,
    ).toBeGreaterThanOrEqual(2);
  for (let h = 0; h < 24; h++)
    expect(lines[timeTopic(h)].length).toBeGreaterThan(0);
  expect(collections.length).toBe(9);
});
it("모든 상황 신호는 대사를 돌려준다", () => {
  const cues: Cue[] = [
    { type: "greet", first: true, hour: 9 },
    { type: "greet", first: false, hour: 23 },
    { type: "tap" },
    { type: "idle" },
    { type: "skin" },
    { type: "decor" },
    { type: "prop" },
    { type: "shuffle" },
    { type: "undo" },
    { type: "finish" },
    { type: "save" },
    { type: "png" },
    { type: "hold.release" },
    { type: "item.off" },
    { type: "hat" },
    { type: "hat.off" },
    { type: "glasses" },
    { type: "bag" },
    { type: "outfit" },
    { type: "shoes" },
    { type: "shoes", boots: true },
    ...hairNames.map((name): Cue => ({ type: "hair", name })),
    ...gripNames.map((name): Cue => ({ type: "held", name })),
    ...collections.map((_, collection): Cue => ({
      type: "outfit",
      collection,
    })),
    ...faces.map((_, n): Cue => ({ type: "face", n })),
    ...pets.map((_, n): Cue => ({ type: "pet", n })),
    ...places.map((_, n): Cue => ({ type: "bg", n })),
  ];
  const speaker = createSpeaker(() => 0.5);
  for (const cue of cues) {
    for (const t of topicsFor(cue))
      expect(lines[t], JSON.stringify(cue)).toBeDefined();
    expect(speaker.say(cue).length).toBeGreaterThan(0);
  }
});
it("같은 신호를 계속 눌러도 같은 말이 연달아 나오지 않고 최근 말은 쉰다", () => {
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const cue of [
    { type: "tap" },
    { type: "idle" },
    { type: "face", n: 3 },
    { type: "bg", n: 5 },
    { type: "pet", n: 2 },
  ] as Cue[]) {
    const speaker = createSpeaker(rand, 12);
    const out: string[] = [];
    for (let i = 0; i < 500; i++) out.push(speaker.say(cue));
    for (let i = 1; i < out.length; i++) expect(out[i]).not.toBe(out[i - 1]);
    const pool = topicsFor(cue).flatMap((t) => lines[t] as readonly string[]);
    const gap = Math.min(12, pool.length - 1);
    for (let i = gap; i < out.length; i++)
      expect(out.slice(i - gap, i)).not.toContain(out[i]);
  }
});
it("탭 대사는 20줄 이상 골고루 나온다", () => {
  const speaker = createSpeaker(Math.random, 6);
  const seen = new Set<string>();
  for (let i = 0; i < 400; i++) seen.add(speaker.say({ type: "tap" }));
  expect(seen.size).toBe(lines.tap.length);
});
it("배경음악 설정은 저장하고 불러오며 깨진 값은 기본값으로 돌린다", () => {
  const mem = new Map<string, string>();
  const store = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
  };
  expect(loadPrefs(store)).toEqual({ song: 0, on: true, chimes: true });
  savePrefs({ song: 2, on: false, chimes: true }, store);
  expect(loadPrefs(store)).toEqual({ song: 2, on: false, chimes: true });
  mem.set(bgmKey, '{"song":1,"on":false}');
  expect(loadPrefs(store)).toEqual({ song: 1, on: false, chimes: true });
  savePrefs({ song: 1, on: true, chimes: false }, store);
  expect(loadPrefs(store)).toEqual({ song: 1, on: true, chimes: false });
  mem.set(bgmKey, '{"song":9,"on":"yes","chimes":"no"}');
  expect(loadPrefs(store)).toEqual({ song: 0, on: true, chimes: true });
  mem.set(bgmKey, "not json");
  expect(loadPrefs(store)).toEqual({ song: 0, on: true, chimes: true });
  expect(songs.length).toBe(3);
  expect(bgmKey).not.toBe("shw.book.1");
});
