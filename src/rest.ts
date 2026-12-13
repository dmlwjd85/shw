import type { Page } from "./content";
import { guest, type Piece } from "./rooms";

const base = import.meta.env.BASE_URL + "rooms/";
let serial = 0;
const image = (file: string, x: number, y: number, w: number, h: number) =>
  `<image href="${base}${file}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;

export function restingDoll(page: Page, p: Piece) {
  const id = "rest" + serial++;
  const doll = guest(page, p.pose).replace(
    'class="doll"',
    'width="320" height="500"',
  );
  const frame = (box: string, body: string) =>
    `<svg viewBox="${box}" class="doll resting" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  if (p.pose === "sit") {
    const chair = p.support?.kind === 14;
    const x = chair ? 175 : 290;
    return frame(
      chair ? "0 0 350 450" : "0 0 538 462",
      (chair
        ? image("piece28", 0, 142, 350, 308)
        : image("piece8", 0, 52, 538, 410)) +
        `<ellipse cx="${x}" cy="${chair ? 331 : 307}" rx="91" ry="25" fill="#5c3247" opacity=".16"/>
   <g transform="translate(${x} ${chair ? 60 : 17}) scale(${chair ? 0.92 : 1.02}) translate(-160 0)">${doll}</g>`,
    );
  }
  const bed = !!p.support;
  // The pillow props up the head while the duvet covers the torso.
  return frame(
    bed ? "0 0 529 390" : "0 76 529 196",
    `<defs><clipPath id="${id}"><path d="M8 60H198L233 241H8Z"/></clipPath></defs>` +
      (bed
        ? image("piece6", 0, 0, 529, 390)
        : `<ellipse cx="264" cy="239" rx="245" ry="28" fill="#612743" opacity=".15"/><rect x="16" y="132" width="487" height="121" rx="49" fill="#e6b4ba" stroke="#fff0df" stroke-width="5"/><rect x="30" y="103" width="176" height="132" rx="42" fill="#fff1de" stroke="#ecc699" stroke-width="4" transform="rotate(-9 118 169)"/>`) +
      `<g clip-path="url(#${id})"><g transform="translate(123 165) rotate(-63) scale(1.07) translate(-160 -88)">${doll}</g></g>` +
      image("quilt", 151, 121, 347, 151),
  );
}
