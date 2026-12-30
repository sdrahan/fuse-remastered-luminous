// The three paintings have different shorelines. Positions are fractions of
// the image, so light stays anchored as the viewport changes.
const views = {
  wide: {
    shore: 0.817,
    bank: 0.157,
    slope: 0.15,
    cloud: 0.39,
    moon: [0.909, 0.192],
    stars: [
      [0.115, 0.075],
      [0.326, 0.044],
      [0.769, 0.132],
      [0.955, 0.058],
    ],
  },
  square: {
    shore: 0.795,
    bank: 0.18,
    slope: 0.21,
    cloud: 0.438,
    moon: [0.862, 0.211],
    stars: [
      [0.112, 0.094],
      [0.348, 0.065],
      [0.915, 0.088],
    ],
  },
  tall: {
    shore: 0.784,
    bank: 0.15,
    slope: 0.32,
    cloud: 0.505,
    moon: [0.83, 0.237],
    stars: [
      [0.162, 0.046],
      [0.941, 0.062],
      [0.764, 0.111],
    ],
  },
};
type View = typeof views.wide;
const { sin, cos, PI } = Math;
const TAU = 2 * PI;
const canvas = document.querySelector<HTMLCanvasElement>("#light")!;
const ctx = canvas.getContext("2d");
const lake = document.getElementById("lake")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let width = 0,
  height = 0,
  unit = 1,
  scene: View = views.wide;
let t = 0,
  last = 0,
  frame = 0,
  enabled = true,
  panorama = false;

// Independent scenery randomness. It never advances the game's seed.
const seeds = Array.from({ length: 220 }, () => ({
  x: Math.random(),
  y: Math.random(),
  a: Math.random() * TAU,
  r: Math.random(),
  speed: 0.45 + Math.random(),
}));

// Reusable soft light sprites avoid filter passes over the full screen.
function glow(tint: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d");
  if (!g) return c;
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, alpha] of [
    [0, "ff"],
    [0.09, "b0"],
    [0.28, "48"],
    [0.6, "13"],
    [1, "00"],
  ])
    grad.addColorStop(Number(at), tint + alpha);
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  return c;
}
const ice = glow("#aacbff"),
  gold = glow("#ffbe57"),
  rose = glow("#ff9de1");
let echo:
  | {
      start: number;
      color: string;
      glow: HTMLCanvasElement;
      intensity: number;
      prism: boolean;
    }
  | undefined;
let meteorAt = 4,
  meteorX = 0.77,
  meteorY = 0.09;

export function illuminate(
  color: string,
  depth: number,
  discovered: boolean,
  eclipse: boolean,
  firstTier = 0,
) {
  if (!enabled || reduced.matches || !ctx) return;
  if (depth < 2 && !discovered && !eclipse) return;
  const hue = eclipse ? "#96fbea" : firstTier === 10 ? "#bdbaff" : color;
  echo = {
    start: t + (eclipse ? 0.3 : 0),
    color: hue,
    glow: glow(hue),
    prism: firstTier === 10,
    intensity: firstTier
      ? 0.5 + firstTier * 0.05
      : eclipse
        ? 1
        : Math.min(0.78, 0.14 * depth + (discovered ? 0.14 : 0)),
  };
  if (firstTier >= 7) {
    meteorX = 0.92;
    meteorY = 0.075;
    meteorAt = t + 0.35;
  } else if (depth >= 3 || eclipse) meteorAt = t + (eclipse ? 0.85 : 0.22);
}
function light(
  c: CanvasRenderingContext2D,
  s: HTMLCanvasElement,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha: number,
) {
  c.globalAlpha = alpha;
  c.drawImage(s, x - rx, y - ry, rx * 2, ry * 2);
}
function star(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  power: number,
) {
  light(c, ice, x, y, r * 3.3, r * 3.3, power * 0.6);
  c.globalAlpha = power;
  c.fillStyle = "#fff6ff";
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r * 0.8, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r * 0.8, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}

