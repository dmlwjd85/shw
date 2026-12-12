import { decor, pets } from "./content";
const colors = [
  "#79cfae",
  "#ffc75c",
  "#8dbef9",
  "#ff8da8",
  "#b59aef",
  "#ffa685",
  "#78d9da",
  "#ed7396",
  "#a1b6f3",
  "#de5567",
  "#94ca66",
  "#eb9cca",
  "#64a4dd",
  "#e6b576",
  "#b893d1",
  "#77bab7",
  "#f09a61",
  "#92a4cc",
  "#e9a8af",
  "#8e7cc8",
];
const path = (d: string, fill: string, extra = "") =>
  `<path d="${d}" fill="${fill}" ${extra}/>`;
const ellipse = (x: number, y: number, rx: number, ry: number, c: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const both = (f: (i: number) => string) =>
  [0, 1]
    .map(
      (i) =>
        `<g transform="${i ? "translate(320 0) scale(-1 1)" : ""}">${f(i)}</g>`,
    )
    .join("");
const symbol = (x: number, y: number, s: string, size: number) =>
  `<text text-anchor="middle" x="${x}" y="${y}" font-size="${size}" stroke="none">${s}</text>`;
function bow(x: number, y: number, c: string, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${path("M0 0Q-36 -30 -28 1Q-31 26 0 4Q35 27 28 0Q33 -27 0 0", c)}${ellipse(0, 1, 7, 7, "#fff4d8")}</g>`;
}
function ornament(n: number) {
  if (n < 0) return "";
  if (n === 0)
    return (
      path(
        "M123 61L115 30L142 44L160 15L178 44L205 30L197 61Q160 52 123 61",
        "#ffdb72",
      ) + ellipse(160, 41, 7, 10, "#b486ef")
    );
  return n % 3 === 1
    ? bow(114, 56, colors[n], 1.25)
    : symbol(
        n % 2 ? 205 : 119,
        76,
        [
          "🌸",
          "🌼",
          "🦋",
          "🌷",
          "🎀",
          "🌙",
          "🍓",
          "🌺",
          "🌻",
          "💎",
          "⭐",
          "🌹",
          "🍒",
          "🌿",
          "🪷",
        ][n],
        40,
      );
}

const sprites = import.meta.glob<string>("./sprites/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
function sprite(
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  return `<image href="${sprites["./sprites/" + name + ".webp"]}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="none"/>`;
}
function dress(n: number) {
  return sprite("d" + n, 40, 167, 240, 218);
}
function shoes(n: number) {
  return both(
    () =>
      ellipse(135, 460, 16, 17, colors[n]) +
      ellipse(134, 466, 12, 7, "#ffffff40") +
      path("M118 446H151V454H118Z", colors[n]) +
      bow(134, 451, "ivory", 0.39),
  );
}
function head(a: number, b: number, e: number) {
  return (
    sprite((a ? "k" : "h") + b, 75, 30, 170, 161) +
    `<g transform="translate(0 11)">${ornament(e)}</g>`
  );
}
function arms(a: number, n: number, pose: number) {
  const skin = a ? "#c6805e" : "#ffdfca";
  return both((i) => {
    const wave = !i && (pose === 0 || pose === 2),
      heart = pose === 1;
    const upper = heart
      ? 2
      : wave
        ? 63
        : pose === 3
          ? 73
          : pose === 4
            ? 43
            : 39;
    const lower = heart ? -133 : wave ? 101 : pose === 4 ? -7 : 2;
    return `<g transform="rotate(${upper} 123 195)">${path("M114 195H132L131 248H115Z", skin)}${ellipse(123, 195, 12, 12, colors[n])}
<g transform="translate(123 246) rotate(${lower})"><g class="${wave && pose === 0 ? "wave" : heart ? "heart" : ""}">
${path("M-9 0Q0 -18 9 0L7 49H-7Z", skin)}${ellipse(0, 53, 10, 13, skin)}
${wave && pose === 2 ? path("M-7 58L-13 78Q-9 84 0 65Q9 84 13 78L7 58", skin) : ""}
${ellipse(0, 41, 9, 3, "#ffe283")}</g></g></g>`;
  });
}
export function art(items: number[], pose = -1, part = -1) {
  const [a, b, n, d, e, p] = items;
  const skin = a ? "#c6805e" : "#ffdfca";
  const body =
    both(() => path("M120 309L149 312L145 457H124Z", "#fff9ef")) +
    shoes(d) +
    path("M144 155V190H176V155", skin) +
    (pose === 1 ? dress(n) + arms(a, n, pose) : arms(a, n, pose) + dress(n)) +
    `<g class="head">${head(a, b, e)}</g>`;
  const box =
    [
      "65 0 190 195",
      "65 0 190 195",
      "30 158 260 250",
      "92 420 136 72",
      "72 2 178 96",
    ][part] || "0 0 320 500";
  const layer = [
    head(a, b, -1),
    head(a, b, -1),
    dress(n),
    shoes(d),
    ornament(e),
  ][part];
  return `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" class="doll pose${pose}"><g stroke="#64384466" stroke-width="1.4" stroke-linejoin="round"><g class="body">${layer ?? body}</g></g>${part < 0 && p >= 0 ? symbol(49, 470, pets[p], 62) : ""}${pose === 1 ? symbol(160, 216, decor[6], 31) : ""}</svg>`;
}
