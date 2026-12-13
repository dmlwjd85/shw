// Draw behind the doll in a 500-unit-high scene. Keep the same trajectories
// across editor re-renders by sampling a continuous clock and a fixed seed.
const fraction = (n: number) => n - Math.floor(n);
const seed = (i: number) =>
  fraction(Math.sin(i * 12.9898 + 78.233) * 43758.5453);
const particles = Array.from({ length: 240 }, (_, i) => ({
  x: seed(i * 4),
  phase: seed(i * 4 + 1),
  speed: seed(i * 4 + 2),
  size: seed(i * 4 + 3),
}));

type Brush = CanvasRenderingContext2D;
function rain(ctx: Brush, width: number, t: number) {
  const wind = 0.23 + 0.032 * Math.sin(t * 1.8) + 0.013 * Math.cos(t * 3.1);
  ctx.strokeStyle = "#e4faff";
  ctx.lineCap = "round";
  // Three depths, one batched stroke each. Drops in the closest layer
  // finish on the pavement, with a spray and a spreading ring at impact.
  const count = Math.min(80, Math.ceil(width * 0.16));
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const p = particles[i + layer * 80];
      const cycle = t * (1.15 + layer * 0.26 + p.speed * 0.47) + p.phase;
      const y = fraction(cycle) * 545 - 2;
      const x =
        fraction(p.x + Math.floor(cycle) * 0.618) * (width + 145) -
        125 +
        (500 - y) * wind;
      const length = (9 + layer * 7) * (0.62 + p.size * 0.75);
      ctx.moveTo(x + wind * length, y - length);
      ctx.lineTo(x, y);
    }
    ctx.globalAlpha = 0.32 + layer * 0.17;
    ctx.lineWidth = 0.63 + layer * 0.34;
    ctx.stroke();
  }
  const impacts = Math.min(38, Math.ceil(width / 15));
  for (let i = 0; i < impacts; i++) {
    const p = particles[i];
    const cycle = t * (1.25 + p.speed * 0.54) + p.phase;
    const hit = Math.floor(cycle);
    const age = fraction(cycle);
    const x = fraction(p.x + 0.382 * hit) * width;
    const depth = fraction(p.size + 0.237 * hit);
    const y = 322 + depth * 175;
    const scale = 0.58 + 0.65 * depth;
    ctx.lineWidth = scale;
    ctx.beginPath();
    if (age < 0.4) {
      const h = (0.4 - age) * 780;
      ctx.moveTo(x + wind * (h + 22), y - h - 22);
      ctx.lineTo(x + wind * h, y - h);
      ctx.globalAlpha = 0.8;
    } else {
      const u = (age - 0.4) / 0.6;
      const r = scale * (1 + 11 * Math.sqrt(u));
      ctx.ellipse(x, y, r, r * 0.22, 0, 0, Math.PI * 2);
      ctx.globalAlpha = 0.83 * (1 - u);
      if (u < 0.55) {
        const h = scale * u * (0.55 - u) * 82;
        for (let side = -1; side <= 1; side += 2) {
          const dx = side * (u * 13 + 1) * scale;
          ctx.moveTo(x + dx, y - h);
          ctx.lineTo(x + dx * 1.23, y - h * 1.32);
        }
      }
    }
    ctx.stroke();
  }
}

// Paint the soft edge once, without a blur or gradient for every flake.
function snowBrush() {
  const flake = document.createElement("canvas");
  flake.width = flake.height = 32;
  const c = flake.getContext("2d")!;
  const light = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  light.addColorStop(0, "white");
  light.addColorStop(0.42, "#fffffffa");
  light.addColorStop(0.61, "#faffffd8");
  light.addColorStop(1, "#dcfaff00");
  c.fillStyle = light;
  c.fillRect(0, 0, 32, 32);
  return flake;
}
function snow(ctx: Brush, width: number, t: number, flake: HTMLCanvasElement) {
  const wind = 21 * Math.sin(0.65 * t) + 9 * Math.sin(1.17 * t);
  const count = Math.min(particles.length, Math.ceil(width * 0.49));
  for (let i = 0; i < count; i++) {
    const p = particles[i];
    const near = p.size * p.size;
    const travel = t * (24 + near * 50 + 20 * p.speed);
    const wave = Math.sin(t * (1 + p.speed) + p.phase * 36);
    const x =
      fraction(
        p.x +
          (travel * 0.17 + (wind + wave * 16) * (0.55 + near)) / (width + 20),
      ) *
        (width + 20) -
      10;
    const y = fraction(p.phase + travel / 520) * 520 - 10;
    const radius = (1.38 + 3.85 * near) * (0.93 + 0.12 * wave);
    ctx.globalAlpha = 0.53 + 0.4 * p.speed + 0.07 * wave;
    ctx.drawImage(flake, x - radius, y - radius, 2 * radius, 2 * radius);
  }
}

// Repaint a single, full-resolution frame behind the exported illustration.
export function weatherStill(ctx: Brush, bg: number, time: number) {
  if (bg !== 15 && bg !== 16) return;
  ctx.save();
  ctx.scale(ctx.canvas.width / 320, ctx.canvas.height / 500);
  if (bg === 16) snow(ctx, 320, time, snowBrush());
  else rain(ctx, 320, time);
  ctx.restore();
}

export function precipitation(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const flake = canvas.dataset.precipitation === "snow" ? snowBrush() : null;
  let width = 0,
    nextResize = 0;
  const draw = () => {
    const t = performance.now() / 1000;
    if (t >= nextResize) {
      nextResize = t + 0.35;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(devicePixelRatio, 2, 960 / Math.max(w, h));
      const px = Math.round(w * scale),
        py = Math.round(h * scale);
      if (canvas.width !== px || canvas.height !== py || !width) {
        canvas.width = px;
        canvas.height = py;
        width = (500 * px) / py;
        ctx.setTransform(py / 500, 0, 0, py / 500, 0, 0);
      }
    }
    ctx.clearRect(0, 0, width, 500);
    if (flake) snow(ctx, width, t, flake);
    else rain(ctx, width, t);
  };
  draw();
  return draw;
}