function sky(c: CanvasRenderingContext2D, strength: number) {
  const [mx, my] = scene.moon;
  const radius = unit * 98;
  light(
    c,
    rose,
    width * mx,
    height * my,
    radius,
    radius,
    0.16 + 0.035 * sin(t * 0.71),
  );
  const count = Math.min(210, Math.round((width * height) / 5600) + 40);
  c.fillStyle = "#e9ebff";
  for (let i = 0; i < count; i++) {
    const { x, y, a, r, speed } = seeds[i];
    const flicker = 0.5 + 0.5 * sin(a + t * speed);
    const px = width * x,
      py = height * y * 0.59;
    const alpha = (1 - y * y) * (0.12 + flicker * 0.55 + strength * 0.26);
    if (i % 14 === 0) star(c, px, py, (2.3 + flicker * 3.1) * unit, alpha);
    else {
      c.globalAlpha = alpha;
      c.beginPath();
      c.arc(px, py, (0.32 + r * 0.7) * unit, 0, TAU);
      c.fill();
    }
  }
  scene.stars.forEach(([x, y], i) => {
    const sparkle = (0.5 + 0.5 * sin(t * (1.15 + i * 0.13) + i * 4)) ** 3;
    star(
      c,
      x * width,
      y * height,
      (5 + sparkle * 6) * unit,
      0.15 + 0.7 * sparkle,
    );
  });
  if (t < meteorAt) return;
  const p = (t - meteorAt) / 1.55;
  if (p > 1) {
    meteorAt = t + 19 + Math.random() * 26;
    meteorX =
      Math.random() < 0.5
        ? 0.22 + Math.random() * 0.12
        : 0.82 + Math.random() * 0.15;
    meteorY = 0.04 + Math.random() * 0.19;
    return;
  }
  const dx = Math.min(width * 0.26, height * 0.48),
    dy = dx * 0.49;
  const x = width * meteorX - dx * p,
    y = height * meteorY + dy * p;
  const fade = sin(PI * p) ** 1.4;
  const tail = Math.min(0.57, p * 1.6);
  const x2 = x + dx * tail,
    y2 = y - dy * tail;
  const trace = c.createLinearGradient(x, y, x2, y2);
  trace.addColorStop(0, "#fffde9");
  trace.addColorStop(0.24, "#cedbff96");
  trace.addColorStop(1, "#b6baff00");
  c.strokeStyle = trace;
  c.globalAlpha = fade;
  c.lineWidth = 1.2 * unit;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.stroke();
  star(c, x, y, 4.7 * unit, fade);
}

// Wisps of high cloud. Each layer has its own wind speed and ragged edge.
function cirrus(c: CanvasRenderingContext2D) {
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(width, 0);
      c.scale(-1, 1);
    }
    for (let i = 0; i < 5; i++) {
      const phase = i * 4 + side * 2;
      const drift = sin(0.047 * t + phase);
      const start = width * (-0.12 + drift * 0.07);
      const reach = width * (0.32 + 0.14 * cos(phase));
      const y = height * (scene.cloud - 0.093 + i * 0.042 + 0.014 * cos(phase));
      const tint = c.createLinearGradient(start, 0, start + reach, 0);
      tint.addColorStop(0, "#c69aff");
      tint.addColorStop(0.42, "#e6b2ff97");
      tint.addColorStop(1, "#ffafce00");
      c.fillStyle = tint;
      for (let layer = 0; layer < 4; layer++) {
        c.globalAlpha = 0.034 + layer * 0.009;
        c.beginPath();
        for (let j = 0; j <= 96; j++) {
          const u = j / 96;
          const wave =
            sin(phase + u * 13 + t * 0.09) +
            0.53 * cos(49 * u + phase) +
            0.28 * sin(123 * u + layer);
          const rise = u * (0.079 - 0.007 * i) + 0.003 * layer;
          const edge = (1 - u) * (0.0033 * wave + 0.004 * layer);
          c.lineTo(start + u * reach, y + height * (rise - edge));
        }
        c.lineTo(start, y + 0.004 * layer * height);
        c.closePath();
        c.fill();
      }
    }
    c.restore();
  }
}

