import type { Page, Sticker } from "./content";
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
 <linearGradient id="${id}palm" x1="0" y1="1" x2=".62" y2="0"><stop stop-color="${dark}"/><stop offset=".46" stop-color="${mid}"/><stop offset=".8" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
</defs>`;
}
// Each illustration includes the whole stance from above the knee through
// the ankle to the sole. Keep the hips aligned, even on the bent leg.
function shoes(n: number, hem?: number) {
  const width = [
    96, 96, 99, 96, 97, 97, 96, 96, 100, 96, 99, 97, 100, 97, 97, 97,
  ][n];
  const legs = image("shoe" + n, 160 - width * 0.62, 270, width, 215);
  if (!hem) return legs;
  const id = "hem" + serial++;
  return `<defs><linearGradient id="${id}shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#733850" stop-opacity=".37"/><stop offset="1" stop-color="#853852" stop-opacity="0"/></linearGradient><mask id="${id}mask" style="mask-type:alpha"><use href="#${id}legs"/></mask><g id="${id}legs">${legs}</g></defs><use href="#${id}legs"/><rect x="96" y="${hem - 14}" width="108" height="35" fill="url(#${id}shade)" mask="url(#${id}mask)"/>`;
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
// All faces share a chin at y=118. Position the cups from the ear centres,
// independently of the hair volume (in particular buns and pigtails).
const earSpan = [
  70, 68, 72, 68, 69, 68, 71, 69, 68, 68, 68, 69, 67, 69, 68, 68,
];
const crown = [17, 26, 30, 22, 26, 25, 27, 26, 24, 24, 24, 24, 19, 22, 22, 23];
export function anchor(n: number, b: number, a: number) {
  const y = b === 0 || b === 12 ? 4 : 12;
  let rect = [101, 48, 33, 34];
  if (n === 0 || n === 10) rect = [127, y, 66, 40];
  if (n >= 16 && n < 20) rect = [102, 49, 39, 32];
  if (n >= 20 && n < 24) {
    const span = earSpan[b];
    const width = span / [0.79, 0.68, 0.7, 0.79][n - 20];
    const top =
      crown[b] +
      (a && b < 8 ? [-4, -2, -6, 0, 4, 6, 4, 4][b] : 0) -
      (n === 22 ? 7 : 0);
    const height = (90 - top) / [0.8, 0.8, 0.784, 0.8][n - 20];
    rect = [160 - width / 2, top, width, height];
  }
  if (n >= 24) rect = [101, y, 118, 58];
  const [x, y0, w, h] = rect;
  return {
    x: (x + w / 2) / 3.2,
    y: (y0 + h / 2) / 5,
    size: w / 3.2,
    ratio: h / w,
  };
}
function accessory(n: number, b: number, a: number) {
  if (n < 0) return "";
  const fit = anchor(n, b, a);
  return stickerGraphic({ kind: "acc", n, angle: 0, ...fit });
}
// The headband art shows only the outer shells. Add the darker inner
// ear cushions at the lobes, tucked behind the shells and clear of the eyes.
function pads(n: number, w: number, h: number) {
  if (n < 20 || n > 23 || n === 22) return "";
  const inset = [0.36, 0.31, 0, 0.36][n - 20] * w;
  const color = ["#86658c", "#ba6d85", "", "#48847b"][n - 20];
  const foam = "foam" + serial++;
  return (
    `<defs><radialGradient id="${foam}" cy=".43" r=".6"><stop stop-color="#4b354e"/><stop offset=".66" stop-color="${color}"/><stop offset=".84" stop-color="${color}"/><stop offset="1" stop-color="#503b59"/></radialGradient></defs>` +
    [-1, 1]
      .map(
        (side) =>
          `<ellipse cx="${side * inset}" cy="${0.334 * h}" rx="${0.078 * w}" ry="${0.143 * h}" fill="url(#${foam})"/>`,
      )
      .join("")
  );
}
export function stickerGraphic(s: Sticker, local = false) {
  const name = (s.kind ?? "st") + s.n;
  const w = s.size * 3.2,
    h = w * (s.ratio ?? 1);
  const item = image(
    name,
    -w / 2,
    -h / 2,
    w,
    h,
    s.kind === "acc" && s.n >= 20 ? "none" : "xMidYMid meet",
  );
  const drawing =
    s.kind === "acc" ? pads(s.n, w, h) + opaque(name, item) : item;
  return local
    ? `<svg viewBox="${-w / 2} ${-h / 2} ${w} ${h}" aria-hidden="true">${drawing}</svg>`
    : `<g transform="translate(${s.x * 3.2} ${s.y * 5}) rotate(${s.angle})">${drawing}</g>`;
}
// Front locks follow one shoulder. The neck and collar cover the back layer.
function everydayHead(a: number, b: number, e: number) {
  const [x, y, w, h] = [
    [110, 23, 98, 97],
    [115, 23, 91, 112],
    [116, 23, 88, 95],
    [110, 22, 98, 105],
    [121, 11, 78, 107],
    [116, 21, 88, 108],
    [116, 21, 88, 117],
    a ? [112, 20, 91, 119] : [110, 22, 92, 130],
  ][b - 8];
  const ref = "cut" + serial++;
  const sprite = image((a ? "k" : "h") + b, x, y, w, h);
  const forward =
    b === 9 || b === 14
      ? "M172 122H240V215H172Z"
      : b === 15
        ? "M80 122H146V215H80Z"
        : "";
  const defs = `<defs><g id="${ref}">${sprite}</g>
 <clipPath id="${ref}front"><path d="M70 0H250V122H70Z ${forward}"/></clipPath>
 <clipPath id="${ref}back"><path clip-rule="evenodd" d="M70 121H250V220H70Z ${forward}"/></clipPath></defs>`;
  return {
    back:
      defs +
      `<g class="back-hair"><use href="#${ref}" clip-path="url(#${ref}back)"/></g>`,
    front: `<g class="head"><use href="#${ref}" clip-path="url(#${ref}front)"/>${accessory(e, b, a)}</g>`,
  };
}
function head(a: number, b: number, e: number) {
  if (b >= 8) return everydayHead(a, b, e);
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
  const inset = b === 3 || b === 6 ? 4 : 0;
  const crop = "hair" + serial++;
  // The chin and the inside edge of the locks differ between portraits.
  const chin = (
    a
      ? [125, 125, 127, 122, 114, 112, 115, 114]
      : [122, 123, 120, 122, 118, 120, 118, 120]
  )[b];
  const dx = a ? -3 : -2;
  const dy = 118 - chin;
  // Trace the neckline to the first curl instead of clipping the ends
  // of the locks. The two braids cross the neckline in opposite directions.
  const width = (
    a ? [17, 16, 19, 16, 17, 17, 17, 21] : [14, 14, 16, 12, 14, 15, 14, 15]
  )[b];
  const low = (
    a
      ? [134, 135, 135, 136, 142, 144, 140, 145]
      : [135, 137, 140, 137, 135, 134, 135, 135]
  )[b];
  const gap =
    b === 7 && a
      ? "M148 114 Q160 124 172 114L182 139Q158 153 135 138Z"
      : b === 3 && !a
        ? "M148 114 Q160 123 173 114L178 137L162 140 Q160 131 148 128Z"
        : b === 3 && a
          ? "M147 114 Q160 123 171 114L171 127L161 137H138L139 125Z"
          : `M148 114 Q160 124 172 114 L${160 + width} ${low - 6} Q160 ${low + 7} ${160 - width} ${low - 6}Z`;
  // Choose which lock falls on the chest. The other passes behind the
  // shoulder. The two halves meet in the clear space between the locks.
  const left = [false, false, true, !a, true, false, false, true][b];
  const split = b === 3 ? (a ? 136 : 181) : 160;
  const sprite = image((a ? "k" : "h") + b, x + dx, y + dy, w, h);
  const shape = `<defs><clipPath id="${crop}"><path clip-rule="evenodd" d="M${x + dx + inset} 0H${x + dx + w - inset}V265H${x + dx + inset}Z ${gap}"/></clipPath>
  <clipPath id="${crop}front"><path d="M0 0H320V123H0Z M${left ? 0 : split} 123H${left ? split : 320}V265H${left ? 0 : split}Z"/></clipPath>
  <clipPath id="${crop}back"><rect x="${left ? split : 0}" y="122" width="${left ? 320 - split : split}" height="149"/></clipPath>
  <g id="${crop}art" clip-path="url(#${crop})">${sprite}</g></defs>`;
  const layer = (side: string) =>
    `<g class="${side === "front" ? "head" : "back-hair"}"><use href="#${crop}art" clip-path="url(#${crop}${side})"/>${side === "front" ? accessory(e, b, a) : ""}</g>`;
  return { back: shape + layer("back"), front: layer("front") };
}
// Coordinates measured on each 200 × 280 garment, from the viewer's left.
// Register the collar and both cuff openings against one pose.
const fittings = [
  // collar, bent cuff x/y, hanging cuff x/y
  [99, 75, 156, 188, 232],
  [95, 74, 153, 188, 232],
  [99, 84, 156, 188, 233],
  [100, 76, 153, 188, 222],
  [98, 74, 157, 186, 221],
  [95, 71, 156, 188, 222],
  [102, 89, 141, 181, 202],
  [107, 91, 138, 185, 204],
  [100, 86, 137, 185, 205],
  [103, 96, 140, 186, 197],
  [96, 84, 136, 187, 197],
  [99, 81, 134, 184, 196],
];
function clothing(n: number) {
  if (n < 20)
    return {
      dress:
        n === 4
          ? image("d4", 65, 128, 190, 224)
          : image("d" + n, 64, 123, 192, 219),
      x: 144,
      y: 231,
    };
  const [collar, bx, by, hx, hy] = fittings[n - 20];
  const sx = 64 / (hx - collar),
    sy = 159 / hy;
  const dress = image("d" + n, 160 - collar * sx, 124, 200 * sx, 280 * sy);
  return { dress, x: 160 + (bx - collar) * sx, y: 124 + by * sy };
}

// Wrist positions stay tied to the cuffs at every scale.
function hands(x: number, y: number, tan: number) {
  return `<g class="hands">${image("hand" + tan * 2, x - 4.2, y - 4.5, 34, 30)}${image("hand" + (tan * 2 + 1), 211.5, 281.5, 21, 34)}</g>`;
}
function neckline(id: string, n: number) {
  if (n < 20) return "";
  const edge = [
    "M149 123L148 128Q150 134 160 140Q170 134 171 128L171 123",
    "M149 123V129Q151 135 160 139Q169 133 170 129L170 123",
    "M147 123V127Q160 132 173 127V123",
    "M147 123V128Q160 133 173 128V123",
    "M147 123V127Q160 131 173 127V123",
    "M147 123V127Q160 131 173 127V123",
    "M147 123V127Q160 132 173 127V123",
    "M147 123V127Q160 138 173 127V123",
    "M147 123V126Q160 130 173 126V123",
    "M147 123V127Q160 131 173 127V123",
    "M147 123V126Q160 131 173 126V123",
    "M147 123V126Q160 132 173 126V123",
  ][n - 20];
  return `<path d="${edge}Z" fill="url(#${id}throat)" />`;
}
function arms(id: string, n: number) {
  const lower = `<g fill="url(#${id}skin)" stroke="#a46453" stroke-width=".65">
 <path d="M${n === 4 ? "136 150 Q107 158" : "125 154 Q99 166"} 91 201 C87 215 119 226 140 237 L148 225 Q119 211 109 204 Q111 186 138 164Z" fill="url(#${id}palm)"/>
 <path d="M${n === 4 ? "183 152 C205 159 220 182" : "187 151 C211 159 220 182"} 223 216 Q229 251 229 282 L219 283 Q209 249 207 219 Q202 185 184 167Z"/>
 <path d="M143 222 L135 236 M217 278 L230 276" stroke="#b78843" stroke-width="3.4"/>
 <path d="M143 222 L135 236 M217 278 L230 276" stroke="#fffaeb" stroke-width="3" stroke-linecap="round" stroke-dasharray=".2 3.3"/>
 </g>`;
  return lower;
}
// Reflected light by scene, applied to the portrait and fitted pieces.
// Use the same SVG filter for animation, the editor and the exported PNG.
const light = [
  [255, 217, 210],
  [171, 226, 249],
  [255, 185, 126],
  [179, 202, 255],
  [255, 217, 202],
  [255, 218, 185],
  [243, 193, 225],
  [255, 210, 218],
  [255, 183, 113],
  [165, 155, 255],
  [146, 220, 255],
  [204, 202, 250],
  [225, 181, 255],
];
function lighting(bg: number, content: string) {
  const id = "light" + serial++;
  const mix = bg === 9 || bg === 12 ? 0.105 : 0.075;
  const channels = light[bg]
    .map(
      (v, i) =>
        `<feFunc${"RGB"[i]} type="linear" slope="${1 - mix}" intercept="${(mix * v) / 255}"/>`,
    )
    .join("");
  return `<defs><filter id="${id}" color-interpolation-filters="sRGB"><feComponentTransfer>${channels}</feComponentTransfer></filter></defs><g filter="url(#${id})">${content}</g>`;
}
export function backdrop(bg: number) {
  const [r, g, b] = light[bg];
  return `rgba(${r},${g},${b},${bg === 12 ? 0.035 : 0.13})`;
}
export function art(items: number[], part = -1, bg?: number, overlays = "") {
  const [a, b, n, d, e, p] = items;
  const svg = (box: string, s: string) =>
    `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" class="doll">${s}</svg>`;
  const stage = n >= 20;
  const { dress, x, y } = clothing(n);
  if (part === 0 || part === 1) {
    const hair = head(a, b, -1);
    return svg(
      b >= 8 ? "84 4 152 166" : "60 12 200 239",
      hair.back + hair.front,
    );
  }
  if (part === 2)
    return svg(stage ? "65 118 190 242" : "59 118 202 244", dress);
  if (part === 3) return svg("91 397 117 95", shoes(d));
  if (part >= 4) {
    const name = ["shoe", "acc", "pet", "st", "prop"][part - 3] + items[part];
    const item = image(name, 5, 5, 130, 110, "xMidYMid meet");
    return svg("0 0 140 120", part === 4 ? opaque(name, item) : item);
  }
  const id = "doll" + serial++;
  const neck = `<linearGradient id="${id}throat" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="110" y2="148"><stop stop-color="${a ? "#77332a" : "#bf746b"}"/><stop offset=".58" stop-color="${a ? "#cd8055" : "#ffceb5"}"/><stop offset="1" stop-color="${a ? "#ecaa7a" : "#fff1e2"}"/></linearGradient>
 <path d="M149 109Q151 133 132 146L160 162L188 146Q169 133 171 109Z" fill="url(#${id}throat)"/>`;
  const pet = p < 0 ? "" : image("pet" + p, 10, 380, 93, 102, "xMidYMax meet");
  const hair = head(a, b, e);
  const short = stage
    ? ""
    : `<defs><clipPath id="${id}sleeve"><rect x="45" width="230" height="${n === 4 ? 167 : 191}"/></clipPath><g id="${id}base">${dress}</g></defs><use href="#${id}base"/>${arms(id, n)}<use href="#${id}base" clip-path="url(#${id}sleeve)"/>`;
  const outfit = `<g class="gown">${stage ? dress + neckline(id, n) : short}${hands(x, y, a)}</g>`;
  const figure =
    materials(id, a) +
    `<radialGradient id="${id}ground"><stop stop-color="#51294d" stop-opacity=".34"/><stop offset="1" stop-color="#51294d" stop-opacity="0"/></radialGradient>
      <g fill="url(#${id}ground)"><ellipse cx="150" cy="482" rx="75" ry="11"/><ellipse cx="127" cy="483" rx="32" ry="5"/><ellipse cx="180" cy="483" rx="22" ry="5"/></g>` +
    shoes(
      d,
      stage ? 124 + (159 * 280) / fittings[n - 20][4] : n === 4 ? 352 : 336,
    ) +
    `<g class="breathe">${hair.back}${neck}${outfit}${hair.front}</g>${pet}` +
    overlays;
  return svg("0 0 320 500", bg === undefined ? figure : lighting(bg, figure));
}

// The finished page and PNG use the very same drawing, including decal order.
export function illustration(page: Page) {
  const overlays = page.stickers
    .map((s) => {
      const shape = stickerGraphic(s);
      return s.fitted ? `<g class="fitted">${shape}</g>` : shape;
    })
    .join("");
  return art(page.items, -1, page.bg, overlays);
}
