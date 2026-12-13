// 배경음악: 곡 고르기, 켬/끔, Web Audio 로 끊김 없이 반복 재생.
// 곡 파일(public/bgm/song1~3.mp3)은 끝과 처음이 서로 스며들게 이어져 있어서(앞뒤 무음·페이드 없음)
// AudioBufferSourceNode 의 loop 로 그대로 반복합니다.
import {
  createElement,
  ListMusic,
  Volume2,
  VolumeX,
  Bell,
  BellOff,
} from "lucide";
import { createChimes } from "./chime";
import type { Cue } from "./dialogue";

export const songs = [
  { name: "콩콩 나들이", file: "song1.mp3" },
  { name: "파스텔 시티팝", file: "song2.mp3" },
  { name: "포근한 오르골", file: "song3.mp3" },
] as const;
export const bgmKey = "shw.bgm.1";
/** 효과음(말 건네는 멜로디 등)보다 작게 */
export const bgmLevel = 0.2;
/** 인형 목소리가 나는 동안 배경음악에 곱하는 비율 */
export const duckRatio = 0.3;
export type Prefs = { song: number; on: boolean; chimes: boolean };
type Store = Pick<Storage, "getItem" | "setItem">;

export function loadPrefs(store?: Store): Prefs {
  const base = { song: 0, on: true, chimes: true };
  try {
    const v = JSON.parse((store ?? localStorage).getItem(bgmKey) || "null");
    if (v && Number.isInteger(v.song) && v.song >= 0 && v.song < songs.length)
      base.song = v.song;
    if (v && typeof v.on === "boolean") base.on = v.on;
    if (v && typeof v.chimes === "boolean") base.chimes = v.chimes;
  } catch {
    /* 저장값이 없거나 깨졌으면 기본값 */
  }
  return base;
}
export function savePrefs(prefs: Prefs, store?: Store) {
  try {
    (store ?? localStorage).setItem(bgmKey, JSON.stringify(prefs));
  } catch {
    /* 저장 공간이 없어도 음악은 계속 */
  }
}

