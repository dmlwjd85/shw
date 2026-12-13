// Wind is in local illustration units. Each strand trails the layer above it.
export class Spring {
  value = 0;
  velocity = 0;
  constructor(frequency: number) {
    this.frequency = frequency;
  }
  private frequency: number;
  step(target: number, dt: number) {
    const w = this.frequency;
    const accel = (target - this.value) * w * w - 1.65 * w * this.velocity;
    this.velocity += accel * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
}

function illustrate(root: HTMLElement) {
  const svg = root.querySelector<SVGSVGElement>(".doll")!;
  const hairLayers = svg.querySelectorAll<SVGGElement>(
    ".head,.back-hair,.spectacles",
  );
  const fitted = svg.querySelectorAll<SVGGElement>(".fitted");
  const gown = svg.querySelector<SVGGElement>(".gown")!;
  const pack = svg.querySelector<SVGGElement>(".pack");
  const carried = svg.querySelector<SVGGElement>(".carried");
  const breathing = svg.querySelector<SVGGElement>(".breathe")!;
  const hair = new Spring(5),
    silk = new Spring(3.2);
  const phase = Math.random() * 2 * Math.PI;
  let gust = 0;
  root.onpointerdown = (e) => {
    const rect = root.getBoundingClientRect();
    gust = e.clientX > rect.left + rect.width / 2 ? -1 : 1;
  };
  // Small glints follow the moving fabric rather than drifting across the face.
  const glints = [
    [125, 285],
    [202, 244],
    [163, 199],
    [201, 302],
    [131, 227],
  ].map(([x, y]) => {
    const star = document.createElementNS("http://www.w3.org/2000/svg", "path");
    star.setAttribute(
      "d",
      "M0 -8 Q.8 -.6 5 0 Q.8 .6 0 8 Q-.8 .6 -5 0 Q-.8 -.6 0 -8",
    );
    star.setAttribute("fill", "#fffdf3");
    star.setAttribute("transform", "translate(" + x + " " + y + ")");
    gown.append(star);
    return star;
  });
  return (time: number, dt: number) => {
    const t = time + phase;
    gust *= Math.exp(-dt * 1.35);
    const wind = 0.72 * Math.sin(1.67 * t) + 0.28 * Math.sin(2.73 * t) + gust;
    const sway = hair.step(wind, dt);
    const hem = silk.step(wind, dt);
    const lift = `translate(0 ${-1.3 * Math.sin(1.45 * t)})`;
    const tilt = `rotate(${1.1 * sway} 160 120)`;
    breathing.setAttribute("transform", lift);
    fitted.forEach((piece) =>
      piece.setAttribute("transform", lift + " " + tilt),
    );
    hairLayers.forEach((head) => head.setAttribute("transform", tilt));
    const drape = `rotate(${-0.85 * hem} 160 146)`;
    gown.setAttribute("transform", drape);
    pack?.setAttribute("transform", drape);
    carried?.setAttribute("transform", drape);
    glints.forEach((star, i) =>
      star.setAttribute(
        "opacity",
        String(Math.max(0, Math.sin(1.8 * t + 2.4 * i)) ** 12),
      ),
    );
  };
}
export function animateBook(app: HTMLElement) {
  const scenes = Array.from(
    app.querySelectorAll<HTMLElement>("[data-live]"),
    illustrate,
  );
  if (!scenes.length) return () => {};
  let frame = 0,
    last = performance.now(),
    elapsed = 0;
  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    if (dt >= 1 / 32) {
      last = now;
      elapsed += dt;
      for (const scene of scenes) scene(elapsed, dt);
    }
    frame = requestAnimationFrame(tick);
  }
  tick(last);
  return () => cancelAnimationFrame(frame);
}

// Weather is behind the doll. Move two sheets at different speeds so the
// number of animated layers stays constant even in the heaviest snowfall.
let weatherId = 0;
export function weather(bg: number) {
  if (bg === 14)
    return '<div class="weather sunshine" aria-hidden="true"></div>';
  if (![13, 15, 16].includes(bg)) return "";
  const rain = bg === 15,
    petals = bg === 13;
  const count = rain ? 80 : petals ? 14 : 56;
  const drift = rain ? -115 : petals ? 150 : 55;
  const layers = [0, 1]
    .map((near) => {
      const id = "sky" + weatherId++;
      const seconds = (rain ? 0.78 : petals ? 11 : 7) * (near ? 0.68 : 1);
      const shapes = Array.from({ length: count }, (_, i) => {
        const x =
          Math.round(Math.random() * (320 + Math.abs(drift))) -
          Math.max(0, drift);
        const y = Math.round(Math.random() * 500);
        if (rain)
          return `<path d="M${x} ${y}l-5 22" stroke="#e1f9ff" stroke-width="${near ? 1 : 0.6}"/>`;
        if (petals)
          return `<path transform="translate(${x} ${y}) rotate(${i * 47})" d="M-5 0Q-2 -5 5 -1Q2 5 -5 0" fill="#ffb6cf" stroke="#ffedf4"/>`;
        return `<circle cx="${x}" cy="${y}" r="${1 + near + (i % 3) * 0.35}" fill="white"/>`;
      }).join("");
      // Shift the next sheet by exactly one wind vector for a seamless loop.
      return `<g class="fall" style="--wind:${drift}px;animation-duration:${seconds}s" opacity="${rain ? 0.42 : near ? 0.93 : 0.65}"><g id="${id}">${shapes}</g><use href="#${id}" x="${-drift}" y="-500"/></g>`;
    })
    .join("");
  return `<svg class="weather" aria-hidden="true" viewBox="0 0 320 500" preserveAspectRatio="none">${layers}</svg>`;
}
