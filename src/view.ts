import { motion as reduced } from "./preferences";
import { turnArc, fallTime, chainPace } from "./movement";
import type { hintFor } from "./intro";
import { illuminate } from "./landscape";
import type { Records, Run, Highlight } from "./records";
import {
  shine,
  landingCue,
  eclipseCue,
  gatherLight,
  discoveryCue,
  sampleColor,
} from "./audio";
import { points, drop } from "./engine";
const colors = [
  "Coral",
  "Orange",
  "Yellow",
  "Lime",
  "Teal",
  "Sky",
  "Indigo",
  "Violet",
  "Pink",
  "Black",
];
import {
  active,
  landing,
  type Aim,
  type Game,
  type Block,
  type Wave,
} from "./engine";
export const el = (id: string) => document.getElementById(id)!;
const board = el("pieces"),
  grid = el("grid");
for (let i = 0; i < 42; i++) grid.append(document.createElement("i"));
// Tiles span 15.5% of the six-column board. Transforms use tile-relative percentages.
const cellPercent = 100 / (6 * 0.155);
const palette = [
  [
    "ff8794",
    "ff3859",
    "ce1753",
    "M20 2Q22 18 38 20Q22 22 20 38Q18 22 2 20Q18 18 20 2",
  ],
  [
    "ffb65a",
    "ff7815",
    "ff581b",
    "M20 3L35 20 20 37 5 20Z M20 14L15 20 20 26 25 20Z",
  ],
  [
    "fff58a",
    "ffc92d",
    "f39413",
    "M20 4a16 16 0 1 0 .1 0 M20 12a8 8 0 1 0 .1 0",
  ],
  ["c8ff90", "77d540", "35a957", "M20 4L37 34H3Z"],
  ["7affea", "17c9ac", "00899d", "M15 4H25V15H36V25H25V36H15V25H4V15H15Z"],
  [
    "87edff",
    "28b6ff",
    "186ada",
    "M3 16L20 4 37 16V24L20 12 3 24ZM3 29L20 17 37 29V37L20 25 3 37Z",
  ],
  [
    "9d9cff",
    "5357ef",
    "3b24bd",
    "M20 2L36 11V29L20 38 4 29V11Z M20 11L12 16V24L20 29 28 24V16Z",
  ],
  ["dea1ff", "ab4cec", "7021cc", "M27 4A17 17 0 1 0 36 27A16 16 0 0 1 27 4"],
  [
    "ff9ada",
    "fa3d9b",
    "c31987",
    "M20 1L25 14 39 15 28 24 32 38 20 30 8 38 12 24 1 15 15 14Z",
  ],
  [
    "50496a",
    "161226",
    "060516",
    "M20 3a17 17 0 1 0 .1 0 M20 6a14 14 0 1 0 .1 0 M20 12L22 18 28 20 22 22 20 28 18 22 12 20 18 18Z",
  ],
];
function tile(tier: number) {
  const node = document.createElement("div");
  node.className = "tile";
  node.dataset.tier = String(tier);
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", colors[tier - 1]);
  const [light, base, dark, path] = palette[tier - 1];
  node.style.cssText =
    "--light:#" +
    light +
    ";--dark:#" +
    dark +
    ";--base:#" +
    base +
    ";--halo:#" +
    base +
    "50";
  node.innerHTML =
    '<svg viewBox="0 0 40 40"><path fill-rule="evenodd" d="' +
    path +
    '"/></svg>';
  return node;
}

