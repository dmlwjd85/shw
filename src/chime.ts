import type { Cue } from "./dialogue";

// 시작 시각(초), 도착 음높이(Hz), 길이(초), 음량, 시작 음높이 비율
type Note = [number, number, number, number, number];
const sounds = {
  pop: [[0, 740, 0.17, 0.108, 0.53]],
  hello: [
    [0, 659, 0.135, 0.09, 0.68],
    [0.093, 988, 0.19, 0.082, 0.68],
  ],
  pet: [
    [0, 880, 0.12, 0.077, 0.66],
    [0.091, 1175, 0.17, 0.07, 0.7],
  ],
  soft: [[0, 587, 0.23, 0.052, 0.82]],
  sparkle: [
    [0, 784, 0.25, 0.082, 0.95],
    [0.086, 988, 0.26, 0.073, 0.96],
    [0.173, 1175, 0.35, 0.068, 0.97],
  ],
} satisfies Record<string, Note[]>;
type Sound = keyof typeof sounds;
export function soundFor(cue: Cue["type"]): Sound {
  switch (cue) {
    case "greet":
    case "tap":
    case "shuffle":
      return "hello";
    case "pet":
      return "pet";
    case "idle":
    case "undo":
    case "item.off":
    case "hat.off":
    case "hold.release":
      return "soft";
    case "finish":
    case "save":
    case "png":
      return "sparkle";
    default:
      return "pop";
  }
}

// 처음엔 통통 튀듯 올라가고, 끝은 잔향만 남기고 부드럽게 사라진다.
export function chimeSamples(sound: Sound, rate: number) {
  const notes = sounds[sound];
  const end = Math.max(...notes.map(([delay, , duration]) => delay + duration));
  const samples = new Float32Array(Math.ceil(rate * end));
  for (const [delay, hz, duration, level, start] of notes) {
    const offset = Math.round(delay * rate);
    const length = Math.round(duration * rate);
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const pitch = 1 - (1 - start) * Math.exp(-t / 0.026);
      phase += (2 * Math.PI * hz * pitch) / rate;
      const attack = Math.min(1, t / 0.006);
      const envelope = level * attack * (1 - i / length) ** 3;
      const shimmer = sound === "sparkle" ? 2.99 : 2;
      samples[offset + i] +=
        envelope * (Math.sin(phase) + 0.17 * Math.sin(shimmer * phase));
    }
  }
  return samples;
}

export function createChimes(ctx: AudioContext) {
  const buffers = new Map<Sound, AudioBuffer>();
  let current: GainNode | undefined;
  function stop() {
    if (!current) return;
    current.gain.setTargetAtTime(0, ctx.currentTime, 0.004);
    current = undefined;
  }
  function play(cue: Cue["type"]) {
    const sound = soundFor(cue);
    let buffer = buffers.get(sound);
    if (!buffer) {
      const data = chimeSamples(sound, ctx.sampleRate);
      buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
      buffer.copyToChannel(data, 0);
      buffers.set(sound, buffer);
    }
    stop();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    current = gain;
    source.buffer = buffer;
    source.connect(gain).connect(ctx.destination);
    source.onended = () => {
      if (current === gain) current = undefined;
      gain.disconnect();
    };
    source.start();
  }
  return { play, stop };
}
