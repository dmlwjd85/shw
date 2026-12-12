import { firstHat, isHat, type Page, type Sticker } from "./content";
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
  // Taper the straight fringe over the collar. Keep its full width out of the back layer.
  const forward =
    b === 14
      ? "M172 122H204Q203 132 196 135L198 132Q193 137 186 138L188 136Q182 138 176 135L177 136Q172 132 172 122Z"
      : b === 9
        ? "M172 122H240V215H172Z"
        : b === 15
          ? "M80 122H146V215H80Z"
          : "";
  const defs = `<defs><g id="${ref}">${sprite}</g>
 <clipPath id="${ref}front"><path d="M70 0H250V122H70Z ${forward}"/></clipPath>
 <clipPath id="${ref}back"><path clip-rule="evenodd" d="M70 122H250V220H70Z ${b === 14 ? "M172 122H205V215H172Z" : forward}"/></clipPath></defs>`;
  return {
    back:
      defs +
      `<g class="back-hair"><use href="#${ref}" clip-path="url(#${ref}back)"/></g>`,
    front: `<g class="head"><use href="#${ref}" clip-path="url(#${ref}front)"/>${accessory(e, b, a)}</g>`,
  };
}
// The entire hat, hair and portrait are painted together. Register the chin
// at y=118 and let the whole portrait tilt as one piece, including the brim.
function hatHead(a: number, n: number) {
  const index = n - firstHat;
  const [x, y, w, h] = [
    [107, 9, 98, 112],
    [109, 9, 97, 117],
    [109, 10, 99, 125],
    [108, 10, 99, 113],
    [109, 11, 99, 110],
    [111, 10, 98, 119],
    [114, 11, 93, 122],
    [113, 12, 92, 132],
  ][index];
  const name = (index < 4 ? "beret" : "cap") + ((index % 4) + a * 4);
  return { back: "", front: `<g class="head">${image(name, x, y, w, h)}</g>` };
}
function head(a: number, b: number, e: number) {
  if (isHat(e)) return hatHead(a, e);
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

// Use the very same hands as the short sleeves. The cuffs cover the
// forearms and bracelets, so only the portion past each wrist is visible.
function hands(id: string, x: number, y: number, tan: number) {
  const bent = image("arm" + tan * 2, x - 46, y - 79, 70, 98);
  const hanging = image("arm" + (tan * 2 + 1), 196, 199, 40, 107);
  return `<clipPath id="${id}cuffs"><path d="M${x - 7} ${y + 6} q3 -9 12 -13 h27 v36 h-39Z M203 282Q223 280 242 282V320H203Z"/></clipPath><g class="hands"><g clip-path="url(#${id}cuffs)">${bent}${hanging}</g></g>`;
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
// Each short-sleeve arm includes its own bracelet, wrist and fingertips.
// Only bring the sleeves forward, leaving the hands on top of the skirt.
function shortSleeves(id: string, n: number, tan: number, dress: string) {
  const ball = n === 4;
  const bent = image(
    "arm" + tan * 2,
    ball ? 100 : 88,
    ball ? 146 : 148,
    ball ? 73 : 82,
    ball ? 108 : 106,
  );
  const hanging = image(
    "arm" + (tan * 2 + 1),
    188,
    ball ? 151 : 149,
    48,
    ball ? 160 : 162,
  );
  return `<defs><clipPath id="${id}sleeve"><rect x="45" width="230" height="${ball ? 167 : 197}"/></clipPath><g id="${id}base">${dress}</g></defs><use href="#${id}base"/><g class="hands">${bent}${ball ? `<g transform="matrix(1 0 .085 1 -26 0)">${hanging}</g>` : hanging}</g><use href="#${id}base" clip-path="url(#${id}sleeve)"/>`;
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
  if (part === 4 && isHat(e)) return svg("83 0 154 151", hatHead(a, e).front);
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
  const outfit = `<g class="gown">${stage ? dress + neckline(id, n) + hands(id, x, y, a) : shortSleeves(id, n, a, dress)}</g>`;
  const figure =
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
