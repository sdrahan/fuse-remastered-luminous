import { test } from "node:test";
import assert from "node:assert/strict";
import { center, drop, start, rotate } from "../src/engine.ts";
import {
  discoveries,
  initialRecords,
  initialRun,
  recordTurn,
} from "../src/records.ts";
import { eclipseDemo } from "../src/eclipse.ts";

test("older runs retain known progress without inventing play history", () => {
  const game = start(42);
  game.unlocked = 5;
  game.score = 3230;
  assert.deepEqual(initialRecords(game), {
    highest: 5,
    fusions: 0,
    eclipses: 0,
    bestDrop: 0,
  });
  const { turn } = eclipseDemo();
  assert.equal(initialRecords(turn.game).highest, 10);
});
test("non-scoring moves and replays leave records alone", () => {
  const game = start(42);
  const initial = initialRecords(game);
  assert.equal(recordTurn(initial, game, center, drop(game, center)), initial);
  const before = start(42, true);
  const aim = rotate(center);
  const turn = drop(before, aim);
  const records = recordTurn(initial, before, aim, turn);
  const saved = JSON.stringify(records);
  const clip = JSON.parse(saved).highlight;
  assert.deepEqual(drop(clip.before, clip.aim), turn);
  assert.equal(JSON.stringify(records), saved);
  assert.equal(records.fusions, 1);
  assert.equal(records.highest, 2);
});
test("simultaneous groups are two fusions in one wave, with points relative to the starting score", () => {
  const game = start(42);
  game.blocks = [1, 1, 2, 2].map((tier, id) => ({
    tier,
    id,
    x: 2 + Math.floor(id / 2),
    y: id % 2,
  }));
  game.serial = 4;
  game.score = 2000;
  game.pair = [1, 2];
  game.unlocked = 2;
  const result = recordTurn(
    initialRecords(game),
    game,
    center,
    drop(game, center),
  );
  assert.equal(result.fusions, 2);
  assert.equal(result.bestDrop, 180);
  assert.equal(result.highlight?.depth, 1);
  assert.equal(result.highlight?.gain, 180);
});
test("a higher-scoring tie wins, then a deeper chain takes priority even after a restart", () => {
  const before = start(1, true);
  const aim = rotate(center);
  const a = recordTurn(initialRecords(before), before, aim, drop(before, aim));
  const b = recordTurn(a, before, center, drop(before, center));
  assert.equal(b.highlight?.gain, 120);
  assert.equal(b.highlight?.aim, center);
  const { game, turn } = eclipseDemo();
  const c = recordTurn(b, game, center, turn);
  assert.equal(c.eclipses, 1);
  assert.equal(c.highest, 10);
  assert.equal(c.highlight?.depth, 4);
  assert.equal(c.fusions, 6);
  const d = recordTurn(c, before, center, drop(before, center));
  assert.equal(d.highlight, c.highlight);
  assert.equal(d.highest, 10);
  assert.equal(d.bestDrop, turn.game.score);
});

test("a lucrative single wave can set best drop without replacing a longer replay", () => {
  const { game, turn } = eclipseDemo();
  const previous = recordTurn(initialRecords(game), game, center, turn);
  const single = start(10);
  single.unlocked = 10;
  single.pair = [10, 1];
  for (let x = 0; x < 6; x++) {
    const height = x === 2 ? 2 : 6;
    for (let y = 0; y < height; y++)
      single.blocks.push({
        x,
        y,
        id: single.serial++,
        tier: x === 2 ? 10 : (x + y) % 2 ? 9 : 10,
      });
  }
  const dropResult = drop(single, center);
  assert.equal(dropResult.waves.length, 1);
  const next = recordTurn(previous, single, center, dropResult);
  assert.ok(next.bestDrop > previous.bestDrop);
  assert.equal(next.highlight, previous.highlight);
});

test("a run keeps its own replay and starting best across reloads", () => {
  const { game, turn } = eclipseDemo();
  const lifetime = recordTurn(initialRecords(game), game, center, turn);
  const before = start(42, true);
  const run = initialRun(before, turn.game.score);
  const first = drop(before, center);
  run.stats = recordTurn(run.stats, before, center, first);
  const saved = JSON.parse(JSON.stringify(run));
  assert.equal(saved.previousBest, turn.game.score);
  assert.equal(saved.partial, false);
  assert.equal(saved.stats.highlight.depth, 1);
  assert.equal(saved.stats.fusions, 1);
  assert.deepEqual(
    drop(saved.stats.highlight.before, saved.stats.highlight.aim),
    first,
  );
  assert.equal(recordTurn(lifetime, before, center, first).highlight?.depth, 4);
  const next = initialRun(start(43), saved.previousBest);
  assert.equal(next.stats.highlight, undefined);
  assert.equal(next.stats.fusions, 0);
  assert.equal(next.stats.highest, 1);
});

test("legacy scored games mark the recap incomplete and never borrow a lifetime replay", () => {
  const game = drop(start(42, true), center).game;
  const run = initialRun(game, game.score);
  assert.equal(run.partial, true);
  assert.equal(run.stats.highest, 2);
  assert.equal(run.stats.highlight, undefined);
  assert.equal(run.previousBest, game.score);
});

test("first discoveries belong to a live turn and survive reload and restart", () => {
  const before = start(8, true);
  const turn = drop(before, center);
  const initial = initialRecords(before);
  const first = discoveries(turn.waves, initial.highest);
  assert.equal(first[0], turn.waves[0].merges[0].result);
  assert.equal(first[0]?.tier, 2);
  const saved = JSON.parse(
    JSON.stringify(recordTurn(initial, before, center, turn)),
  );
  const next = start(41);
  next.blocks = [{ id: next.serial++, x: 2, y: 0, tier: 1 }];
  const again = drop(next, center);
  assert.equal(again.game.unlocked, 2);
  assert.deepEqual(discoveries(again.waves, saved.highest), [undefined]);
  assert.equal(initial.highest, 1);
});

test("simultaneous births have only one leading tile", () => {
  const game = start(42);
  game.unlocked = 3;
  game.pair = [3, 3];
  // Separate the two columns with different base heights.
  game.blocks = [
    { x: 2, y: 0, tier: 3, id: 0 },
    { x: 2, y: 1, tier: 3, id: 1 },
    ...[2, 1, 2, 3, 3].map((tier, y) => ({ x: 3, y, tier, id: y + 2 })),
  ];
  game.serial = 7;
  const { waves } = drop(game, center);
  assert.equal(waves[0].merges.length, 2);
  assert.equal(discoveries(waves, 3)[0], waves[0].merges[0].result);
});

test("the first Black comes from Pink and a later Eclipse cannot rediscover it", () => {
  const game = start(42);
  game.unlocked = 9;
  game.pair = [9, 1];
  game.blocks = [0, 1].map((y) => ({ x: 2, y, tier: 9, id: game.serial++ }));
  const before = initialRecords(game);
  const turn = drop(game, center);
  const first = discoveries(turn.waves, before.highest);
  assert.equal(first[0]?.tier, 10);
  const saved = recordTurn(before, game, center, turn);
  assert.equal(saved.highest, 10);
  assert.equal(saved.eclipses, 0);
  const eclipse = eclipseDemo().turn;
  assert.deepEqual(discoveries(eclipse.waves, saved.highest), [
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
  assert.deepEqual(
    discoveries(eclipse.waves, 7).map((b) => b?.tier),
    [8, 9, 10, undefined],
  );
  assert.deepEqual(discoveries([eclipse.waves.at(-1)!], 9), [undefined]);
});