const duration = (ms: number) => (reduced.matches ? 1 : ms);
function animate(
  node: Element,
  frames: Keyframe[],
  ms: number,
  easing = "ease-out",
) {
  return node
    .animate(frames, { duration: duration(ms), easing })
    .finished.catch(() => {});
}
function position(node: HTMLElement, b: Block) {
  node.style.left = (b.x * 100) / 6 + "%";
  node.style.bottom = (b.y * 100) / 7 + "%";
}
const pieces = new Map<number, HTMLElement>();
function add(b: Block, kind = "piece") {
  const node = tile(b.tier);
  node.className += " " + kind;
  position(node, b);
  board.append(node);
  if (kind !== "ghost") pieces.set(b.id, node);
  return node;
}
function clearPreview() {
  el("aimText").replaceChildren();
  board.querySelectorAll(".ghost").forEach((n) => n.remove());
  for (const c of grid.children) c.className = "";
}
// Entrance animations ride on the regular tiles. Preview and fall already
// cancel tile animations, so input works from the very first frame.
export function welcome() {
  if (reduced.matches) return;
  void animate(el("lake"), [{ opacity: 0.18 }, { opacity: 1 }], 1000);
  void animate(
    document.querySelector("main")!,
    [{ opacity: 0.28 }, { opacity: 1 }],
    520,
  );
  board.querySelectorAll(".active").forEach((node, i) => {
    node.getAnimations().forEach((a) => a.cancel());
    void animate(
      node,
      [
        { transform: "translateY(-28%) scale(.7)", opacity: 0 },
        { transform: "translateY(0) scale(1.05)", opacity: 1, offset: 0.77 },
        { transform: "none", opacity: 1 },
      ],
      560 + 85 * i,
    );
  });
}

export function showHint(hint?: ReturnType<typeof hintFor>) {
  const lesson = el("lesson");
  if (!hint) {
    if (lesson.hidden) return;
    lesson.hidden = true;
    lesson.replaceChildren();
    return;
  }
  const action = document.createElement("span");
  action.textContent = hint.action;
  const gems = document.createElement("div");
  gems.setAttribute("aria-hidden", "true");
  for (let i = 0; i < hint.count; i++) gems.append(tile(1));
  const arrow = document.createElement("span");
  arrow.textContent = "→";
  gems.append(arrow, tile(2));
  const title = document.createElement("strong");
  title.textContent = hint.title;
  lesson.replaceChildren(gems, title, action);
  lesson.hidden = false;
}

export function display(game: Game, aim: Aim, best: number) {
  el("boardText").replaceChildren();
  clearNotice();
  pieces.clear();
  board.replaceChildren();
  clearPreview();
  game.blocks.forEach((b) => add(b));
  stats(game, best);
  if (!game.over) spawn(game, aim);
  else el("next").replaceChildren(...game.next.map(tile));
}
export function stats(
  game: Pick<Game, "score" | "unlocked">,
  best: number,
  first?: Block,
) {
  el("scoreboard").classList.toggle("long", best >= 100000);
  if (
    game.score &&
    el("score").textContent !== game.score.toLocaleString("en-US")
  ) {
    void animate(
      el("score"),
      [
        { filter: "brightness(1.7)", translate: "0 -4px" },
        { filter: "none", translate: "none" },
      ],
      330,
    );
  }
  el("score").textContent = game.score.toLocaleString("en-US");
  el("best").textContent = best.toLocaleString("en-US");
  const chain = el("chain");
  const old = chain.querySelectorAll(".tile:not(.locked)").length;
  if (old === game.unlocked) return;
  chain.setAttribute("aria-label", game.unlocked + " of 10 colors unlocked");
  chain.replaceChildren(
    ...palette.map((_, i) => {
      const node = tile(i + 1);
      if (i >= game.unlocked) {
        node.classList.add("locked");
        node.setAttribute("aria-hidden", "true");
        node.replaceChildren();
      } else if (first?.tier === i + 1) {
        awaken(node, first);
      } else if (i >= old)
        void animate(
          node,
          [{ scale: ".3" }, { scale: "1.24" }, { scale: "1" }],
          430,
        );
      return node;
    }),
  );
}
export function spawn(game: Game, aim: Aim) {
  el("next").replaceChildren(...game.next.map(tile));
  for (const b of active(game, aim)) {
    const node = add(b, "piece active");
    void animate(
      node,
      [
        { scale: ".35", opacity: 0 },
        { scale: "1.06" },
        { scale: "1", opacity: 1 },
      ],
      235,
    );
  }
  preview(game, aim);
}
function placement(game: Game, targets: Block[]) {
  const pair = targets.map(
    (b) =>
      colors[b.tier - 1] +
      " column " +
      (b.x + 1) +
      (b.y >= 7 ? " above the rim" : ", row " + (b.y + 1)),
  );
  return (
    pair.join(". ") +
    ". Next " +
    game.next.map((t) => colors[t - 1]).join(" and ") +
    "."
  );
}
export function readBoard(game: Game, aim: Aim) {
  const columns = Array.from({ length: 6 }, (_, x) => {
    const stack = game.blocks
      .filter((b) => b.x === x)
      .sort((a, b) => a.y - b.y);
    return (
      x +
      1 +
      ": " +
      (stack.map((b) => colors[b.tier - 1]).join(", ") || "empty")
    );
  });
  el("boardText").replaceChildren(
    "Score " +
      game.score +
      ". " +
      placement(game, landing(game, aim)) +
      " Columns from bottom to top. " +
      columns.join(". "),
  );
}

