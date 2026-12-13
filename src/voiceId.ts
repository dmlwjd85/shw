// 대사 글자로 안정적인 음성 파일 이름을 만든다(FNV-1a 32비트). 대사를 고치면 이름도 바뀌어 옛 녹음이 잘못 붙지 않는다.
export function voiceId(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return "v" + h.toString(16).padStart(8, "0");
}
