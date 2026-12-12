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
function arm() {
  return `<path d="M116 148 C107 161 95 176 82 190 C73 201 60 215 48 224 L35 227 Q31 229 35 231 L41 230 L26 239 Q23 242 28 241 L39 236 L26 245 Q24 249 29 247 L42 240 L33 248 Q32 251 36 250 L46 243 L41 249 Q40 252 44 251 Q52 245 55 234 C69 224 81 216 93 201 Q113 181 129 156Z"/>${bracelet(55, 227, 40)}`;
}
export function art(items: number[], part = -1) {
  const [a, b, n, d, e, p] = items;
  const svg = (box: string, s: string) =>
    `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" class="doll">${s}</svg>`;
  const dress =
    n === 4
      ? image("d4", 36, 133, 248, 226)
      : image("d" + n, 33, 126, 254, 226);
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
  const hands = skin(pair(arm()));
  // Keep wrists above wide skirts while letting the puff sleeves cover the shoulders.
  const forearms =
    '<clipPath id="' +
    id +
    'front"><rect y="186" width="320" height="90"/></clipPath><g clip-path="url(#' +
    id +
    'front)">' +
    hands +
    "</g>";
  const pearls =
    '<path d="M143 128 Q160 141 177 128" stroke="#cb955e" stroke-width="2.7" fill="none"/><path d="M143 128 Q160 141 177 128" stroke="ivory" stroke-linecap="round" stroke-dasharray=".3 3" stroke-width="2.4" fill="none"/><path d="M160 133 Q153 141 160 143 Q167 141 160 133" fill="#d9b1ff" stroke="#daa144"/>';
  const pet = p < 0 ? "" : image("pet" + p, 10, 380, 93, 102, "xMidYMax meet");
  return svg(
    "0 0 320 500",
    materials(id, a) +
      `${legs(id)}${shoes(d)}<g class="breathe">${neck}<g class="head">${head(a, b, e)}</g>${pearls}${hands}<g class="gown">${dress}</g>${forearms}</g>${pet}`,
  );
}