// Measure only moving pieces. Interruptions continue from their current
// screen position, including a drop in the middle of a rotation.
function offsets(pair: Block[]) {
  const bounds = board.getBoundingClientRect();
  return pair.map((b) => {
    const box = pieces.get(b.id)!.getBoundingClientRect();
    return {
      x: ((box.left + box.width / 2 - bounds.left) * 6) / bounds.width - 0.5,
      y:
        ((bounds.bottom - box.top - box.height / 2) * 7) / bounds.height - 0.78,
    };
  });
}
function translate(x: number, y: number) {
  return "translate(" + x * cellPercent + "%," + y * cellPercent + "%)";
}
export function preview(game: Game, aim: Aim, old?: Aim) {
  if (aim.rotation % 2) clearNotice();
  const previous = old && active(game, old);
  const visual = previous && offsets(previous);
  clearPreview();
  const targets = landing(game, aim);
  el("boardText").replaceChildren();
  el("aimText").textContent = placement(game, targets);
  for (const target of targets) {
    if (target.y < 7) add(target, "ghost");
    for (let row = 0; row < 7 - target.y; row++)
      grid.children[row * 6 + target.x].className = "lane";
  }
  active(game, aim).forEach((b, i) => {
    const node = pieces.get(b.id)!;
    node.classList.toggle(
      "warning",
      targets.some((t) => t.id === b.id && t.y >= 7),
    );
    if (!previous || !visual) return;
    node.getAnimations().forEach((a) => a.cancel());
    position(node, b);
    const dx = visual[i].x - b.x,
      dy = b.y - visual[i].y;
    const turning = old?.rotation !== aim.rotation;
    const frames: Keyframe[] = [{ transform: translate(dx, dy) }];
    if (turning) {
      const from = previous[i],
        other = previous[1 - i];
      for (const frame of turnArc(
        dx,
        dy,
        (from.x - other.x) / 2,
        (other.y - from.y) / 2,
      ))
        frames.push({
          transform:
            translate(frame.x, frame.y) + " scale(" + frame.scale + ")",
        });
    }
    frames.push({ transform: "none" });
    void animate(
      node,
      frames,
      turning ? 155 : 98,
      "cubic-bezier(.17,.55,.31,1)",
    );
  });
}
export async function fall(targets: Block[], pair = false, depth = 0) {
  const visual = pair ? offsets(targets) : undefined;
  const moves = targets.map((b, i) => {
    const node = pieces.get(b.id)!;
    const distance =
      Math.round((parseFloat(node.style.bottom) * 7) / 100) -
      b.y +
      (pair ? 0.28 : 0);
    if (!visual) return { b, node, distance, x: 0, y: -distance };
    return {
      b,
      node,
      distance,
      x: visual[i].x - b.x,
      y: b.y - visual[i].y - 0.28,
    };
  });
  clearPreview();
  const split =
    pair &&
    !reduced.matches &&
    Math.abs(fallTime(moves[0].distance) - fallTime(moves[1].distance)) >= 40;
  const align =
    pair &&
    moves.some((m) => Math.abs(m.x) > 0.04 || Math.abs(m.y + m.distance) > 0.04)
      ? 65
      : 0;
  await Promise.all(
    moves.map(async ({ b, node, distance, x, y }) => {
      node.className = "tile piece";
      node.getAnimations().forEach((a) => a.cancel());
      position(node, b);
      if (distance <= 0) return;
      const ms = fallTime(distance, depth);
      const frames: Keyframe[] = [];
      if (align)
        frames.push({ transform: translate(x, y), easing: "ease-out" });
      frames.push(
        {
          offset: align / (align + ms),
          transform: translate(0, -distance),
          easing: "cubic-bezier(.333,0,.667,.333)",
        },
        { transform: "none" },
      );
      await animate(node, frames, ms + align, "linear");
      if (split) landingCue((b.x - 2.5) * 0.17, 0.54 + distance * 0.035);
      const squash = Math.min(0.09, 0.025 + distance * 0.009);
      void animate(
        node,
        [
          { scale: "1" },
          {
            scale: 1 + squash * 0.7 + " " + (1 - squash),
            translate: "0 " + squash * 50 + "%",
            offset: 0.31,
          },
          { scale: "1" },
        ],
        125,
      );
    }),
  );
  if (pair && !split) landingCue();
}

