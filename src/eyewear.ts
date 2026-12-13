// Draw one side and mirror it around the bridge. The frame is scaled to
// the painted eye spacing, independently of the hairstyle's outer bounds.
const shapes = [
  "M4 -1a12.5 11.8 0 1 0 25 0a12.5 11.8 0 1 0 -25 0Z",
  "M4 -6Q4 -10 10 -10H24Q30 -10 30 -6L29 3Q28 9 22 9H11Q5 9 5 3Z",
  "M4 -4Q6 -9 19 -10L31 -12Q30 -2 27 4Q24 10 16 10Q6 10 4 -4Z",
  "M4 -5Q7 -12 24 -10Q31 -9 29 -1L27 6Q25 11 16 11Q6 11 4 -5Z",
  "M4 -6L11 -11H23L30 -6V4L23 10H11L4 4Z",
  "M4 -5C5 -13 13 -13 17 -8C23 -15 34 -10 29 -1Q26 6 16 12Q4 3 4 -5Z",
];
// Front rim, bevel, rim width and lens tints (top, bottom).
const styles: [string, string, number, string, string][] = [
  ["#8c542f", "#ffe497", 1.25, "#ccecff", "#fffbf0"],
  ["#392933", "#99624f", 2.1, "#ead9fb", "#fff9f3"],
  ["#a13961", "#ff97b1", 1.8, "#ffc3e2", "#fff3f9"],
  ["#433052", "#b590c8", 1.7, "#b0d6fb", "#f4faff"],
  ["#546477", "#d4f6ff", 1.35, "#bae7ed", "#effffa"],
  ["#b8517b", "#ffd6d9", 1.6, "#ffd1de", "#ffe5e5"],
  ["#613921", "#ffd687", 1.65, "#33203a", "#b7663e"],
  ["#181323", "#766678", 2.4, "#19142c", "#49385d"],
  ["#9b1344", "#ff4975", 2.5, "#55143b", "#dc567f"],
  ["#285b7d", "#88eeff", 2, "#273579", "#52dadd"],
  ["#683496", "#ecb9ff", 2, "#412081", "#bc73cb"],
  ["#b33770", "#ffdf8c", 2.15, "#92236b", "#ff8b9e"],
];
export function frames(n: number, id: string) {
  const [rim, highlight, weight, top, bottom] = styles[n];
  const shade = n >= 6;
  const d = shapes[n % 6];
  const side = `<path d="M28 -4L33 -5" stroke="${rim}" stroke-width="2.6"/>
 <path d="${d}" transform="translate(0 1)" stroke="#4d202b" stroke-opacity=".18" stroke-width="${weight + 1}" fill="none"/>
 <path d="${d}" stroke="${rim}" stroke-width="${weight}" fill="url(#${id})" fill-opacity="${shade ? 0.96 : 0.1}"/>
 <path d="${d}" transform="translate(0 -.42)" stroke="${highlight}" stroke-width="${weight * 0.46}" fill="none"/>
 <path d="M21 -7Q25 -8 26 -5L19 3L16 2Z M26 -3L22 2" fill="white" opacity="${shade ? 0.3 : 0.18}"/>
 <circle cx="30" cy="-5" r=".85" fill="#fffad5"/>`;
  return `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
 <g stroke-linejoin="round" fill="none"><path d="M-5 -2 Q0 -5 5 -2" stroke="${rim}" stroke-width="${weight}"/><path d="M-5 -2.6 Q0 -5.6 5 -2.6" stroke="${highlight}" stroke-width=".65"/>${side}<g transform="scale(-1 1)">${side}</g></g>`;
}