// Paint one gradient per whole pixel in a small light buffer. Scaling the
// buffer once keeps the folds soft and avoids seams at fractional DPR.
const ribbon = document.createElement("canvas");
ribbon.width = 384;
ribbon.height = 192;
const rays = ribbon.getContext("2d")!;
function curtain(c: CanvasRenderingContext2D, strength: number) {
  const { width: steps, height: h } = ribbon;
  const base = h * (scene.cloud + 0.01);
  const span = h * 0.36;
  const beam = rays.createLinearGradient(0, -span, 0, span * 0.17);
  beam.addColorStop(0, "#bcaaff00");
  beam.addColorStop(0.62, "#a08aff52");
  beam.addColorStop(0.82, "#85caff99");
  beam.addColorStop(0.855, "#79f8ffcc");
  beam.addColorStop(1, "#69dbff00");
  rays.clearRect(0, 0, steps, h);
  rays.fillStyle = beam;
  for (let i = 0; i < steps; i++) {
    const u = i / steps;
    const fold = u * 9 + t * 0.115 + sin(u * 7 - t * 0.095);
    const y =
      base +
      h *
        (0.046 * sin(fold) +
          0.013 * sin(2.4 * fold + t * 0.24) +
          0.021 * cos(u * 17 + t * 0.18));
    const density =
      0.62 +
      0.24 * sin(u * 24 - t * 0.28) +
      0.07 * sin(u * 185 + t * 0.3) +
      0.055 * cos(521 * u);
    rays.globalAlpha = density;
    rays.setTransform(1, 0, 0, 1, 0, y);
    rays.fillRect(i, -span, 1, span * 1.18);
  }
  rays.resetTransform();
  c.globalAlpha = 0.074 + openness * 0.185 + 0.025 * sin(t * 0.24);
  c.drawImage(ribbon, 0, 0, width, height);
  if (echo && strength) {
    rays.globalCompositeOperation = "source-in";
    rays.globalAlpha = 1;
    if (echo.prism) {
      const prism = rays.createLinearGradient(0, 0, steps, 0);
      prism.addColorStop(0, "#85ffec");
      prism.addColorStop(0.42, "#ba9bff");
      prism.addColorStop(0.72, "#ff9ace");
      prism.addColorStop(1, "#86deff");
      rays.fillStyle = prism;
    } else rays.fillStyle = echo.color;
    rays.fillRect(0, 0, steps, h);
    rays.globalCompositeOperation = "source-over";
    c.globalAlpha = strength * 0.45;
    c.drawImage(ribbon, 0, 0, width, height);
  }
}

function water(c: CanvasRenderingContext2D, strength: number) {
  const { shore, bank, slope } = scene;
  const depth = height * (1 - shore);
  if (echo && strength)
    light(
      c,
      echo.glow,
      width * 0.5,
      height * shore + depth * 0.39,
      width * 0.37,
      depth * 0.53,
      strength * 0.39,
    );
  for (let i = 0; i < 145; i++) {
    const { x, y, a, r, speed } = seeds[i];
    const z = y ** 1.5;
    const inset = bank + slope * z + 0.035;
    const px =
      width * (inset + (1 - inset * 2) * x) + unit * 4 * sin(a + t * 0.38);
    const py =
      height * shore +
      depth * (0.035 + z * 0.87) +
      unit * 0.7 * sin(t * speed + a);
    const wave = sin(a + t * speed * 0.89 + px * 0.016);
    const gleam = (wave * 0.5 + 0.5) ** 3;
    const length = Math.min(
      width * 0.041,
      unit * (2 + r * 22) * (1 + z) * (0.42 + gleam),
    );
    c.globalAlpha = (0.048 + gleam * 0.38) * (1 - z * 0.64);
    c.fillStyle = i % 3 === 0 ? "#ffbbde" : "#b3caff";
    c.beginPath();
    c.ellipse(px, py, length, unit * (0.26 + z * 0.44), 0, 0, TAU);
    c.fill();
    if (echo && i % 4 === 0) {
      c.globalAlpha *= strength;
      c.fillStyle = echo.color;
      c.fill();
    }
  }
}