function burst(b: Block, gain: number, depth: number) {
  const label = document.createElement("div");
  label.className = "gain";
  label.textContent = "+" + gain.toLocaleString("en-US");
  label.style.setProperty("--light", "#" + palette[b.tier - 1][0]);
  label.style.left = (Math.min(5.2, Math.max(0.8, b.x + 0.5)) * 100) / 6 + "%";
  label.style.bottom = ((b.y + 0.65) * 100) / 7 + "%";
  board.append(label);
  if (reduced.matches) {
    label.style.transform = "translate(-50%,-75%)";
    window.setTimeout(() => label.remove(), 420);
    return;
  }
  void animate(
    label,
    [
      { transform: "translate(-50%,0) scale(.6)" },
      { transform: "translate(-50%,-70%)", opacity: 1, offset: 0.35 },
      { transform: "translate(-50%,-160%)", opacity: 0 },
    ],
    800,
  ).then(() => label.remove());
  if (depth > 1 || b.tier === 10) {
    const ring = document.createElement("i");
    ring.className = "pulse";
    ring.style.borderColor = "#" + palette[b.tier - 1][0];
    position(ring, b);
    board.append(ring);
    void animate(
      ring,
      [{ scale: ".5" }, { scale: String(Math.min(6, depth + 1)), opacity: 0 }],
      560,
    ).then(() => ring.remove());
  }
  for (let i = 0; i < 12; i++) {
    const dot = document.createElement("i");
    dot.className = "dust";
    dot.style.setProperty("--light", "#" + palette[b.tier - 1][0]);
    position(dot, { ...b, x: b.x + 0.46, y: b.y + 0.46 });
    board.append(dot);
    const angle = i * 2.4,
      r = 0.65 + (i % 5) * 0.19;
    void animate(
      dot,
      [
        { transform: "none" },
        {
          transform:
            "translate(" +
            r * Math.cos(angle) +
            "em," +
            r * Math.sin(angle) +
            "em) scale(.1)",
          opacity: 0,
        },
      ],
      460 + i * 14,
    ).then(() => dot.remove());
  }
}
// A discovery belongs to the result tile. Its halo follows any subsequent
// fall, and disappears with the tile if it immediately fuses again.
function radiate(node: HTMLElement, tier: number) {
  if (reduced.matches) return;
  const bloom = document.createElement("i");
  bloom.className = tier === 10 ? "bloom prism" : "bloom";
  node.prepend(bloom);
  if (tier === 10) node.classList.add("newBlack");
  void animate(
    bloom,
    [
      { opacity: 0, scale: 0.6, rotate: "-50deg" },
      { opacity: 1, scale: 1.55, offset: 0.29 },
      { opacity: 0.72, scale: 1.13, offset: 0.65 },
      { opacity: 0, scale: 1.55, rotate: "65deg" },
    ],
    tier === 10 ? 2300 : 650 + 85 * tier,
  ).then(() => {
    bloom.remove();
    node.classList.remove("newBlack");
  });
}

