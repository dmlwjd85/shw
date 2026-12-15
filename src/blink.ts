// Milliseconds. The upper lid travels down faster than it returns.
export const blinkDuration = 225;
export function closure(ms: number) {
  if (ms <= 0 || ms >= blinkDuration) return 0;
  const t = Math.min(1, ms / 78, (blinkDuration - ms) / 115);
  return t * t * (3 - 2 * t);
}

let serial = 0;

// Each eye has its own aperture. The portrait, iris, brows and expression
// stay fixed behind it, even when only one eye is open in the portrait.
function lids(face: number, tan: boolean) {
  const id = "blink" + serial++;
  const fill = tan
    ? ["#d78763", "#e49775", "#e29572"]
    : ["#ffdbcd", "#ffdfd6", "#ffdcd0"];
  const eye = `<g clip-path="url(#${id}cut)">
    <ellipse cx="16.3" cy="0" rx="15.6" ry="11.8" fill="url(#${id}skin)"/>
    <path d="M6 1 Q15 -6 25 -.2 Q15 -4.1 6 1" fill="#9c4640" opacity=".24"/>
    </g><path data-lash fill="#431e25"/>`;
  return `<defs>
    <radialGradient id="${id}skin" cx=".5" cy=".5" r=".5">
      <stop stop-color="${fill[0]}"/><stop offset=".59" stop-color="${fill[1]}"/>
      <stop offset=".74" stop-color="${fill[2]}"/>
      <stop offset="1" stop-color="${fill[2]}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${id}cut"><path clip-rule="evenodd"/></clipPath>
    </defs><g transform="scale(-1 1)">${eye}</g>${face === 3 ? "" : eye}`;
}

export function paintBlink(layer: SVGGElement, amount: number) {
  if (!amount) {
    layer.setAttribute("display", "none");
    return;
  }
  const face = Number(layer.dataset.eyes);
  if (!layer.childElementCount)
    layer.innerHTML = lids(face, layer.dataset.tone === "1");
  layer.removeAttribute("display");
  layer.setAttribute("opacity", String(Math.min(1, amount * 5)));
  const start = face === 1 ? -9 : -13;
  const y = start + (7.2 - start) * amount;
  const outer = -2 + 3.2 * amount;
  const inner = 1 + 1.2 * amount;
  const lower = y + (1 - amount) * (15 - start);
  const arc = `M5.8 ${inner} Q15 ${y} 25.2 ${outer}`;
  layer
    .querySelector("clipPath path")!
    .setAttribute("d", `M0 -13H33V13H0Z ${arc} Q15 ${lower} 5.8 ${inner}Z`);
  // Taper the lash line into the inner corner and fan out at the temple.
  const lash = `${arc} q-1 1.4 -2.7 2 Q15 ${y + 2.6} 5.8 ${inner}Z
    M22 ${outer + 0.28 * (y - outer) + 0.7} q3.7 .4 5.7 -.9 q-1.7 2.3 -6.3 2.4Z
    M20 ${outer + 0.4 * (y - outer) + 1} q3 1.2 5 .8 q-2.1 1.2 -5.6 .1Z`;
  for (const path of layer.querySelectorAll("[data-lash]"))
    path.setAttribute("d", lash);
}

// Sleep between blinks. No animation loop runs in an otherwise still
// dressing screen, and leaving a page cancels both kinds of callbacks.
export function startBlink(layer: SVGGElement) {
  let frame = 0,
    start = 0;
  function tick(now: number) {
    const age = now - start;
    paintBlink(layer, closure(age));
    if (age < blinkDuration) frame = requestAnimationFrame(tick);
    else timer = window.setTimeout(begin, 2400 + Math.random() * 2900);
  }
  function begin() {
    start = performance.now();
    frame = requestAnimationFrame(tick);
  }
  let timer = window.setTimeout(begin, 1200 + Math.random() * 1600);
  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    paintBlink(layer, 0);
  };
}
