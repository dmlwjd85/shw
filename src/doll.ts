import { sleeveFit, sleeveEdges } from "./sleeves";
import { frames } from "./eyewear";
import {
  type Hand,
  faces,
  firstHat,
  firstLongSkirt,
  firstSeasonal,
  firstPants,
  hasCuffs,
  isHat,
  type Page,
  type Sticker,
  type Held,
  type Worn,
} from "./content";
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
  clip?: string,
  transform?: string,
) {
  return `<image href="${asset(name)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${fit}"${transform ? ` transform="${transform}"` : ""}${clip ? ` clip-path="url(#${clip})"` : ""}/>`;
}
let serial = 0;
// Each illustration includes the whole stance from above the knee through
// the ankle to the sole. Keep the hips aligned, even on the bent leg.
function shoes(n: number, hem?: number) {
  const width = [
    96, 96, 99, 96, 97, 97, 96, 96, 100, 96, 99, 97, 100, 97, 97, 97, 86, 86,
    86, 94, 90, 94,
  ][n];
  const legs = image(
    "shoe" + n,
    160 - width * (n >= 16 ? 0.555 : 0.62),
    270,
    width,
    215,
  );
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
const headDrop = 7;
// Long hairstyles came from sheets with different aspect ratios. Anchor
// the jaw, then apply the same vertical correction to ears and eyes.
function portraitStretch(a: number, b: number) {
  if (b >= 8) return 1;
  return (
    a
      ? [1.09, 1.09, 1.06, 1.1, 1.18, 1.19, 1.18, 1.16]
      : [1.09, 1.09, 1.09, 1.1, 1.13, 1.13, 1.14, 1.11]
  )[b];
}
function portraitY(a: number, b: number, y: number) {
  return 118 + (y - 118) * portraitStretch(a, b);
}
export function anchor(n: number, b: number, a: number) {
  const fit = portraitAnchor(n, b, a);
  return { ...fit, y: fit.y + headDrop / 5 };
}
function portraitAnchor(n: number, b: number, a: number) {
  const y = b === 0 || b === 12 ? 4 : 12;
  let rect = [101, 48, 33, 34];
  if (n === 0 || n === 10) rect = [127, y, 66, 40];
  if (n >= 16 && n < 20) rect = [102, 49, 39, 32];
  if (n >= 20 && n < 24) {
    const span = earSpan[b];
    const width = span / [0.79, 0.68, 0.7, 0.79][n - 20];
    const top = portraitY(
      a,
      b,
      crown[b] +
        (a && b < 8 ? [-4, -2, -6, 0, 4, 6, 4, 4][b] : 0) -
        (n === 22 ? 7 : 0),
    );
    const height = (portraitY(a, b, 90) - top) / [0.8, 0.8, 0.784, 0.8][n - 20];
    rect = [160 - width / 2, top, width, height];
  }
  if (n >= 24) rect = [101, y, 118, 58];
  const [x, y0, w, h] = rect;
  return {
    x: (x + w / 2) / 3.2,
    y:
      (n < 20 ? Math.max(h / 2 + 1, portraitY(a, b, y0 + h / 2)) : y0 + h / 2) /
      5,
    size: w / 3.2,
    ratio: h / w,
  };
}
function accessory(n: number, b: number, a: number) {
  if (n < 0) return "";
  const fit = portraitAnchor(n, b, a);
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
  // Turn the baby animals toward the doll without changing older saved pets.
  const drawing =
    s.kind === "acc"
      ? pads(s.n, w, h) + opaque(name, item)
      : s.kind === "pet" && s.n >= 3 && s.n <= 6 && s.x > 50
        ? `<g transform="scale(-1 1)">${item}</g>`
        : item;
  return local
    ? `<svg viewBox="${-w / 2} ${-h / 2} ${w} ${h}" aria-hidden="true">${drawing}</svg>`
    : `<g transform="translate(${s.x * 3.2} ${s.y * 5}) rotate(${s.angle})">${drawing}</g>`;
}
// Eye centre, eye line and width of the painted feature area, measured
// on the 16 hairstyles then the eight hat portraits, in doll coordinates.
const features = [
  [
    [160, 87, 60],
    [160, 87, 61],
    [160, 86, 58],
    [160, 87, 60],
    [160, 88, 59],
    [160, 88, 60],
    [160, 88, 59],
    [160, 87, 61],
    [160, 85, 60],
    [159, 85, 60],
    [160, 84, 57],
    [160, 84, 59],
    [160, 84, 56],
    [161, 83, 59],
    [160, 85, 59],
    [160, 85, 60],
    [160, 84, 59],
    [160, 83, 61],
    [160, 84, 57],
    [160, 83, 59],
    [160, 82, 60],
    [160, 82, 62],
    [160, 82, 62],
    [161, 83, 60],
  ],
  [
    [160, 87, 60],
    [160, 87, 61],
    [159, 86, 62],
    [159, 87, 61],
    [160, 89, 61],
    [160, 89, 60],
    [159, 89, 61],
    [159, 87, 62],
    [160, 84, 60],
    [159, 86, 62],
    [160, 84, 57],
    [160, 83, 60],
    [160, 84, 57],
    [160, 84, 59],
    [160, 85, 60],
    [161, 83, 61],
    [160, 84, 59],
    [160, 83, 61],
    [160, 84, 58],
    [160, 83, 59],
    [160, 82, 60],
    [160, 82, 62],
    [160, 82, 62],
    [161, 83, 60],
  ],
];
function expression(a: number, portrait: number, face: number) {
  const rest = face === -1;
  if (rest) face = 1;
  if (!faces[face]) return "";
  const [cx, eye, width] = features[a][portrait];
  const cy = portraitY(a, portrait, eye);
  const position = `translate(${cx} ${cy}) scale(${width / 60} 1)`;
  const eyes = rest || face === 4 ? "" :
    `<g data-eyes="${face}" data-tone="${a}" transform="${position}" pointer-events="none" aria-hidden="true"/>`;
  if (!face) return eyes;
  const id = "portrait" + serial++;
  const sprite = (faces.length - 1) * a + face - 1;
  // Preserve the painted proportions even when a fringe sits low.
  const h = (width * 368) / 300;
  // Feather the cheeks while preserving the original fringe, brows and jaw.
  return `<g class="expression" transform="${position}">
  <defs><filter id="${id}soft"><feGaussianBlur stdDeviation="1.45"/></filter>
  <mask id="${id}" maskUnits="userSpaceOnUse" x="-34" y="-16" width="68" height="48" style="mask-type:alpha">
  <path fill="white" filter="url(#${id}soft)" d="${rest ? "M-28 -8 Q-17 -15 -5 -8 Q0 -5 5 -8 Q17 -15 28 -8 L28 6 Q25 11 16 13 L12 22 Q0 26 -12 22 L-16 13 Q-25 11 -28 6Z" : `M-28 -6 Q-18 -12 -6 -8 Q0 -6 6 -8 Q18 -12 28 -6 L28 5 Q26 11 16 13 L12 ${111 - cy} Q0 ${114 - cy} -12 ${111 - cy} L-16 13 Q-26 11 -28 5Z`}"/>
  </mask></defs>
  <g mask="url(#${id})">${image("face" + sprite, -30, -h * 0.525, 60, h)}${rest ? sleepingEyes(id, a) : ""}</g></g>${eyes}`;
}

function sleepingEyes(id: string, tan: number) {
  // A separate, relaxed eyelid with tapered lashes on each side of the nose.
  const lid = `<ellipse cx="16" cy=".4" rx="15.5" ry="11.5" fill="url(#${id}lid)"/>
    <path d="M6 1Q14 -5 23 0Q15 -3.8 6 1" fill="#853333" opacity=".33"/>
    <path d="M6 2Q15 6.6 24 .2Q23.2 1.7 22.4 2.2Q24 2 25.4 1Q24.4 2.5 21.7 3.2C17 6.6 9.5 6.4 6 2Z" fill="#49202a"/>
    <path d="M18 4Q20 4.4 22.6 3.8M16 4.8Q18.2 5.9 20.3 5.3M13.8 5.2L16.3 6.3" fill="none" stroke="#5c2b2f" stroke-width=".55" stroke-linecap="round"/>`;
  return `<g class="sleeping-eyes"><defs><radialGradient id="${id}lid">
    <stop stop-color="${tan ? "#d59171" : "#f9cfc4"}"/><stop offset=".69" stop-color="${tan ? "#db9878" : "#fbd9d1"}"/>
    <stop offset="1" stop-color="${tan ? "#da9476" : "#ffe0d4"}" stop-opacity="0"/>
   </radialGradient></defs>${lid}<g transform="scale(-1 1)">${lid}</g></g>`;
}
// Front locks follow one shoulder. The neck and collar cover the back layer.
function everydayHead(a: number, b: number, e: number, face: number) {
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
      ? "M172 116H204Q203 132 196 135L198 132Q193 137 186 138L188 136Q182 138 176 135L177 136Q172 132 172 116Z"
      : b === 9
        ? "M172 116H240V215H172Z"
        : b === 15
          ? "M80 116H146V215H80Z"
          : "";
  const defs = `<defs><g id="${ref}">${sprite}</g>
 <clipPath id="${ref}front"><path d="M70 0H250V117H171Q160 124 149 117H70Z ${forward}"/></clipPath>
 <clipPath id="${ref}back"><path clip-rule="evenodd" d="M70 116H250V220H70Z ${b === 14 ? "M172 116H205V215H172Z" : forward}"/></clipPath></defs>`;
  return {
    back:
      defs +
      `<g class="back-hair"><use href="#${ref}" clip-path="url(#${ref}back)"/></g>`,
    front: `<g class="head"><use href="#${ref}" clip-path="url(#${ref}front)"/>${expression(a, b, face)}${accessory(e, b, a)}</g>`,
  };
}
// The entire hat, hair and portrait are painted together. Register the chin
// at y=118 and let the whole portrait tilt as one piece, including the brim.
function hatHead(a: number, n: number, face: number) {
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
  return {
    back: "",
    front: `<g class="head">${image(name, x, y, w, h)}${expression(a, 16 + index, face)}</g>`,
  };
}
function head(a: number, b: number, e: number, face: number, holding = false) {
  if (isHat(e)) return hatHead(a, e, face);
  if (b >= 8) return everydayHead(a, b, e, face);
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
      ? "M146 112 Q160 123.5 174 112L182 139Q158 153 135 138Z"
      : b === 2
        ? "M146 112.5 Q160 123.5 174 112.5L180 135Q160 146 140 135Z"
        : b === 3 && !a
          ? "M148 114 Q160 123 173 114L178 137L162 140 Q160 131 148 128Z"
          : b === 3 && a
            ? "M147 114 Q160 123 171 114L171 127L161 137H138L139 125Z"
            : `M148 114 Q160 122 172 114 L${160 + width} ${low - 6} Q160 ${low + 7} ${160 - width} ${low - 6}Z`;
  // Choose which lock falls on the chest. The other passes behind the
  // shoulder. The two halves meet in the clear space between the locks.
  // Keep the lock on the far shoulder while the near arm is carrying
  // a prop. Otherwise the moving hair cuts across the wrist.
  const left =
    !holding && [false, false, true, !a, true, false, false, true][b];
  const split = b === 3 ? (a ? 136 : 181) : 160;
  const sprite = image((a ? "k" : "h") + b, x + dx, y + dy, w, h);
  const shape = `<defs><clipPath id="${crop}"><path clip-rule="evenodd" d="M${x + dx + inset} 0H${x + dx + w - inset}V265H${x + dx + inset}Z ${gap}"/></clipPath>
  <clipPath id="${crop}front"><path d="M0 0H320V119H0Z M${left ? 0 : split} 119H${left ? split : 320}V265H${left ? 0 : split}Z"/></clipPath>
  <clipPath id="${crop}back"><rect x="${left ? split : 0}" y="118" width="${left ? 320 - split : split}" height="149"/></clipPath>
  <g id="${crop}art" transform="translate(0 118) scale(1 ${portraitStretch(a, b)}) translate(0 -118)" clip-path="url(#${crop})">${sprite}</g></defs>`;
  const layer = (side: string) =>
    `<g class="${side === "front" ? "head" : "back-hair"}"><use href="#${crop}art" clip-path="url(#${crop}${side})"/>${side === "front" ? expression(a, b, face) + accessory(e, b, a) : ""}</g>`;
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
// Ankle-length silhouettes use independent sleeve positions. Coordinates
// are the painted collar and cuff centres relative to each cropped sprite.
const maxiFits = [
  // source w,h, collar, bent x,y, down x,y, display w,h
  [457, 978, 233, 199, 298, 374, 422, 184, 312],
  [463, 977, 234, 202, 299, 379, 422, 187, 320],
  [465, 976, 233, 192, 293, 380, 420, 187, 317],
  [435, 965, 225, 188, 288, 345, 405, 179, 318],
  [479, 967, 242, 210, 288, 369, 403, 199, 329],
  [454, 967, 231, 182, 290, 362, 405, 186, 324],
];
// Cuffs measured on the same 200 × 280 reference grid as fittings above.
// The summer dresses use full arms under the puff sleeves.
const seasonalFits: Record<number, number[]> = {
  38: [100, 81, 152, 181, 216],
  39: [103, 82, 153, 183, 215],
  40: [101, 81, 152, 185, 216],
  41: [101, 82, 151, 185, 211],
  42: [104, 82, 152, 187, 212],
  43: [102, 84, 151, 184, 212],
  // Raincoats and knits
  50: [102, 81, 153, 188, 215],
  51: [102, 82, 153, 188, 218],
  52: [102, 83, 153, 187, 216],
  53: [102, 81, 148, 189, 208],
  54: [102, 83, 149, 188, 210],
  55: [102, 83, 148, 188, 210],
  56: [103, 82, 146, 185, 208],
  57: [102, 83, 145, 186, 210],
  58: [103, 87, 146, 187, 211],
  59: [103, 80, 147, 187, 205],
  60: [103, 81, 146, 183, 203],
  61: [102, 85, 143, 188, 207],
};
// Measured in each 768px-tall cutout: width, neck centre/top, bent and
// hanging cuffs, left/right ankle centres, hem, shoulder seam (doll space).
const trouserHem = 444;
const trouserFits = [
  [353, 185, 23, 158, 237, 297, 336, 102, 250, 741, 141],
  [320, 161, 19, 132, 236, 271, 335, 81, 218, 740, 141],
  [351, 170, 19, 142, 237, 284, 335, 90, 228, 742, 141],
  [353, 186, 18, 160, 235, 299, 335, 104, 247, 751, 141],
  [320, 159, 18, 134, 236, 276, 335, 71, 214, 752, 139],
  [351, 170, 20, 141, 236, 287, 335, 84, 237, 752, 141],
  [353, 201, 26, 169, 245, 316, 360, 103, 244, 751, 144],
  [320, 164, 26, 128, 244, 280, 360, 63, 198, 735, 143],
  [351, 169, 25, 143, 244, 277, 360, 77, 222, 751, 143],
  [353, 200, 14, 169, 236, 316, 353, 96, 235, 746, 144],
  [320, 160, 14, 132, 235, 276, 350, 75, 199, 737, 145],
  [351, 167, 15, 138, 236, 285, 353, 80, 222, 750, 144],
];
function trouserFit(n: number) {
  const [w, neck, top, bx, by, hx, hy, left, right, bottom] =
    trouserFits[n - firstPants];
  const sx = 0.53;
  const sy = (trouserHem - 124) / (bottom - top);
  const px = (u: number) => 160 + (u - neck) * sx;
  const py = (v: number) => 124 + (v - top) * sy;
  return {
    dress: image("d" + n, px(0), py(0), w * sx, 768 * sy),
    x: px(bx),
    y: py(by),
    dx: px(hx),
    dy: py(hy),
    hem: trouserHem,
    ankles: [px(left), px(right)],
  };
}

// The original shoe sprites include the legs. Reveal just the feet and
// align them independently so no knee or sock appears between the pants.
function trouserShoes(
  id: string,
  n: number,
  ankles: number[],
  sitting: boolean,
) {
  const [left, right] = [
    [117, 171],
    [116, 173],
    [117, 176],
    [118, 172],
    [115, 177],
    [116, 171],
    [117, 171],
    [117, 171],
    [120, 176],
    [118, 172],
    [120, 174],
    [121, 172],
    [118, 173],
    [121, 173],
    [119, 172],
    [122, 173],
    [128, 173],
    [127, 174],
    [127, 174],
    [128, 177],
    [128, 176],
    [129, 177],
  ][n];
  const split = n >= 20 ? 158.5 : n >= 16 ? 156.5 : 153;
  const foot = (i: number, origin: number, edge: number) => {
    const x = ankles[i] - origin - (sitting ? 12 : 0);
    const y = sitting ? -62 : 0;
    // Hide the top corners of fur-lined boots inside narrow ribbed hems.
    const toe = i ? 1 : -1;
    const top = origin + toe * 10;
    return `<g transform="translate(${x} ${y})">${clipped(
      id + "foot" + i,
      `M${top} 435h${-toe * 20}V441Q${origin - toe * 18} 443 153 450V460L${split} 470V500H${edge}V450Q${top} 444 ${top} 441Z`,
      `<use href="#${id}pair"/>`,
    )}</g>`;
  };
  return `<defs><g id="${id}pair">${shoes(n, trouserHem)}</g></defs>${foot(0, left, 0)}${foot(1, right, 320)}`;
}

function clothing(n: number) {
  if (n >= firstPants) return trouserFit(n);
  if (!hasCuffs(n)) {
    const { dx, dy } = sleeveFit(n);
    return {
      dress:
        n === 4
          ? image("d4", 65, 128, 190, 224)
          : image("d" + n, 64, 123, 192, 219),
      x: n === 4 ? 144.6 : 138.8,
      y: n === 4 ? 232.4 : 233.5,
      dx,
      dy,
      hem: n === 4 ? 352 : 336,
    };
  }
  if (n >= firstLongSkirt && n < firstSeasonal) {
    const [sw, sh, collar, bx, by, hx, hy, w, h] = maxiFits[n - firstLongSkirt];
    const px = (u: number) => 160 + ((u - collar) * w) / sw;
    const py = (v: number) => 124 + (v * h) / sh;
    return {
      dress: image("d" + n, px(0), 124, w, h),
      x: px(bx),
      y: py(by),
      dx: px(hx),
      dy: py(hy),
      hem: 124 + h,
    };
  }
  const [collar, bx, by, hx, hy] =
    n >= firstSeasonal ? seasonalFits[n] : fittings[n - 20];
  const sx = 64 / (hx - collar),
    sy = 159 / hy;
  const dress = image("d" + n, 160 - collar * sx, 124, 200 * sx, 280 * sy);
  return {
    dress,
    x: 160 + (bx - collar) * sx,
    y: 124 + by * sy,
    dx: 224,
    dy: 283,
    hem: 124 + 280 * sy,
  };
}

// The wrist is the origin of each hand + prop painting. These offsets
// register the grip against the sleeve opening or the pearl bracelet.
const grips: Record<number, [number, number, number, number]> = {
  2: [-19, -5, 42, 79],
  6: [-31, -5, 55, 83],
  11: [-27, -5, 51, 52],
  0: [-35, -5, 67, 91],
  4: [-37, -5, 69, 87],
  9: [-35, -5, 69, 87],
  1: [-4, -46, 49, 67],
  3: [-8, -31, 50, 56],
  5: [-8.4, -29.5, 48, 56],
  8: [-8, -29, 50, 56],
  12: [-31, -5, 60, 89],
  13: [-32, -5, 63, 85],
  14: [-33, -5, 65, 87],
  15: [-34, -5, 66, 86],
  16: [-35, -5, 67, 86],
  17: [-33, -5, 65, 86],
  18: [-8, -31, 48, 59],
  19: [-8, -31, 48, 59],
  20: [-8, -31, 50, 58],
  21: [-8, -32, 50, 60],
  22: [-8, -32, 47, 60],
  23: [-8, -31, 52, 60],
  24: [-32, -5, 63, 86],
  25: [-23, -5, 47, 89],
  26: [-34, -5, 66, 89],
  27: [-19, -5, 38, 88],
  28: [-28, -5, 56, 90],
  29: [-31, -5, 62, 86],
};
// The painted fingers and wrist stay at their original scale. Widen the
// prop gradually through its handle, then scale the rest uniformly.
// Each entry is [handle centre x, distance from wrist, transition length].
const handles: Record<number, number[]> = {
  1: [26, 10.5, 7],
  3: [20, 1, 9],
  5: [22, 0, 10],
  8: [21, 1, 10],
  0: [-2, 27, 13],
  2: [2, 26, 7],
  4: [-3, 25, 12],
  6: [-4, 22, 9],
  9: [0, 22, 7],
  11: [-2, 26, 7],
  12: [-1, 27, 9],
  13: [-1, 27, 9],
  14: [0, 27, 9],
  15: [-1, 27, 9],
  16: [0, 27, 9],
  17: [0, 27, 9],
  18: [23, 1, 8],
  19: [21, 1, 8],
  20: [22, 1, 8],
  21: [22, 1, 8],
  22: [22, 1, 8],
  23: [22, 1, 8],
  24: [0, 27, 9],
  25: [0, 27, 9],
  26: [0, 27, 9],
  27: [0, 27, 9],
  28: [0, 27, 9],
  29: [0, 27, 9],
};
// Match the prop's natural handle angle to the forearm. The short-sleeve
// microphone already includes its full forearm and keeps its painted angle.
function wristPose(prop: number, cuff: boolean) {
  if (prop === 1) return { angle: cuff ? -6 : 0, lift: 0 };
  return { angle: prop >= 18 ? -21 : -18, lift: cuff ? -2 : 0 };
}
function grip(
  held: Held,
  side: Hand,
  tan: number,
  x: number,
  y: number,
  clip?: string,
) {
  const prop = held[side]!;
  const [dx, dy, w, h] = grips[prop];
  // The microphone is painted on an uninterrupted arm. Only the prop
  // and hand belong in the hit area, so the sprite extends beyond it.
  const mic = prop === 1;
  const name = "grip" + prop + (prop < 12 ? "_" + tan : "");
  const sprite =
    tan && prop >= 12
      ? tintHand(name, x + dx, y + dy, w, h, prop)
      : mic
        ? image(name, x - 42, y - 75, 87, 96)
        : image(name, x + dx, y + dy, w, h);
  const delta = (held.scale?.[side] ?? 0) / 10;
  const id = "handle" + serial++;
  const [cx, offset, len] = handles[prop];
  const direction = side === "bent" ? -1 : 1;
  const pivot = y + direction * offset;
  const anchor = x + cx;
  // Separate the upper arm from the top of the microphone in the
  // transparent gap. No resizing band may ever sample the wrist.
  const split = x + 5;
  const band = (from: number, to: number, amount: number, stretch = 1) => {
    const top = pivot + direction * from;
    const start = direction > 0 ? top : top - (to - from) * stretch;
    const transform = `translate(${anchor} ${top}) scale(${1 + amount} ${stretch}) translate(${-anchor} ${-top})`;
    const edge = mic && from >= 0 ? split + (split - anchor) * amount : 50;
    return clipped(
      id + "b" + serial++,
      `M${edge} ${start - 0.32}H320v${(to - from) * stretch + 0.64}H${edge}Z`,
      `<use href="#${id}" transform="${transform}"/>`,
    );
  };
  // A long sleeve supplies the upper arm. Cut the microphone painting
  // in its own coordinates, before wrist rotation. A cuff clip alone
  // leaves a crescent of the arm in the space reserved for the prop.
  const cuffedMic = mic && !!clip;
  let drawing = sprite;
  if (delta) {
    const steps = 10;
    drawing =
      `<defs><g id="${id}">${sprite}</g></defs>` +
      (mic && !cuffedMic
        ? clipped(
            id + "arm",
            `M0 0H${split}V${pivot + 0.15}H0Z`,
            `<use href="#${id}"/>`,
          )
        : "") +
      band(-110, 0, 0) +
      Array.from({ length: steps }, (_, i) =>
        band(
          (len * i) / steps,
          (len * (i + 1)) / steps,
          (delta * (i + 0.5)) / steps,
        ),
      ).join("") +
      band(len, 110, delta, 1 + delta);
  } else if (cuffedMic) {
    // Same split as the resize bands. Keep the whole hand below the
    // pivot and the microphone to the right of the transparent gap.
    drawing = clipped(
      id + "gripOnly",
      `M0 ${pivot}H${split}V0H320V500H0Z`,
      sprite,
    );
  }
  // Pivot the entire grasp at the cuff, keeping the hand and prop together.
  if (side === "bent") {
    const { angle, lift } = wristPose(prop, Boolean(clip));
    drawing = `<g transform="translate(0 ${lift}) rotate(${angle} ${x} ${y})">${drawing}</g>`;
  }
  return `<g data-hand="${side}"${clip ? ` clip-path="url(#${clip})"` : ""}>${drawing}</g>`;
}
function clipped(id: string, d: string, content: string) {
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${content}</g>`;
}
// Each cuff masks only its own hand. A held prop replaces the open hand.
function hands(
  id: string,
  fit: ReturnType<typeof clothing>,
  tan: number,
  held: Held,
) {
  const { x, y, dx, dy } = fit;
  const l = id + "cuffsL",
    r = id + "cuffsR";
  const bent =
    held.bent === undefined
      ? image("arm" + tan * 2, x - 45, y - 82.5, 71, 105, "none", l)
      : grip(held, "bent", tan, x, y, l);
  const hanging =
    held.down === undefined
      ? image("arm" + (tan * 2 + 1), 196.5, 194.5, 39, 115, "none", r)
      : grip(held, "down", tan, 224, 283, r);
  // The open-hand sprite also contains an entire upper arm. Stop at
  // the wrist instead of cutting diagonally across the shoulder. Allow
  // extra space above the cuff only when the hand is carrying a prop.
  const limit = held.bent === undefined ? "" : `L${x - 14} 140`;
  const left = `M${x - 6.7} ${y + 5.4} q2 -8 11 -12 l5 -6 ${limit} H260 V330 H${x - 10}Z`;
  const right = "M160 283H215Q223 277.5 234 281.5H310V424H160Z";
  return `<defs><clipPath id="${l}"><path d="${left}"/></clipPath><clipPath id="${r}"><path d="${right}"/></clipPath></defs><g class="hands">${bent}<g transform="translate(${dx - 224} ${dy - 283})">${hanging}</g></g>`;
}
function neckline(id: string, n: number) {
  if (!hasCuffs(n)) return "";
  if (n === 59 || n === 60 || n === 62 || n === 65 || n === 73)
    return `<path d="M149 121L148 130Q160 139 172 130L171 121Z" fill="url(#${id}throat)"/>`;
  const edge = [
    "M149 123L148 128Q150 134 160 140Q170 134 171 128L171 123",
    "M149 123V129Q151 135 160 139Q169 133 170 129L170 123",
    "M149 123L147 127Q160 135 173 127L171 123",
    "M149 123L147 128Q160 137 173 128L171 123",
    "M149 123L147 127Q160 134 173 127L171 123",
    "M149 123L147 127Q160 134 173 127L171 123",
    "M149 123L147 127Q160 135 173 127L171 123",
    "M149 123L147 127Q160 138 173 127L171 123",
    "M149 123L147 126Q160 130 173 126L171 123",
    "M149 123L147 127Q160 134 173 127L171 123",
    "M149 123L148 127Q160 134 172 127L171 123",
    "M149 123L147 126Q160 132 173 126L171 123",
    "M149 123L147 126Q160 133 173 126L171 123",
    "M149 123L147 126Q160 133 173 126L171 123",
    "M149 123L147 127Q160 138 173 127L171 123",
    "M149 123L147 126Q160 134 173 126L171 123",
    "M149 123L147 126Q160 135 173 126L171 123",
    "M149 123L147 127Q160 134 173 127L171 123",
  ][n >= firstSeasonal ? 2 : n - 20];
  return `<path d="${edge}Z" fill="url(#${id}throat)" />`;
}
function micWrist(n: number, fit: ReturnType<typeof clothing>) {
  if (hasCuffs(n)) return { x: fit.x, y: fit.y };
  return { x: sleeveFit(n).micX, y: n === 4 ? 230 : 231 };
}
export function handBox(n: number, held: Held, side: Hand) {
  const fit = clothing(n);
  const { dx, dy } = fit;
  const { x: bx, y: by } = held.bent === 1 ? micWrist(n, fit) : fit;
  const bent = side === "bent";
  const prop = held[side]!;
  const [ox, oy, w, h] = grips[prop];
  const [center, offset, len] = handles[prop];
  const delta = (held.scale?.[side] ?? 0) / 10;
  const height =
    h + (bent ? -oy - offset - len : oy + h - offset - len) * delta;
  const left = (bent ? bx : dx) + ox + (ox - center) * delta;
  const top = (bent ? by : dy) + oy - (bent ? height - h : 0);
  const width = w * (1 + delta);
  const box = `left:${left / 3.2}%;top:${top / 5}%;width:${width / 3.2}%;height:${height / 5}%`;
  if (!bent) return box;
  const { angle, lift } = wristPose(prop, hasCuffs(n));
  return (
    box +
    `;transform-origin:${(100 * (bx - left)) / width}% ${(100 * (by - top)) / height}%;transform:translateY(${(100 * lift) / height}%) rotate(${angle}deg)`
  );
}
// Each short-sleeve arm includes its own bracelet, wrist and fingertips.
// Only bring the sleeves forward, leaving the hands on top of the skirt.
function shortSleeves(
  id: string,
  n: number,
  tan: number,
  fit: ReturnType<typeof clothing>,
  held: Held,
  straps: string,
) {
  const ball = n === 4;
  const pose = sleeveFit(n);
  const edges = sleeveEdges(n, id);
  const bent = image(
    "arm" + tan * 2,
    ball ? 100 : 89,
    ball ? 146 : 148,
    ball ? 75 : 84,
    ball ? 114 : 113,
    "none",
    undefined,
    pose.left,
  );
  const hanging = image(
    "arm" + (tan * 2 + 1),
    190,
    ball ? 151 : 149,
    44,
    ball ? 166 : 169,
    "none",
    undefined,
    pose.right,
  );
  // Hide the relaxed fingers behind the wrist cut. The top of each new
  // painting tucks underneath the bracelet. Keep the accessory above the dress.
  const { dress, x: bx, y: by, dx, dy } = fit;
  // Render the same arm on either side of the sleeve/hair layer. The
  // overlap is on opaque skin, away from the wrist and the fingers.
  const mic = held.bent === 1;
  const point = micWrist(n, fit);
  const micId = id + "mic";
  const boundary = point.x + 5;
  const micArm = mic
    ? `<defs><g id="${micId}">${grip(held, "bent", tan, point.x, point.y)}</g></defs>`
    : "";
  // The miniature puff sleeve on the lilac gown takes a slimmer arm.
  // Scale only the part before the split, keeping the grip in place.
  const armFit = ball
    ? ` transform="translate(${boundary} 0) scale(.76 1) translate(${-boundary} 0)"`
    : "";
  const left = mic
    ? clipped(
        id + "wristL",
        `M50 128H${boundary + 0.5}V300H50Z`,
        `<use href="#${micId}"${armFit}/>`,
      )
    : held.bent === undefined
      ? bent
      : clipped(
          id + "wristL",
          `M60 114H190V${by - 11}H${bx + 11}L${bx - 4} ${by + 12}H60Z`,
          bent,
        );
  const right =
    held.down === undefined
      ? hanging
      : grip(held, "down", tan, dx, dy) +
        clipped(
          id + "wristR",
          `M145 128H256V${dy - 1}L145 ${dy + 10}Z`,
          hanging,
        );
  const front = mic
    ? clipped(
        id + "grip",
        `M${boundary} 172H260V300H${boundary}Z`,
        `<use href="#${micId}"/>`,
      )
    : held.bent === undefined
      ? ""
      : clipped(
          id + "bracelet",
          `M${bx - 7} ${by + 12}L${bx + 9} ${by - 10}L${bx - 16} 140H250V300H100V${by + 12}Z`,
          grip(held, "bent", tan, bx, by),
        );
  // Thread the strap under the exposed forearm, then restore just the
  // upper part above the puff sleeve.
  const bag = straps ? `<g id="${id}straps">${straps}</g>` : "";
  const top = straps
    ? `<use href="#${id}straps" clip-path="url(#${id}sleeve)"/>`
    : "";
  const base =
    micArm +
    `<defs><clipPath id="${id}sleeve"><path clip-rule="evenodd" d="${edges.path}"/></clipPath><g id="${id}base">${dress}</g></defs><use href="#${id}base"/>${bag}<g class="hands">${left}${right}</g>${edges.shadow}<use href="#${id}base" clip-path="url(#${id}sleeve)"/>${top}`;
  return { base, front };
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
  [255, 210, 218],
  [255, 219, 146],
  [144, 186, 245],
  [182, 206, 255],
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
  return `rgba(${r},${g},${b},${bg === 12 ? 0.025 : 0.045})`;
}
// The upper body stays upright. The lap projects to the side, rounds
// over the knees, and hangs back towards the ankles on long skirts.
function foldedSkirt(id: string, clothes: string, hem: number, maxi: boolean) {
  const end = maxi ? hem : Math.max(hem, 325);
  const folds = [
    [0, 0, 0],
    [221, 221, 0],
    [244, 240, -7],
    [maxi ? 289 : 280, 261, -32],
    [maxi ? 302 : 294, 268, -37],
    [maxi ? 315 : 311, 277, -39],
    [end, maxi ? 382 : 292, maxi ? -12 : -35],
    [end + 45, maxi ? 418 : 318, maxi ? -3 : -28],
  ];
  const stripes = folds
    .slice(1)
    .map(([sy, y, x], i) => {
      const [start, top, left] = folds[i];
      const transform = `translate(${left} ${top}) matrix(1 0 ${(x - left) / (sy - start)} ${(y - top) / (sy - start)} 0 0) translate(0 ${-start})`;
      return clipped(
        id + "fold" + i,
        `M0 ${top - 0.7}H320V${y + 0.7}H0Z`,
        `<use href="#${id}fabric" transform="${transform}"/>`,
      );
    })
    .join("");
  return `<defs><g id="${id}fabric">${clothes}</g>
   <radialGradient id="${id}kneecap">
     <stop stop-color="#fffbea" stop-opacity=".48"/>
     <stop offset="1" stop-color="#fffcea" stop-opacity="0"/>
   </radialGradient>
   <radialGradient id="${id}crease">
     <stop stop-color="#361735" stop-opacity=".36"/>
     <stop offset="1" stop-color="#361735" stop-opacity="0"/>
   </radialGradient>
 </defs>${stripes}
 <ellipse cx="146" cy="244" rx="45" ry="11" fill="url(#${id}crease)" transform="rotate(7 146 244)"/>
 ${[102, 136]
   .map(
     (x, i) => `<g transform="translate(${x} ${266 + i * 3}) rotate(6)">
 <ellipse rx="27" ry="16" fill="url(#${id}kneecap)"/>
 <ellipse cy="14" rx="24" ry="7" fill="url(#${id}crease)"/></g>`,
   )
   .join("")}`;
}
// Keep the hanging cuff and both hands out of the folds at the knees.
// The diagonal follows the inside seam of the right sleeve to its opening.
function seatedTrousers(id: string, n: number, base: string, hands: string) {
  // Trace where the sleeve crosses the hip. Loose windbreakers and
  // narrow buttoned cuffs meet the trouser seam at different angles.
  const seam = [
    "M192 218 Q203 236 208 267L209 271",
    "M189 218 Q202 235 210 268L211 271",
    "M194 218 Q204 238 209 270",
    "M193 218 Q203 236 207 270",
    "M192 218 Q205 236 209 270",
    "M191 218 Q204 236 210 270",
    "M194 218 Q207 241 209 280",
    "M189 218 Q203 239 207 281",
    "M191 218 Q202 240 205 280",
    "M192 218 Q204 239 209 280",
    "M195 218 Q209 241 211 280",
    "M193 218 Q207 239 211 280",
  ][n - firstPants];
  const fabric = `<use href="#${id}flat"/>`;
  const lap = clipped(id + "lap", seam + "l19 35H320V500H0V0H320V218Z", fabric);
  const sleeve = clipped(id + "sleeve", seam + "H320V217Z", fabric);
  return (
    `<defs><g id="${id}flat">${base}</g></defs>` +
    foldedSkirt(id, lap, trouserHem, true) +
    sleeve +
    hands
  );
}

export function art(
  items: number[],
  part = -1,
  bg?: number,
  overlays = "",
  held: Held = {},
  face = 0,
  worn: Worn = {},
  sitting = false,
) {
  const [a, b, n, d, e, p] = items;
  const svg = (box: string, s: string) =>
    `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" class="doll">${s}</svg>`;
  const stage = hasCuffs(n);
  const fit = clothing(n);
  const { dress, hem } = fit;
  if (part === 0 || part === 1) {
    const hair = head(a, b, part === 0 && isHat(e) ? e : -1, face);
    if (part === 0)
      return svg(
        b === 0 || b === 12 || isHat(e) ? "99 1 122 127" : "106 20 108 108",
        hair.back + hair.front,
      );
    return svg(
      b >= 8 ? "84 4 152 166" : "60 12 200 239",
      hair.back + hair.front,
    );
  }
  if (part === 2)
    return svg(
      n >= firstPants || (n >= firstLongSkirt && n < firstSeasonal)
        ? "53 118 214 344"
        : stage
          ? "65 118 190 242"
          : "59 118 202 244",
      dress,
    );
  if (part === 3)
    return svg(d >= 16 ? "100 364 120 128" : "91 397 117 95", shoes(d));
  if (part === 8)
    return svg("-39 -26 78 52", frames(worn.glasses!, "lens" + serial++));
  if (part === 9)
    return svg(
      "0 0 140 120",
      image("bag" + worn.bag, 5, 5, 130, 110, "xMidYMid meet"),
    );
  if (part === 7 && items[7] >= 12)
    return svg(
      "0 0 140 120",
      image("grip" + items[7], 5, 5, 130, 110, "xMidYMid meet"),
    );
  if (part === 4 && isHat(e))
    return svg("83 0 154 151", hatHead(a, e, face).front);
  if (part >= 4) {
    const name = ["shoe", "acc", "pet", "st", "prop"][part - 3] + items[part];
    const item = image(name, 5, 5, 130, 110, "xMidYMid meet");
    return svg("0 0 140 120", part === 4 ? opaque(name, item) : item);
  }
  const id = "doll" + serial++;
  const neck = `<radialGradient id="${id}throat" gradientUnits="userSpaceOnUse" cx="159" cy="${110 + headDrop}" r="25">
    <stop offset=".22" stop-color="${a ? "#934a36" : "#b95e53"}"/>
    <stop offset=".48" stop-color="${a ? "#d1845e" : "#f4b49f"}"/>
    <stop offset=".8" stop-color="${a ? "#e9986c" : "#ffdac8"}"/>
    <stop offset="1" stop-color="${a ? "#eba677" : "#ffe4d4"}"/>
    </radialGradient>
    <path d="${stage ? "M150 108 Q151 121 147 128 L160 140 L173 128 Q169 121 170 108Z" : n === 4 ? "M150 108 Q151 126 145 135 L160 148 L175 135 Q169 126 170 108Z" : "M150 108 C151 122 149 124 137 128 Q127 130 122 136 L140 159 H180 L198 136 Q193 130 183 128 C171 124 169 122 170 108Z"}" fill="url(#${id}throat)"/>`;
  const pet = p < 0 ? "" : image("pet" + p, 10, 380, 93, 102, "xMidYMax meet");
  const hair = head(a, b, e, face, held.bent !== undefined);
  const align = (part: string) =>
    part ? `<g transform="translate(0 ${headDrop})">${part}</g>` : "";
  const trousers = "ankles" in fit;
  const maxi = n >= firstLongSkirt && n < firstSeasonal;
  const bag = bagLayers(worn.bag, n);
  const layers = stage
    ? {
        base: dress + neckline(id, n) + bag.front,
        front: hands(id, fit, a, held),
      }
    : shortSleeves(id, n, a, fit, held, bag.front);
  const carry = held.bent !== undefined;

  const glasses = spectacles(a, isHat(e) ? 16 + e - firstHat : b, worn.glasses);
  const clothes = layers.base + (carry ? "" : layers.front);
  const feet = trousers ? trouserShoes(id, d, fit.ankles, sitting) : "";
  const dressed = !sitting
    ? clothes
    : trousers
      ? seatedTrousers(id, n, layers.base, carry ? "" : layers.front)
      : foldedSkirt(id, clothes, hem, maxi);
  const outfit = `<g class="gown">${feet}${dressed}</g>${align(hair.front + glasses)}${carry ? `<g class="carried">${layers.front}</g>` : ""}`;
  const legs = trousers
    ? ""
    : sitting
      ? clipped(
          id + "knees",
          "M0 255H320V480H0Z",
          `<g transform="translate(119 291) rotate(-18) scale(1.12 .88) translate(-154 -330)">${shoes(d, maxi ? 428 : 324)}</g>`,
        )
      : shoes(d, hem);
  const figure =
    (sitting
      ? ""
      : `<radialGradient id="${id}ground"><stop stop-color="#51294d" stop-opacity=".34"/><stop offset="1" stop-color="#51294d" stop-opacity="0"/></radialGradient>
      <g fill="url(#${id}ground)"><ellipse cx="150" cy="482" rx="75" ry="11"/><ellipse cx="127" cy="483" rx="32" ry="5"/><ellipse cx="180" cy="483" rx="22" ry="5"/></g>`) +
    legs +
    `<g class="breathe">${bag.back}${align(hair.back)}${neck}${outfit}</g>${pet}` +
    overlays;
  return svg("0 0 320 500", bg === undefined ? figure : lighting(bg, figure));
}

// The finished page and PNG use the very same drawing, including decal order.
export function illustration(page: Page, sitting = false) {
  const overlays = page.stickers
    .map((s) => {
      const shape = stickerGraphic(s);
      return s.fitted ? `<g class="fitted">${shape}</g>` : shape;
    })
    .join("");
  return art(
    page.items,
    -1,
    page.bg,
    overlays,
    page.held,
    page.face,
    page.worn,
    sitting,
  );
}

function spectacles(a: number, portrait: number, n?: number) {
  if (n === undefined) return "";
  const [cx, eye, width] = features[a][portrait];
  return `<g class="spectacles" transform-origin="0 0"><g transform="translate(${cx} ${portraitY(a, portrait, eye) + 0.65}) scale(${width / 60})">${frames(n, "lens" + serial++)}</g></g>`;
}

// New accessories share a single painting across both dolls. Apply the
// complexion to the grip only, leaving the body of the prop unchanged.
function tintHand(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  prop: number,
) {
  const id = "skin" + serial++;
  const raised = prop >= 18 && prop < 24;
  const [left, right] =
    prop === 27 ? [12, 90] : prop === 25 ? [15, 83] : [26, 74];
  const region = raised
    ? "M0 39L33 58L52 55L73 57Q82 62 73 84L48 88L0 73Z"
    : `M${left} 0H${right}V30L57 37H36L${left} 33Z`;
  return `<g transform="translate(${x} ${y}) scale(${w / 100} ${h / 100})">
 <defs><filter id="${id}" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope=".91"/><feFuncG type="linear" slope=".77"/><feFuncB type="linear" slope=".65"/></feComponentTransfer></filter>
 <clipPath id="${id}grasp"><path d="${region}"/></clipPath><g id="${id}picture">${image(name, 0, 0, 100, 100)}</g></defs>
 <use href="#${id}picture"/><use href="#${id}picture" filter="url(#${id})" clip-path="url(#${id}grasp)"/></g>`;
}

function bagLayers(n: number | undefined, outfit: number) {
  if (n === undefined) return { front: "", back: "" };
  const [edge, leather] = [
    ["#a64e70", "#fcaac0"],
    ["#1c203c", "#414c82"],
    ["#466d62", "#8cbba0"],
    ["#552e26", "#975032"],
    ["#b6816e", "#ffe6cb"],
    ["#7951ab", "#ceabf6"],
    ["#ac5b76", "#f8adba"],
    ["#683519", "#b36737"],
    ["#834b99", "#d69de6"],
    ["#384d71", "#7597c1"],
    ["#292033", "#494459"],
    ["#a41e37", "#df4a58"],
  ][n];
  const grad = "strap" + serial++;
  const shade = `<defs><linearGradient id="${grad}" x1="0" y1="0" x2="0" y2="1">
 <stop stop-color="${edge}"/><stop offset=".1" stop-color="${leather}"/><stop offset=".45" stop-color="${leather}"/><stop offset="1" stop-color="${edge}"/></linearGradient></defs>`;
  const strap = (
    d: string,
    w: number,
  ) => `<g fill="none" stroke-linejoin="round" stroke-linecap="butt">
 <path d="${d}" transform="translate(1 1)" stroke="#3c182c" stroke-opacity=".25" stroke-width="${w + 2}"/>
 <path d="${d}" stroke="${edge}" stroke-width="${w + 1.7}"/>
 <path d="${d}" stroke="url(#${grad})" stroke-width="${w}"/>
 <path d="${d}" transform="translate(${1.1 - w * 0.5} 0)" stroke="#fff6e6" stroke-opacity=".68" stroke-width=".72" stroke-dasharray="1.5 1.4"/></g>`;
  const buckle = `<rect x="-5.8" y="-2.6" width="11.6" height="5.2" rx="1" fill="none" stroke="#7c452b" stroke-width="2.1"/><rect x="-5.8" y="-2.6" width="11.6" height="5.2" rx="1" fill="none" stroke="#ffe19a" stroke-width="1.45"/>`;
  const short = !hasCuffs(outfit);
  // Painted shoulder seam at x=124 / x=196 on each dress (in doll units).
  const y =
    [
      127, 127, 127, 127, 139, 126, 127, 125, 125, 126, 125, 125, 125, 125, 125,
      125, 124, 125, 125, 125, 141, 140, 140, 141, 142, 141, 144, 140, 128, 140,
      139, 136, 140, 141, 140, 141, 140, 141, 141, 142, 140, 139, 141, 134, 127,
      127, 127, 127, 127, 126, 136, 141, 142, 135, 143, 142, 149, 146, 147, 132,
      144, 146,
    ][outfit] ?? trouserFits[outfit - firstPants][10];
  const seam = outfit === 4 ? 129 : 124;
  const start = seam + 4;

  if (n < 6) {
    // Keep the pack and its charms behind both arms. The padded straps wrap
    // over the shoulder seams and narrow before they disappear under the arms.
    const width = short ? 140 : 149;
    const end = short ? 170 : 180;
    const shoulder = `<g>
  <path d="M${seam - 6} ${y + 2} q3 -6 12 -4 Q140 ${y + 2} 133 ${end + 3} L${short ? 119 : 118} ${end + 10} q-2 -3 3 -8 Q130 ${y + 7} ${seam - 6} ${y + 2}Z" fill="url(#${grad})" stroke="${edge}" stroke-width="1.2"/>
  <path d="M${seam - 4} ${y + 1} Q${start + 9} ${y - 7} 130 ${end + 1}" fill="none" stroke="#fff8e5" stroke-opacity=".72" stroke-width="1.2" stroke-dasharray="1.7 1.2"/>
  <g transform="translate(128 ${end}) rotate(22)">${buckle}</g></g>`;
    return {
      back: `<g class="pack">${image("bag" + n, 160 - width / 2, Math.max(137, y - 5), width, 109)}</g>`,
      front: `<g class="straps">${shade}${shoulder}<g transform="translate(320 0) scale(-1 1)">${shoulder}</g></g>`,
    };
  }
  const cat = n === 8;
  const ringY = cat ? 266 : 262;
  const height = [48, 50, 64, 51, 55, 52][n - 6];
  const inner = n === 7 || n === 10 ? 128 : 131;
  const outer = n === 7 || n === 10 ? 80 : 77;
  // At x=110 the returning strap meets the bottom of the painted sleeve.
  const exit = short
    ? 225
    : ([
        232, 224, 226, 235, 236, 229, 235, 232, 229, 231, 227, 229, 217, 219,
        217, 213, 215, 216, 236, 241, 237, 235, 238, 237, 0, 0, 0, 0, 0, 0, 235,
        233, 234, 235, 233, 233, 235, 229, 232, 237, 235, 231,
      ][outfit - 20] ?? 219);
  const fold =
    outfit >= firstPants || (outfit >= 32 && outfit < 38) ? 177 : 191;
  const near = `M${seam - 3} ${y + 2} Q${start + 4} ${y - 6} ${start + 2} ${y + 13}`;
  const front = short
    ? strap(near + ` Q126 175 110 203 Q101 221 ${inner} ${ringY}`, 4.8)
    : strap(near + ` Q130 173 116 ${fold}`, 4.8) +
      strap(`M110 ${exit - 1.7} L${inner} ${ringY}`, 4.5);
  // The near strap slips under the folded arm and emerges next to the hip.
  return {
    back: `<g class="pack">${shade}${strap(`M${outer} ${ringY} Q91 195 ${seam} ${y + 2}`, 4)}</g>`,
    front: `<g class="shoulder-bag">${front}${image("bag" + n, 72, cat ? 255 : 259, 64, height)}</g>`,
  };
}