// Before the first Black appears, draw light from the edges of the board.
// The Eclipse has a different silhouette and consumes the entire field.
function blackPrelude(anchor: Block) {
  gatherLight();
  if (reduced.matches) return;
  const shade = document.createElement("i");
  shade.className = "shadow";
  el("lake").after(shade);
  void animate(
    shade,
    [{ opacity: 0 }, { opacity: 0.78, offset: 0.46 }, { opacity: 0 }],
    1600,
  ).then(() => shade.remove());
  for (let i = 0; i < 24; i++) {
    const ray = document.createElement("i");
    ray.className = "inward";
    position(ray, { ...anchor, x: anchor.x + 0.5, y: anchor.y + 0.5 });
    const theta = i * 137.5;
    const start =
      "rotate(" + theta + "deg) translateX(" + (1.35 + (i % 6) * 0.41) + "em)";
    const end = "rotate(" + (theta + 30) + "deg) translateX(0)";
    board.append(ray);
    void animate(
      ray,
      [
        { transform: start, opacity: 0 },
        { opacity: 0.85, offset: 0.56 },
        { transform: end, opacity: 0 },
      ],
      650 + (i % 5) * 30,
      "ease-in",
    ).then(() => ray.remove());
  }
  const spark = document.createElement("i");
  spark.className = "spark birth";
  position(spark, anchor);
  board.append(spark);
  void animate(
    spark,
    [
      { scale: 0, opacity: 0 },
      { scale: 0.22, opacity: 1, offset: 0.56 },
      { scale: 1.65, opacity: 1, offset: 0.7 },
      { scale: 0.25, opacity: 0 },
    ],
    1150,
  ).then(() => spark.remove());
}

function awaken(slot: HTMLElement, first: Block) {
  if (reduced.matches) return;
  const color =
    first.tier === 10 ? "#eceaff" : "#" + palette[first.tier - 1][0];
  void animate(
    slot,
    [
      { scale: 0.4, opacity: 0.2 },
      {
        scale: 1.35,
        opacity: 1,
        filter: "brightness(1.7) drop-shadow(0 0 9px " + color + ")",
        offset: 0.42,
      },
      { scale: 1, filter: "none" },
    ],
    650 + first.tier * 42,
  );
}

