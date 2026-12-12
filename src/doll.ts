// A 320 × 500 paper doll. All wardrobe, scene and PNG layers share this coordinate system.
const sprites = import.meta.glob<string>("./sprites/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export function asset(name: string) {
  const url = sprites["./sprites/" + name + ".webp"];
  if (!url) throw new Error("Missing illustration: " + name);
  return url;
}
function image(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fit = "none",
) {
  return `<image href="${asset(name)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${fit}"/>`;
}
function mirror(s: string) {
  return '<g transform="translate(320 0) scale(-1 1)">' + s + "</g>";
}
function pair(s: string) {
  return s + mirror(s);
}
let serial = 0;
function materials(id: string, tan: number) {
  const [dark, mid, light] = tan
    ? ["#9e503b", "#ce8256", "#f5b785"]
    : ["#dc8d85", "#ffcbb6", "#fff1dd"];
  return `<defs>
 <linearGradient id="${id}skin"><stop stop-color="${dark}"/><stop offset=".19" stop-color="${mid}"/><stop offset=".64" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
 <linearGradient id="${id}silk"><stop stop-color="#ddaeb3"/><stop offset=".28" stop-color="#ffe6df"/><stop offset=".59" stop-color="#fff8ef"/><stop offset="1" stop-color="#f4c9cb"/></linearGradient>
 <linearGradient id="${id}shadow" x2="0" y2="1"><stop stop-color="#773460" stop-opacity=".51"/><stop offset=".44" stop-color="#f49ea7" stop-opacity=".03"/></linearGradient>
 <pattern id="${id}lace" width="13" height="19" patternUnits="userSpaceOnUse">
 <path d="M0 0L13 19M13 0L0 19" stroke="white" fill="none" stroke-width=".65"/>
 <path d="M6.5 6Q7 9 10 9.5Q7 10 6.5 13Q6 10 3 9.5Q6 9 6.5 6" fill="white"/>
 </pattern></defs>`;
}
function legs(id: string) {
  const leg =
    "M126 284 Q125 324 129 350 C124 377 137 406 134 437 L132 453 Q141 464 152 453 C148 416 159 389 156 362 Q159 318 157 284Z";
  return pair(`<path d="${leg}" fill="url(#${id}silk)" stroke="#bd8084" stroke-width=".8"/>
 <path d="${leg}" fill="url(#${id}lace)"/><path d="${leg}" fill="url(#${id}shadow)"/>`);
}
function shoes(n: number) {
  return image("shoe" + n, 124, 426, 72, 61);
}
function accessory(n: number) {
  if (n < 0) return "";
  if (n === 0 || n === 10)
    return image("acc" + n, 126, 7, 68, 42, "xMidYMax meet");
  return image("acc" + n, 100, 46, 38, 40, "xMidYMid meet");
}
function head(a: number, b: number, e: number) {
  // Anchor each chin just above the neckline, independent of hair length.
  const [x, y, w, h] = [
    [103, 19, 114, 220],
    [108, 31, 104, 213],
    a ? [96, 32, 128, 205] : [96, 33, 128, 185],
    [105, 27, 105, 215],
    [102, 32, 116, 202],
    [107, 31, 106, 202],
    [98, 32, 124, 213],
    [108, 32, 104, 197],
  ][b];
  return image((a ? "k" : "h") + b, x, y, w, h) + accessory(e);
}
function bracelet(x: number, y: number, angle: number) {
  return `<g transform="translate(${x} ${y}) rotate(${angle})" fill="ivory" stroke="#cf9257" stroke-width=".6">
 <path d="M-6 0Q0 3 6 0" fill="none" stroke-width="2"/>
 <circle cx="-5" cy="0" r="1.6"/><circle cx="-2" cy="1" r="1.7"/><circle cx="1" cy="1" r="2.1" fill="#dc9cc9"/><circle cx="4" cy="0" r="1.6"/></g>`;
}
// Each hand has its own silhouette. The wrist is the origin of the waving motion.
function arm(pose: number) {
  if (pose === 0 || pose === 2) {
    const hand =
      pose === 0
        ? "M-5 3 Q-10 -4 -10 -10 L-14 -19 Q-14 -22 -12 -21 L-7 -14 L-9 -26 Q-8 -30 -6 -27 L-3 -16 L-3 -29 Q-1 -33 0 -29 L1 -16 L4 -26 Q6 -29 7 -25 L6 -10 L11 -14 Q15 -15 13 -11 L8 -4 L5 3Z"
        : "M-6 3 L-9 -9 L-16 -28 Q-15 -32 -12 -29 L-3 -14 L1 -32 Q4 -36 5 -31 L3 -13 Q10 -13 10 -7 L5 3Z";
    return `<path d="M106 155 Q93 167 75 188 Q66 198 60 192 Q56 185 64 177 L98 144Z"/>
 <g transform="translate(66 187)"><g class="${pose === 0 ? "wave" : ""}">
 <path d="M7 0 C6 -15 -7 -36 -6 -55 L-16 -54 Q-17 -17 -8 5 Q2 13 7 0"/>
 <g transform="translate(-11 -54) rotate(-10)"><path d="${hand}"/>${bracelet(0, 3, 0)}</g></g></g>`;
  }
  if (pose === 1)
    return `<path d="M107 178 C105 182 97 198 103 205 Q109 211 120 204 L141 184 Q146 180 152 182 L158 185 Q162 186 159 182 L150 175 Q153 169 158 169 Q162 168 159 165 Q145 160 138 174 L118 185 L122 181 Q114 183 107 178Z"/><path d="M106 177 Q111 181 122 180" fill="none" stroke="#fff5e7" stroke-width="4" stroke-dasharray="1 3" stroke-linecap="round"/>${bracelet(137, 180, 51)}`;
  if (pose === 3)
    return `<path d="M110 163 Q86 177 62 178 L32 176 L22 182 Q19 182 22 178 L25 175 L11 172 Q8 170 12 169 L18 169 L8 165 Q6 162 10 162 L25 165 L19 160 Q18 157 22 158 L34 166 Q73 162 104 143Z"/>${bracelet(37, 171, 80)}`;
  if (pose === 4)
    return `<path d="M107 150 Q86 179 81 202 L57 229 Q53 243 63 248 Q69 248 66 242 L71 245 Q77 244 71 237 L96 209 Q113 189 121 160Z"/>${bracelet(68, 231, 44)}`;
  return `<path d="M120 152 Q99 178 80 190 C74 200 60 215 49 225 L33 230 Q28 232 32 234 L41 232 L26 243 Q25 246 29 245 L40 239 L30 248 Q29 251 33 250 L45 242 L38 249 Q37 252 41 251 L52 242 L55 235 Q81 218 93 202 Q109 187 121 155Z"/>${bracelet(55, 227, 40)}`;
}
export function art(items: number[], pose = -1, part = -1) {
  const [a, b, n, d, e, p] = items;
  const svg = (box: string, s: string) =>
    `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" class="doll pose${pose}">${s}</svg>`;
  const dress = image("d" + n, 33, 126, 254, 226);
  if (part === 0 || part === 1) return svg("60 15 200 235", head(a, b, -1));
  if (part === 2) return svg("28 121 264 236", dress);
  if (part >= 3)
    return svg(
      "0 0 140 120",
      image(
        ["shoe", "acc", "pet", "st"][part - 3] + items[part],
        5,
        5,
        130,
        110,
        "xMidYMid meet",
      ),
    );
  const id = "doll" + serial++;
  const skin = (s: string) =>
    `<g fill="url(#${id}skin)" stroke="${a ? "#874936" : "#c68376"}" stroke-width=".85" stroke-linejoin="round">${s}</g>`;
  const neck = skin(
    '<path d="M148 102L147 129L118 141L160 184L202 141L173 129L172 102Z"/>',
  );
  const hands = skin(
    arm(pose) + mirror(arm(pose === 0 || pose === 2 ? -1 : pose)),
  );
  const pearls =
    '<path d="M143 128 Q160 141 177 128" stroke="#cb955e" stroke-width="2.7" fill="none"/><path d="M143 128 Q160 141 177 128" stroke="ivory" stroke-linecap="round" stroke-dasharray=".3 3" stroke-width="2.4" fill="none"/><path d="M160 133 Q153 141 160 143 Q167 141 160 133" fill="#d9b1ff" stroke="#daa144"/>';
  const pet = p < 0 ? "" : image("pet" + p, 10, 380, 93, 102, "xMidYMax meet");
  return svg(
    "0 0 320 500",
    materials(id, a) +
      `<g class="body">${legs(id)}${shoes(d)}${neck}<g class="head">${head(a, b, e)}</g>${pearls}${pose === 1 ? dress + hands : hands + dress}</g>${pet}`,
  );
}
