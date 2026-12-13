// In doll coordinates: centre of each sleeve opening (left x/y, right
// x/y), and slope of its rim. The near edge arches above the centre.
// These measurements are on the painted inner cuff, not the sleeve box.
const openings: Record<number, [number, number, number, number, number]> = {
  0: [111, 185, 209, 185, 0.57],
  1: [110, 183, 210, 183, 0.59],
  2: [109, 183, 211, 183, 0.56],
  3: [110, 184, 210, 184, 0.53],
  4: [133, 163, 186.5, 163, 0.36],
  5: [106, 180, 214, 180, 0.47],
  6: [102.5, 186, 211, 186, 0.52],
  7: [109, 186, 211, 186, 0.5],
  8: [109, 184, 211, 184, 0.52],
  9: [110, 185, 210, 185, 0.56],
  10: [110, 184, 210, 184, 0.53],
  11: [110, 183, 210, 183, 0.56],
  12: [111, 182, 209, 182, 0.55],
  13: [111, 181, 209, 181, 0.57],
  14: [110, 181, 210, 181, 0.56],
  15: [110, 180, 210, 180, 0.55],
  16: [110, 180, 210, 180, 0.55],
  17: [110, 180, 210, 180, 0.56],
  18: [111, 180, 209, 180, 0.55],
  19: [110, 180, 210, 180, 0.55],
  44: [107, 185, 212, 185, 0.44],
  45: [106, 183, 214, 183, 0.56],
  46: [106, 185, 214, 185, 0.52],
  47: [106, 182, 213, 182, 0.45],
  48: [108, 183, 212, 183, 0.47],
  49: [106, 182, 212, 182, 0.47],
};

function measure(n: number) {
  const [lx, ly, rx, ry, slope] = openings[n];
  const tiny = n === 4;
  // Fit each arm centreline through its opening. The bent arm pivots at
  // its bracelet. The other arm and any held item share the new wrist.
  const wristY = tiny ? 232.4 : 233.5;
  const leftSource = tiny ? 127.4 : 107.1 + (185 - ly) * 0.62;
  const leftSkew = (lx - leftSource) / (ly - wristY);
  const rightSource = tiny ? 200.2 : 207.4 + (ry - 185) * 0.25;
  const rightSkew = tiny ? 0.15 : (slope - 0.26) * 0.39;
  const armMatrix = (
    scale: number,
    skew: number,
    x: number,
    y: number,
    target: number,
  ) => `matrix(${scale} 0 ${skew} 1 ${target - scale * x - skew * y} 0)`;
  const rightScale = tiny ? 0.73 : 1;
  const dy = tiny ? 272 : 272.5;
  const dx = rx + (220.5 - rightSource) * rightScale + (dy - ry) * rightSkew;
  const micX = tiny ? 136 : 133 + lx - (114.3 + (185 - ly) * 0.76);
  return {
    left: armMatrix(tiny ? 0.74 : 1, leftSkew, leftSource, ly, lx),
    right: armMatrix(rightScale, rightSkew, rightSource, ry, rx),
    dx,
    dy,
    micX,
    lx,
    ly,
    rx,
    ry,
    slope,
  };
}

// The reference artwork is fixed, even when a sticker is resized.
const poses = Object.fromEntries(
  Object.keys(openings).map((n) => [n, measure(Number(n))]),
);
export function sleeveFit(n: number) {
  return poses[n];
}

// Trace the front lip through each opening. The back half of the lace
// stays below the arm. A short contact shadow follows the same curve.
export function sleeveEdges(n: number, id: string) {
  const { lx, ly, rx, ry, slope } = sleeveFit(n);
  const tiny = n === 4;
  // The peach dress has ribbons across both openings.
  if (n === 5) return { path: "M45 0H275V198H45Z", shadow: "" };
  const limit = tiny ? 171 : 198;
  const depth = tiny ? 1.55 : n === 6 ? 1.45 : n === 44 ? 2.5 : 3.3;
  const edge = (x: number, y: number, k: number) => {
    const half = tiny ? 7.4 : 11.7;
    const base = y - depth;
    const curve = (r: number) =>
      `M${x - r} ${base - k * r + 1.65} Q${x} ${base - 1.65} ${x + r} ${base + k * r + 1.65}`;
    const lower = `L${x + half + 5} ${limit}`;
    const path = `${curve(half)}${lower}`;
    const r = tiny ? 5.9 : 8.3;
    const shadow = `<path transform="translate(${x} ${base}) skewY(${(Math.atan(k) * 180) / Math.PI})" d="M${-r} 0 Q0 -2 ${r} 0 L${r - k * 6} 6H${-r - k * 6}Z" fill="url(#${id}shade)"/>`;
    return { path, shadow };
  };
  const left = edge(lx, ly, slope),
    right = edge(rx, ry, -slope);
  return {
    path: `M45 0H275V${limit}H45Z ${left.path}H${lx - 17}Z ${right.path}H${rx - 17}Z`,
    shadow: `<defs><linearGradient id="${id}shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#783943" stop-opacity=".41"/><stop offset="1" stop-color="#a85553" stop-opacity="0"/></linearGradient></defs>${left.shadow}${right.shadow}`,
  };
}
