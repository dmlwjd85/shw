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
function legs(id: string, stage: boolean) {
  const paths = [
    "M121 277 Q121 316 129 354 C127 379 136 408 134 433 L132 451 Q141 459 151 451 C149 420 157 386 155 364 Q158 316 157 277Z",
    "M164 277 Q158 327 164 360 C163 390 170 416 170 452 L189 452 C183 403 200 395 191 350 L200 277Z",
  ];
  return paths
    .map(
      (
        d,
      ) => `<path d="${d}" fill="url(#${id}silk)" stroke="#bd8084" stroke-width=".8"/>
 <path d="${d}" fill="url(#${id}lace)" opacity="${stage ? 0.18 : 0.96}"/><path d="${d}" fill="url(#${id}shadow)"/>`,
    )
    .join("");
}
function shoes(n: number) {
  const h = [61, 61, 68, 61, 61, 61, 61, 61, 58, 62, 62, 68, 55, 79, 93, 55][n];
  return image("shoe" + n, 123, 485 - h, 74, h);
}
function opaque(name: string, content: string) {
  // Remap only sprite alpha. Preserve cutouts, bright edges and original RGB.
  const filter = "ink" + serial++;
  const curve =
    name.startsWith("acc") && Number(name.slice(3)) < 16
      ? "0 .55 1 1 1 1 1 1 1"
      : "0 0 .20 .78 1 1 1 1 1";
  return `<defs><filter id="${filter}" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncA type="table" tableValues="${curve}"/></feComponentTransfer></filter></defs><g filter="url(#${filter})">${content}</g>`;
}
function accessory(n: number, b: number) {
  if (n < 0) return "";
  const name = "acc" + n;
  const y = b === 0 ? 4 : 12;
  let rect = [101, 48, 33, 34];
  if (n === 0 || n === 10) rect = [127, y, 66, 40];
  if (n >= 16 && n < 20) rect = [102, 49, 39, 32];
  if (n >= 20 && n < 24) rect = [92, 18, 136, 104];
  if (n >= 24) rect = [101, y, 118, 58];
  const [left, top, w, h] = rect;
  const drawn = opaque(
    name,
    image(name, left, top, w, h, n >= 20 ? "none" : "xMidYMid meet"),
  );
  if (n < 20 || n >= 24) return drawn;
  // The ear pads tuck behind the cheeks.
  const rim = "rim" + serial++;
  return `<clipPath id="${rim}"><path d="M80 0H240V130H195Q184 96 195 70Q160 45 125 70Q136 96 125 130H80Z"/></clipPath><g clip-path="url(#${rim})">${drawn}</g>`;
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
  // The face artwork includes the original doll's neckline. Cut only the centre
  // below the chin so loose locks and braids fall over either shoulder.
  const inset = b === 3 ? 4 : 0;
  const crop = "hair" + serial++;
  const open = [12, 12, 18, 15, 12, 15, 12, 17][b];
  const cut = [125, 122, 126, 119, 121, 121, 121, 120][b];
  return `<defs><clipPath id="${crop}"><path clip-rule="evenodd" d="M${x + inset} 0H${x + w - inset}V265H${x + inset}Z M${160 - open} ${cut} Q160 ${cut + 4} ${160 + open} ${cut} L${160 + open + 1} 143L160 147L${159 - open} 143Z"/></clipPath></defs><g clip-path="url(#${crop})">${image((a ? "k" : "h") + b, x, y, w, h)}</g>${accessory(e, b)}`;
}
// Relaxed wrist to the side, opposite hand resting across the waist.
function arms(id: string) {
  const fill = "url(#" + id + "skin)";
  return `<g fill="${fill}" stroke="#99574d" stroke-width=".65" stroke-linejoin="round">
 <path d="M135 175 C110 178 99 207 88 222 Q86 236 72 267 L73 278 Q74 284 70 283 L68 276 L63 291 Q61 295 60 290 L62 277 L57 289 Q54 291 55 286 L58 274 L53 283 Q50 285 52 279 L58 266 Q68 226 72 215 Q95 159 134 149Z"/>
 <path d="M183 159 Q204 176 214 214 L227 211 Q216 151 186 142Z"/>
 </g>`;
}
function wrist(id: string) {
  return `<g fill="url(#${id}skin)" stroke="#99574d" stroke-width=".7"><path d="M211 202 Q203 207 174 220 L159 220 Q155 222 158 224 L166 225 L155 231 Q152 234 157 234 L167 231 L160 235 Q158 239 164 237 L174 233 L169 237 Q170 240 175 237 L184 230 Q224 223 227 212 Q229 207 223 198" />
<path d="M182 215L189 231" fill="none" stroke="#bf873b" stroke-width="3"/><path d="M182 215L189 231" stroke="ivory" stroke-linecap="round" stroke-width="2.6" stroke-dasharray=".3 3"/></g>`;
}
export function art(items: number[], part = -1) {
  const [a, b, n, d, e, p] = items;
  const svg = (box: string, s: string) =>
    `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" class="doll">${s}</svg>`;
  const stage = n >= 20;
  const dress = stage
    ? image("d" + n, 89, 127, 142, 198)
    : n === 4
      ? image("d4", 65, 131, 190, 224)
      : image("d" + n, 64, 126, 192, 219);
  if (part === 0 || part === 1) return svg("60 12 200 239", head(a, b, -1));
  if (part === 2)
    return svg(stage ? "84 122 152 208" : "59 118 202 244", dress);
  if (part >= 3) {
    const name = ["shoe", "acc", "pet", "st"][part - 3] + items[part];
    const item = image(name, 5, 5, 130, 110, "xMidYMid meet");
    return svg("0 0 140 120", part === 4 ? opaque(name, item) : item);
  }
  const id = "doll" + serial++;
  const neck = `<path d="M148 103L145 130L121 146L160 169L199 146L175 130L172 103Z" fill="url(#${id}skin)"/>`;
  const pet = p < 0 ? "" : image("pet" + p, 10, 380, 93, 102, "xMidYMax meet");
  const outfit = `<g class="gown">${dress}</g>`;
  return svg(
    "0 0 320 500",
    materials(id, a) +
      '<ellipse cx="160" cy="480" rx="55" ry="8" fill="#623365" opacity=".17"/>' +
      legs(id, stage) +
      shoes(d) +
      `<g class="breathe">${neck}${stage ? outfit : arms(id) + outfit + wrist(id)}<g class="head">${head(a, b, e)}</g></g>${pet}`,
  );
}