function fireflies(c: CanvasRenderingContext2D, strength: number) {
  const count = scene === views.tall ? 26 : 52;
  for (let i = 0; i < count; i++) {
    const { x, y, a, r, speed } = seeds[i];
    const phase = t * speed;
    const flash = (0.5 + 0.5 * sin(phase * 1.32 + a)) ** 2;
    const distance = 0.006 + x * x * (0.095 + 0.18 * y);
    const px =
      (i % 2 ? distance : 1 - distance) * width +
      unit * (8 * sin(a + phase * 0.54) + 3 * sin(phase * 1.13));
    const py =
      height * (scene.shore - 0.153 + 0.33 * y) +
      unit * (9 * cos(phase * 0.51 + a) + 4 * sin(t * 0.8 + a));
    const size = unit * (0.6 + r ** 2 * 1.45);
    const alpha = Math.min(
      1,
      (0.06 + 0.91 * flash + strength * 0.15) * (0.66 + r * 0.34),
    );
    light(c, gold, px, py, size * 9, size * 9, alpha * 0.82);
    c.fillStyle = "#fff9ba";
    c.globalAlpha = alpha;
    c.beginPath();
    c.arc(px, py, size * 0.78, 0, TAU);
    c.fill();
  }
}

let openness = 0;
function draw(now: number) {
  if (!ctx) return;
  frame = requestAnimationFrame(draw);
  if (last && now - last < 32) return;
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  t += dt;
  openness += (Number(panorama) - openness) * (1 - Math.exp(-dt * 2));
  if (echo && t - echo.start > 5) echo = undefined;
  const age = echo ? Math.max(0, t - echo.start) : 0;
  const strength = echo
    ? echo.intensity * Math.min(1, age * 3) * (1 - age / 5) ** 2
    : 0;
  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = "lighter";
  cirrus(ctx);
  curtain(ctx, strength);
  sky(ctx, strength);
  water(ctx, strength);
  fireflies(ctx, strength);
}

function refresh() {
  cancelAnimationFrame(frame);
  last = 0;
  if (!enabled || reduced.matches) {
    echo = undefined;
    ctx?.clearRect(0, 0, width, height);
  } else if (!document.hidden) frame = requestAnimationFrame(draw);
}

export function setPanorama(active: boolean) {
  panorama = active;
  if (active) meteorAt = t + 1.6;
}
const preference = "fuse.luminous.motion";
try {
  enabled = localStorage.getItem(preference) !== "off";
} catch {}
export function motionButton() {
  const button = document.createElement("button");
  button.className = "summary";
  function label() {
    button.textContent = reduced.matches
      ? "Lake motion off · System preference"
      : enabled
        ? "Pause lake motion"
        : "Resume lake motion";
    button.disabled = reduced.matches;
  }
  label();
  button.onclick = () => {
    enabled = !enabled;
    try {
      localStorage.setItem(preference, enabled ? "on" : "off");
    } catch {}
    refresh();
    label();
  };
  return button;
}

new ResizeObserver(() => {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  if (!width || !height) return;
  const ratio = width / height;
  const format = ratio < 0.68 ? "tall" : ratio < 1.35 ? "square" : "wide";
  lake.dataset.format = format;
  scene = views[format];
  if (!ctx) return;
  unit = Math.max(0.74, Math.min(1.6, height / 820, width / 820));
  const scale = Math.min(
    devicePixelRatio,
    2,
    Math.sqrt(2200000 / (width * height)),
  );
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  refresh();
}).observe(canvas);
document.addEventListener("visibilitychange", refresh);
reduced.addEventListener("change", refresh);