export async function fuse(
  wave: Wave,
  depth: number,
  previous: number,
  firstCascade = false,
  first?: Block,
) {
  const pace = chainPace(depth);
  const black = wave.merges[0].group[0].tier === 10;
  const unlock = wave.unlocked > previous;
  const brightest = wave.merges.reduce((a, b) =>
    a.result.tier >= b.result.tier ? a : b,
  ).result;
  if (black) eclipse(wave.merges[0].result);
  if (first?.tier === 10) blackPrelude(first);
  if ((depth > 1 && !firstCascade) || black)
    announce(black ? "Eclipse" : "Chain " + depth, wave.merges[0].result.tier);

  await Promise.all(
    wave.merges.map(async ({ group, result, gain }) => {
      const debut = result === first;
      const birth = debut && result.tier === 10;
      await Promise.all(
        group.map(async (b) => {
          const node = pieces.get(b.id)!;
          const dx = result.x - b.x,
            dy = b.y - result.y;
          await animate(
            node,
            black
              ? [
                  { transform: "none" },
                  {
                    transform:
                      "translate(" +
                      -dy * 21 +
                      "%," +
                      dx * 21 +
                      "%) scale(.8) rotate(25deg)",
                    offset: 0.38,
                  },
                  {
                    transform:
                      "translate(" +
                      dx * cellPercent +
                      "%," +
                      dy * cellPercent +
                      "%) scale(0) rotate(110deg)",
                  },
                ]
              : [
                  { filter: "brightness(1)" },
                  { filter: "brightness(1.7)", offset: 0.35 },
                  {
                    filter: "brightness(2)",
                    transform:
                      "translate(" +
                      (result.x - b.x) * cellPercent +
                      "%," +
                      (b.y - result.y) * cellPercent +
                      "%) scale(.26)",
                  },
                ],
            black ? 850 : birth ? 620 : 260 * pace,
            "ease-in",
          );
          node.remove();
          pieces.delete(b.id);
        }),
      );
      if ((black || birth) && !reduced.matches)
        await new Promise((resolve) => setTimeout(resolve, birth ? 175 : 240));
      const node = add(result);
      const discovery = unlock && result.tier === wave.unlocked;
      if (result === brightest)
        illuminate(
          "#" + palette[result.tier - 1][0],
          depth,
          discovery,
          black,
          first?.tier,
        );
      if (discovery || depth > 1) ripple(result, debut);
      if (debut) {
        radiate(node, result.tier);
        discoveryCue(result.tier, result.x);
        const name = colors[result.tier - 1];
        announce(
          firstCascade && !birth
            ? name + " · Cascade 3×"
            : name + " discovered",
          result.tier,
          birth ? 2600 : 1400 + result.tier * 90,
        );
      } else if (!first && firstCascade && !black && result === brightest)
        announce("First cascade · 3×", result.tier, 1750);
      else if (!first && discovery && !firstCascade)
        announce(colors[result.tier - 1] + " unlocked", result.tier);
      shine(result.tier, result.x, depth, discovery);
      burst(result, gain, depth);
      await animate(
        node,
        [
          { scale: ".3", filter: "brightness(2)" },
          { scale: "1.18", offset: 0.65 },
          { scale: "1", filter: "brightness(1)" },
        ],
        black
          ? 540
          : birth
            ? 760
            : debut
              ? 290 + result.tier * 19
              : discovery
                ? 275
                : 190 * pace,
      );
    }),
  );
  if (reduced.matches) await new Promise((resolve) => setTimeout(resolve, 240));
  await fall(wave.settled, false, depth);
}

export function spectrum() {
  const list = document.createElement("div");
  list.className = "spectrum";
  palette.forEach((_, i) => {
    const slot = document.createElement("div");
    const icon = tile(i + 1);
    icon.title = colors[i];
    slot.append(
      icon,
      document.createTextNode(points[i].toLocaleString("en-US")),
    );
    list.append(slot);
  });
  return list;
}

// The scene darkens behind the board. Collapse the pieces separately so
// the last spark stays legible, even with a completely full board.
function eclipse(result: Block) {
  eclipseCue();
  if (reduced.matches) return;
  const shade = document.createElement("div");
  shade.className = "shadow";
  document.getElementById("lake")!.after(shade);
  const spark = document.createElement("i");
  spark.className = "spark";
  position(spark, result);
  board.append(spark);
  void animate(
    shade,
    [
      { opacity: 0 },
      { opacity: 0.96, offset: 0.34 },
      { opacity: 0.96, offset: 0.61 },
      { opacity: 0 },
    ],
    1970,
  ).then(() => shade.remove());
  void animate(
    grid,
    [
      { opacity: 1 },
      { opacity: 0, offset: 0.3 },
      { opacity: 0, offset: 0.65 },
      { opacity: 1 },
    ],
    1830,
  );
  void animate(
    spark,
    [
      { scale: 0 },
      { scale: 1.55, offset: 0.48 },
      { scale: 0.26, offset: 0.66 },
      { scale: 1.75, opacity: 1, offset: 0.82 },
      { scale: 2.4, opacity: 0 },
    ],
    1590,
  ).then(() => spark.remove());
}
let noticeTimer: number | undefined;
function clearNotice() {
  clearTimeout(noticeTimer);
  const notice = el("announcement");
  notice.getAnimations().forEach((a) => a.cancel());
  notice.style.opacity = "0";
  notice.replaceChildren();
}
function announce(text: string, tier: number, ms = 950) {
  const notice = el("announcement");
  notice.style.removeProperty("opacity");
  notice.style.color = tier === 10 ? "#fff" : "#" + palette[tier - 1][0];
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(clearNotice, ms);
  notice.textContent = text;
  notice.getAnimations().forEach((a) => a.cancel());
  if (reduced.matches) {
    notice.style.opacity = "1";
    return;
  }
  void animate(
    notice,
    [
      { opacity: 0, translate: "0 5px" },
      { opacity: 1, translate: "0 0", offset: 0.17 },
      { opacity: 1, offset: 0.68 },
      { opacity: 0, translate: "0 -6px" },
    ],
    ms,
  );
}
function ripple(b: Block, debut: boolean) {
  if (reduced.matches) return;
  const tint =
    debut && b.tier === 10 ? "#c3dfff" : "#" + palette[b.tier - 1][0];
  const alpha = debut ? (62 + b.tier * 6).toString(16) : "40";
  Array.from(grid.children).forEach((cell, i) => {
    const distance = Math.hypot((i % 6) - b.x, 6 - Math.floor(i / 6) - b.y);
    cell.animate(
      [
        { backgroundColor: tint + "00" },
        { backgroundColor: tint + alpha, offset: 0.2 },
        { backgroundColor: tint + "00" },
      ],
      { duration: debut ? 400 + b.tier * 30 : 450, delay: distance * 58 },
    );
  });
}

