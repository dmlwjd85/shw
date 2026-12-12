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
    `<g class="${side === "front" ? "head" : "back-hair"}"><use href="#${crop}art" clip-path="url(#${crop}${side})"/>${side === "front" ? accessory(e, b) : ""}</g>`;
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

// Both hands belong to the doll, including the shading inside each cuff.
// The fingers curl down, with the thumb partly hidden on the far side.
function hands(id: string, x: number, y: number, tan: number) {
  const line = tan ? "#843c34" : "#b26b61";
  return `<g class="hands" stroke="${line}" stroke-width=".7" stroke-linejoin="round" stroke-linecap="round">
 <g transform="translate(${x} ${y})">
 <path d="M-4 5 Q7 4 27 13 Q34 26 22 26 Q12 26 -4 5" fill="#582644" stroke="none" opacity=".2"/>
 <path d="M-4 6 Q-2 -1 4 -6 C10 -3 14 -2 18 1 L25 7 Q28 11 29 16 Q29 19 26 18 Q26 23 22 21 Q22 25 18 23 L15 20 Q15 24 12 21 L7 15 Q1 12 -4 6Z" fill="url(#${id}palm)"/>
 <path d="M9 3 Q14 4 18 8 M20 5 L23 8" fill="none" stroke="#fff4e4" opacity=".46" stroke-width="1.35"/>
 <path d="M26 18 L22 10 15 5 M22 21 L18 13 12 8 M15 20 L13 16 9 12" opacity=".79" fill="none"/>
 <path d="M-3 5 Q-1 0 4 -5 L9 -2 Q3 0 1 9Z" fill="${line}" opacity=".3" stroke="none"/>
 </g>
 <g transform="translate(224 283)">
 <path d="M-6 0 Q0 -3 6 -2 C6 4 11 9 10 15 L8 24 Q7 27 5 27 Q2 32 0 29 Q-4 32 -4 28 L0 21 0 16 L-2 21 Q-5 23 -5 20 L-6 10Z" fill="url(#${id}skin)"/>
 <path d="M2 6 L4 12" stroke="#fff8ee" opacity=".5" stroke-width="1.6"/>
 <path d="M5 27 L7 20 7 14 M0 29 L4 21 4 15 M0 16 L-1 12" opacity=".79" fill="none"/>
 <path d="M-6 0 Q0 -3 6 -2 L7 2 Q1 1 -6 5Z" fill="${line}" opacity=".35" stroke="none"/>
 </g></g>`;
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
 <path d="M${n === 4 ? "183 152 C205 159 220 182" : "187 151 C211 159 220 182"} 223 216 Q229 251 230 282 L218 285 Q209 249 207 219 Q202 185 184 167Z"/>
 <path d="M143 222 L135 236 M217 278 L230 276" stroke="#b78843" stroke-width="3.4"/>
 <path d="M143 222 L135 236 M217 278 L230 276" stroke="#fffaeb" stroke-width="3" stroke-linecap="round" stroke-dasharray=".2 3.3"/>
 </g>`;
  return lower;
}
export function art(items: number[], part = -1) {
  const [a, b, n, d, e, p] = items;
  const svg = (box: string, s: string) =>
    `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" class="doll">${s}</svg>`;
  const stage = n >= 20;
  const { dress, x, y } = clothing(n);
  if (part === 0 || part === 1) {
    const hair = head(a, b, -1);
    return svg("60 12 200 239", hair.back + hair.front);
  }
  if (part === 2)
    return svg(stage ? "65 118 190 242" : "59 118 202 244", dress);
  if (part >= 3) {
    const name = ["shoe", "acc", "pet", "st"][part - 3] + items[part];
    const item = image(name, 5, 5, 130, 110, "xMidYMid meet");
    return svg("0 0 140 120", part === 4 ? opaque(name, item) : item);
  }
  const id = "doll" + serial++;
  const neck = `<linearGradient id="${id}throat" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="110" y2="148"><stop stop-color="${a ? "#77332a" : "#bf746b"}"/><stop offset=".58" stop-color="${a ? "#cd8055" : "#ffceb5"}"/><stop offset="1" stop-color="${a ? "#ecaa7a" : "#fff1e2"}"/></linearGradient>
 <path d="M147 109L146 131L132 146L160 162L188 146L174 131L173 109Z" fill="url(#${id}throat)"/>`;
  const pet = p < 0 ? "" : image("pet" + p, 10, 380, 93, 102, "xMidYMax meet");
  const hair = head(a, b, e);
  const short = stage
    ? ""
    : `<defs><clipPath id="${id}sleeve"><rect x="45" width="230" height="${n === 4 ? 167 : 191}"/></clipPath><g id="${id}base">${dress}</g></defs><use href="#${id}base"/>${arms(id, n)}<use href="#${id}base" clip-path="url(#${id}sleeve)"/>`;
  const outfit = `<g class="gown">${stage ? dress + neckline(id, n) : short}${hands(id, x, y, a)}</g>`;
  return svg(
    "0 0 320 500",
    materials(id, a) +
      '<ellipse cx="160" cy="480" rx="55" ry="8" fill="#623365" opacity=".17"/>' +
      legs(id, stage) +
      shoes(d) +
      `<g class="breathe">${hair.back}${neck}${outfit}${hair.front}</g>${pet}`,
  );
}