export function mountBgm(host: HTMLElement = document.body) {
  const prefs = loadPrefs();
  let ctx: AudioContext | undefined;
  let chimes: ReturnType<typeof createChimes> | undefined;
  function chime(cue: Cue["type"]) {
    if (!prefs.chimes || !ctx || document.hidden) return;
    try {
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      (chimes ??= createChimes(ctx)).play(cue);
    } catch {
      // 소리를 지원하지 않아도 말풍선은 그대로 보여 준다.
    }
  }
  let playing: {
    song: number;
    source: AudioBufferSourceNode;
    level: GainNode;
  } | null = null;
  let token = 0;
  // 인형 목소리가 나는 동안 음악을 낮춘다.
  let ducked = false;
  const target = () => bgmLevel * (ducked ? duckRatio : 1);
  function duck(on: boolean) {
    ducked = on;
    if (!playing || !ctx) return;
    const g = playing.level.gain,
      t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(target(), t + (on ? 0.15 : 0.6));
  }
  const decoded = new Map<number, Promise<AudioBuffer>>();
  const url = (i: number) => import.meta.env.BASE_URL + "bgm/" + songs[i].file;

  function decode(i: number) {
    if (!decoded.has(i))
      decoded.set(
        i,
        fetch(url(i))
          .then((res) => {
            if (!res.ok) throw new Error("bgm " + res.status);
            return res.arrayBuffer();
          })
          .then((data) => ctx!.decodeAudioData(data))
          .catch((err) => {
            decoded.delete(i);
            throw err;
          }),
      );
    return decoded.get(i)!;
  }
  function release(fade: number) {
    const old = playing;
    playing = null;
    if (!old || !ctx) return;
    const t = ctx.currentTime;
    old.level.gain.cancelScheduledValues(t);
    old.level.gain.setValueAtTime(old.level.gain.value, t);
    old.level.gain.linearRampToValueAtTime(0, t + fade);
    old.source.stop(t + fade + 0.05);
    old.source.onended = () => old.level.disconnect();
  }
  async function sync() {
    if (!ctx) return;
    if (!prefs.on) {
      token++;
      release(0.4);
      return;
    }
    if (playing?.song === prefs.song) return;
    const mine = ++token;
    const want = prefs.song;
    try {
      const buffer = await decode(want);
      if (mine !== token) return;
      void ctx.resume().catch(() => {});
      release(0.6);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = 0;
      source.loopEnd = buffer.duration;
      const level = ctx.createGain();
      const t = ctx.currentTime;
      level.gain.setValueAtTime(0, t);
      level.gain.linearRampToValueAtTime(target(), t + 1.4);
      source.connect(level).connect(ctx.destination);
      source.start(t);
      playing = { song: want, source, level };
    } catch {
      /* 곡을 못 불러와도 앱은 그대로 쓸 수 있어요(오프라인 등) */
    }
  }
  function unlock() {
    if (ctx || !window.AudioContext) return;
    try {
      ctx = new AudioContext();
      void ctx.resume().catch(() => {});
      void sync();
    } catch {
      /* 오디오를 못 쓰는 환경 */
    }
  }
  // 브라우저는 사용자의 첫 터치 뒤에만 소리를 허용한다.
  for (const type of ["pointerdown", "keydown"])
    document.addEventListener(type, unlock, { capture: true, once: true });
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) {
      chimes?.stop();
      void ctx.suspend().catch(() => {});
    } else if (prefs.on || prefs.chimes) void ctx.resume().catch(() => {});
  });

  const box = document.createElement("div");
  box.className = "bgm";
  const toggle = document.createElement("button");
  toggle.type = "button";
  const menu = document.createElement("button");
  menu.type = "button";
  menu.className = "bgm-menu";
  menu.setAttribute("aria-label", "배경음악 곡 고르기와 말풍선 소리 설정");
  menu.title = "곡 고르기와 말풍선 소리 설정";
  menu.setAttribute("aria-expanded", "false");
  menu.append(createElement(ListMusic));
  const list = document.createElement("div");
  list.className = "bgm-list";
  list.hidden = true;
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", "소리 설정");
  const songButtons = songs.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.song = String(i);
    b.textContent = s.name;
    list.append(b);
    return b;
  });
  const effects = document.createElement("button");
  effects.type = "button";
  effects.className = "bubble-sound";
  effects.setAttribute("aria-label", "말풍선 소리");
  list.append(effects);
  box.append(list, toggle, menu);
  host.append(box);

  function paint() {
    effects.setAttribute("aria-pressed", String(prefs.chimes));
    effects.replaceChildren(
      createElement(prefs.chimes ? Bell : BellOff),
      prefs.chimes ? "말풍선 소리 켬" : "말풍선 소리 끔",
    );
    toggle.replaceChildren(createElement(prefs.on ? Volume2 : VolumeX));
    toggle.className = "bgm-toggle" + (prefs.on ? " on" : "");
    toggle.setAttribute("aria-pressed", String(prefs.on));
    const label = prefs.on ? "배경음악 끄기" : "배경음악 켜기";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    songButtons.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === prefs.song));
      b.className = i === prefs.song ? "chosen" : "";
    });
  }
  paint();
  toggle.onclick = () => {
    prefs.on = !prefs.on;
    savePrefs(prefs);
    paint();
    unlock();
    void sync();
  };
  effects.onclick = () => {
    prefs.chimes = !prefs.chimes;
    savePrefs(prefs);
    paint();
    if (prefs.chimes) chime("tap");
    else chimes?.stop();
  };
  menu.onclick = () => {
    list.hidden = !list.hidden;
    menu.setAttribute("aria-expanded", String(!list.hidden));
  };
  list.onclick = (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>(
      "button[data-song]",
    );
    if (!b) return;
    prefs.song = Number(b.dataset.song);
    prefs.on = true; // 곡을 고르면 바로 들려준다
    savePrefs(prefs);
    paint();
    unlock();
    void sync();
    list.hidden = true;
    menu.setAttribute("aria-expanded", "false");
  };
  document.addEventListener("pointerdown", (e) => {
    if (!list.hidden && !box.contains(e.target as Node)) {
      list.hidden = true;
      menu.setAttribute("aria-expanded", "false");
    }
  });
  return { prefs, sync, chime, duck, box, ctx: () => ctx };
}
