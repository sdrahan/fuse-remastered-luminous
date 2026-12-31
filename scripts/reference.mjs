// Local-only instrument for comparing another renderer with the production game.
import { cp, readFile, writeFile } from "node:fs/promises";
import { preview } from "vite";
import { active, center, start, drop, rotate, landing } from "../src/engine.ts";
import { eclipseDemo } from "../src/eclipse.ts";
import { encodeCascade } from "../src/cascade.ts";
import { initialRecords, recordTurn } from "../src/records.ts";

function board(columns, pair, next = [2, 1]) {
  const game = start(42);
  columns.forEach((column, x) =>
    column.forEach((tier, y) =>
      game.blocks.push({ x, y, tier, id: game.serial++ }),
    ),
  );
  return {
    ...game,
    pair,
    next,
    unlocked: Math.max(...game.blocks.map((b) => b.tier), ...pair, ...next),
  };
}
const tower = [2, 3, 2, 3, 2, 3, 1];
const left = { x: 0, rotation: 0 },
  vertical = { x: 0, rotation: 1 };
const cases = [
  ["opening", start(1, true), center],
  [
    "split",
    board([[1], [4, 2, 5], [2, 1, 3, 4, 2], [], [3, 4], [1, 1, 2]], [3, 5]),
    center,
  ],
  [
    "simultaneous",
    board(
      [
        [1, 1],
        [2, 2],
      ],
      [1, 2],
    ),
    left,
  ],
  ["cascade", board([[2], [1, 1], [2]], [1, 2]), { x: 1, rotation: 0 }],
  ["rescue", board([tower], [1, 1]), vertical],
  ["overflow", board([tower], [2, 1]), vertical],
  [
    "first-black",
    board(
      [
        [3, 1, 6],
        [1, 2, 4, 5],
        [2, 5, 9],
        [4, 3, 9],
        [1, 4, 2, 7],
        [6, 2, 3],
      ],
      [9, 1],
      [2, 4],
    ),
    center,
  ],
  ["eclipse", eclipseDemo().game, center],
  ["black-priority", board([[1, 1], [10, 10], [9]], [1, 10], [5, 4]), left],
];
const turns = cases.map(([name, before, aim]) => {
  const result = drop(before, aim);
  return {
    name,
    before,
    aim,
    result,
    link: result.waves.length ? encodeCascade({ before, aim }) : null,
  };
});
const rotations = [];
for (let rotation = 0; rotation < 4; rotation++)
  for (let x = 0; x < 5 + (rotation % 2); x++) {
    const aim = { rotation, x },
      g = turns[1].before;
    rotations.push({
      aim,
      active: active(g, aim),
      landing: landing(g, aim),
      rotated: rotate(aim),
    });
  }
const json = JSON.stringify({ turns, rotations }, null, 2) + "\n";
if (process.argv.includes("--export")) {
  await writeFile("reference/turns.json", json);
} else {
  if (json !== (await readFile("reference/turns.json", "utf8")))
    throw Error("Engine differs from reference/turns.json");
  const dir = ".reference";
  await cp("dist", dir, { recursive: true });
  const html = await readFile("dist/index.html", "utf8");
  let links = "";
  async function page(name, session, extra = "") {
    // Reload resets the test position. Stay on a dedicated localhost port.
    const seed = `<script>if(location.origin!=="http://localhost:4188")throw Error("Use the local reference server");localStorage.setItem("fuse.luminous.v1",JSON.stringify(${JSON.stringify(session)}));</script>`;
    await writeFile(
      dir + "/" + name + ".html",
      html.replace("</head>", seed + extra + "</head>"),
    );
  }
  for (const { name, before, aim, result, link } of turns) {
    const session = { game: before, aim, sound: true, best: 0 };
    if (name === "opening") session.intro = { step: "drop", rotated: false };
    await page(name, session);
    links += `<li><a href="/${name}.html">${name}</a> · +${result.game.score} · ${result.waves.length} ${result.waves.length === 1 ? "wave" : "waves"} ${link ? ` · <a href="/${link}">Replay</a>` : ""}</li>`;
  }
  // A legal full run for the end screen.
  let game = start(42, true),
    stats = initialRecords(game);
  for (let i = 0; !game.over && i < 500; i++) {
    const aim =
      i === 0 ? center : { rotation: game.seed % 4, x: (game.seed >>> 10) % 5 };
    const turn = drop(game, aim);
    stats = recordTurn(stats, game, aim, turn);
    game = turn.game;
  }
  if (!game.over || !stats.highlight) throw Error("Missing end screen");
  await page("recap", {
    game,
    best: game.score,
    aim: center,
    sound: true,
    records: stats,
    run: { stats, previousBest: 0, partial: false },
  });
  await page(
    "card",
    { game: { ...start(1), unlocked: 10 }, aim: center, sound: false, best: 0 },
    await readFile("scripts/card.html", "utf8"),
  );
  await writeFile(
    dir + "/lab.html",
    `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fuse · Reference</title><style>body{background:#12112e;color:#ccc4ed;font:17px/1.65 system-ui;margin:6vh auto;padding:0 6vw;max-width:570px}h1{color:white}a{color:#ffdc99}li{margin:8px 0}</style><h1>Fuse · Reference</h1>Choose a position and press ↓ once. Reload to reset. Each position replaces the test save on this port. Back returns here.<ol>${links}<li><a href="/recap.html">Game over</a></li></ol><a href="/card.html">Social card</a>`,
  );
  const server = await preview({
    build: { outDir: dir },
    preview: { host: "localhost", port: 4188, strictPort: true },
  });
  server.printUrls();
  console.log("Open http://localhost:4188/lab.html");
}