export function celebrateBest() {
  if (reduced.matches) return;
  const cup = el("bestBox").querySelector("svg")!;
  void animate(
    cup,
    [
      { scale: "1" },
      { scale: "1.38", filter: "drop-shadow(0 0 8px #ffcf83)" },
      { scale: "1" },
    ],
    900,
  );
  void animate(
    el("best"),
    [{ color: "#ffdd97", textShadow: "0 0 14px #ffa747" }, { color: "#fff" }],
    1600,
  );
}

export function waveStrip(highlight: Highlight) {
  const { before, aim } = highlight;
  const waves = drop(before, aim).waves;
  const strip = document.createElement("span");
  strip.className = "waveStrip";
  // Show one gem per wave, using the same leading color as the aurora.
  for (const wave of waves.slice(-5)) {
    const tier = Math.max(...wave.merges.map((m) => m.result.tier));
    const gem = tile(tier);
    gem.title = colors[tier - 1];
    strip.append(gem);
  }
  return strip;
}

export function runSheet(
  run: Run,
  score: number,
  best: number,
  replay: () => void,
) {
  const { highest, fusions, highlight, eclipses } = run.stats;
  const fmt = (n: number) => Number(n).toLocaleString("en-US");
  const record = score > run.previousBest && run.previousBest > 0;
  const sheet = document.createElement("div");
  sheet.innerHTML = `
    <div class="recordHero"><span>${record ? "✦ New personal best ✦" : "Final score"}</span><b>${fmt(score)}</b></div>
    <div class="figures">
      <div>${record ? "Previous best" : "Best score"}<b>${fmt(record ? run.previousBest : best)}</b></div>
      <div>${run.partial ? "Colors" : "Fusions"}<b>${run.partial ? fmt(highest) + " / 10" : fmt(fusions)}</b></div>
      <div>${eclipses ? "Eclipses" : "Highest color"}<b>${eclipses ? fmt(eclipses) : colors[highest - 1]}</b></div>
    </div>`;
  if (highlight) {
    const button = document.createElement("button");
    button.className = "runReplay";
    button.onclick = replay;
    const { depth, gain } = highlight;
    button.innerHTML = `<span>${depth === 1 ? "Replay fusion" : "Replay chain"}<small>${fmt(depth)} ${depth === 1 ? "wave" : "waves"} · +${fmt(gain)}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.8 7M4 4v6h6"/></svg>`;
    button.prepend(waveStrip(highlight));
    sheet.append(button);
  }
  return sheet;
}

