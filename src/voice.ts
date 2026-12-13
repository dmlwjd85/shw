import { isApp } from "./platform";
// 말풍선 대사 목소리: 말풍선이 뜰 때 같은 대사의 녹음을 들려주고, 새 말풍선이 뜨면 앞 목소리는 멈춘다.
// 녹음 파일(public/voice/<대사 번호>.mp3)은 필요할 때만 불러온다(설치용 미리받기 목록에는 넣지 않는다).
// 소리는 배경음악과 같은 Web Audio 로 재생해, 첫 터치로 열린 오디오를 그대로 쓴다(아이폰 사파리 포함).
import { createElement, Mic, MicOff } from "lucide";
import { voiceId } from "./voiceId";

export { voiceId };
export const voiceKey = "shw.voice.1";
/** 말풍선과 소리가 동시에 시작하는 것보다 아주 살짝 늦게 들려 준다(초) */
export const lead = 0.12;
/** 말풍선 효과음(#21) 중 가장 긴 것(반짝임 약 0.52초)이 끝난 뒤 목소리를 시작한다 */
export const afterChime = 0.58;
export function voiceDelay(chimes: boolean) {
  return chimes ? afterChime : lead;
}
export type VoicePrefs = { on: boolean };
type Store = Pick<Storage, "getItem" | "setItem">;

export function loadVoicePrefs(store?: Store): VoicePrefs {
  const base = { on: !isApp };
  try {
    const v = JSON.parse((store ?? localStorage).getItem(voiceKey) || "null");
    if (v && typeof v.on === "boolean") base.on = v.on;
  } catch {
    /* 저장값이 없거나 깨졌으면 기본값 */
  }
  return base;
}
export function saveVoicePrefs(prefs: VoicePrefs, store?: Store) {
  try {
    (store ?? localStorage).setItem(voiceKey, JSON.stringify(prefs));
  } catch {
    /* 저장 공간이 없어도 목소리는 계속 */
  }
}

type Host = {
  ctx: () => AudioContext | undefined;
  /** 목소리가 나는 동안 true, 끝나면 false */
  duck: (on: boolean) => void;
  box: HTMLElement;
};

export function mountVoice(host: Host) {
  const prefs = loadVoicePrefs();
  const buffers = new Map<string, Promise<AudioBuffer | null>>();
  let current: AudioBufferSourceNode | null = null;
  let token = 0;

  function load(id: string, ctx: AudioContext) {
    let p = buffers.get(id);
    if (!p) {
      p = fetch(import.meta.env.BASE_URL + "voice/" + id + ".mp3")
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((data) => (data ? ctx.decodeAudioData(data) : null))
        .catch(() => null);
      buffers.set(id, p);
      // 오래된 것부터 버려 메모리를 아낀다.
      while (buffers.size > 24) buffers.delete(buffers.keys().next().value!);
      void p.then((b) => {
        if (!b && buffers.get(id) === p) buffers.delete(id); // 실패는 다음에 다시 시도
      });
    }
    return p;
  }
  function stop() {
    token++;
    const old = current;
    current = null;
    if (old) {
      old.onended = null;
      try {
        old.stop();
      } catch {
        /* 이미 멈춤 */
      }
      old.disconnect();
      host.duck(false);
    }
  }
  async function play(text: string, delay = lead) {
    stop();
    const ctx = host.ctx();
    if (!prefs.on || !ctx || document.hidden) return;
    const mine = token;
    const buffer = await load(voiceId(text), ctx);
    if (!buffer || mine !== token || !prefs.on) return;
    try {
      if (ctx.state === "suspended") await ctx.resume();
      if (mine !== token) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => {
        if (current === source) {
          current = null;
          host.duck(false);
        }
      };
      current = source;
      host.duck(true);
      source.start(ctx.currentTime + delay);
    } catch {
      current = null;
      host.duck(false);
    }
  }

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "voice-toggle";
  function paint() {
    toggle.replaceChildren(createElement(prefs.on ? Mic : MicOff));
    toggle.classList.toggle("on", prefs.on);
    toggle.setAttribute("aria-pressed", String(prefs.on));
    const label = prefs.on ? "인형 목소리 끄기" : "인형 목소리 켜기";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
  paint();
  toggle.onclick = () => {
    prefs.on = !prefs.on;
    saveVoicePrefs(prefs);
    paint();
    if (!prefs.on) stop();
  };
  // 음악 켬/끔 버튼 바로 옆에 둔다.
  const anchor = host.box.querySelector(".bgm-toggle");
  if (anchor) anchor.after(toggle);
  else host.box.append(toggle);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  return { prefs, play, stop };
}