export function recordSheet(records: Records, best: number) {
  const sheet = document.createElement("div");
  const fmt = (n: number) => Number(n).toLocaleString("en-US");
  const { highest, highlight } = records;
  sheet.innerHTML = `
 <div class="recordHero"><span>Best score</span><b>${fmt(best)}</b></div>
 <div class="figures">
 <div>Best drop<b>${fmt(records.bestDrop)}</b></div>
 <div>Fusions<b>${fmt(records.fusions)}</b></div>
 <div>Eclipses<b>${fmt(records.eclipses)}</b></div>
 </div>
 <div class="recordLabel">Colors reached <span>${fmt(highest)} / 10</span></div>`;
  const row = document.createElement("div");
  row.className = "collection";
  row.setAttribute("role", "group");
  row.setAttribute(
    "aria-label",
    "Select a discovered color to hear its tone and see its value",
  );
  const detail = document.createElement("div");
  detail.className = "colorDetail";
  detail.role = "status";
  function select(index: number) {
    Array.from(row.querySelectorAll("button")).forEach((btn, i) =>
      btn.setAttribute("aria-pressed", String(i === index)),
    );
    const icon = tile(index + 1);
    const name = document.createElement("b");
    name.textContent = colors[index];
    name.style.color = index === 9 ? "#fff" : "#" + palette[index][0];
    const value = document.createElement("span");
    value.textContent = fmt(points[index]) + " pts per block";
    detail.replaceChildren(icon, name, value);
  }
  palette.forEach((_, i) => {
    if (i >= highest) {
      const lock = document.createElement("div");
      lock.title = "Undiscovered";
      row.append(lock);
      return;
    }
    const button = document.createElement("button");
    button.autofocus = i === highest - 1;
    button.setAttribute("aria-label", colors[i]);
    button.title = colors[i];
    button.append(tile(i + 1));
    button.onclick = () => {
      select(i);
      sampleColor(i + 1);
      if (!reduced.matches)
        void animate(
          detail.firstElementChild!,
          [{ scale: 0.72 }, { scale: 1.13 }, { scale: 1 }],
          330,
        );
    };
    row.append(button);
  });
  select(highest - 1);
  sheet.append(row, detail);
  const chain = document.createElement("div");
  chain.className = "highlight";
  const title = document.createElement("div");
  title.className = "recordLabel";
  title.textContent = "Longest chain";
  chain.append(title);
  if (highlight) {
    const { depth, gain } = highlight;
    const description = document.createElement("div");
    description.className = "chainResult";
    description.textContent = fmt(depth) + (depth === 1 ? " wave" : " waves");
    const bonus = document.createElement("span");
    bonus.textContent = "+" + fmt(gain);
    description.append(bonus);
    chain.append(description);
  } else {
    const hint = document.createElement("p");
    hint.textContent = "Make a fusion to save your first replay here.";
    chain.append(hint);
  }
  sheet.append(chain);
  return sheet;
}

// A small, self-contained diagram using the same artwork as the board.
export function instructions() {
  const sheet = document.createElement("div");
  sheet.className = "instructions";
  sheet.innerHTML = `
 <div class="lesson" aria-label="Three coral blocks fuse into one orange block at the bottom left">
 <div class="example before"></div>
 <svg viewBox="0 0 32 24"><path d="M2 12h27m-9-9 9 9-9 9"/></svg>
 <div class="example after"></div>
 </div>
 <p>Connect 3 or more like colors along their sides. They fuse at the leftmost spot in the lowest matching row.</p>
 <p>Each block falls separately. Stay below the rim once all fusions finish.</p>
 <dl>
 <dt>Move</dt><dd>Aim, slide or press ←&nbsp;→</dd>
 <dt>Rotate</dt><dd>Right-click, tap or press ↑</dd>
 <dt>Drop</dt><dd>Click, swipe down, ↓ or Space</dd>
 </dl>
 <p class="tips">Tap <b>Best</b> for replays or the <b>color chain</b> for scoring. Press <b>B</b> for a screen reader board summary, <b>S</b> for settings or <b>L</b> for the lake.</p>`;
  for (const element of sheet.querySelectorAll(".example")) {
    const input = element.classList.contains("before");
    for (let i = 0; i < 4; i++) {
      const cell =
        input && i !== 1
          ? tile(1)
          : !input && i === 2
            ? tile(2)
            : document.createElement("i");
      element.append(cell);
    }
  }
  return sheet;
}
