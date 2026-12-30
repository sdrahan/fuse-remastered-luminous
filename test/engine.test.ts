import { test } from "node:test";
import assert from "node:assert/strict";
import {
  start,
  active,
  move,
  rotate,
  center,
  drop,
  sample,
  weights,
  type Pair,
} from "../src/engine.ts";

function setup(columns: number[][], pair: Pair) {
  const g = start(42);
  g.pair = pair;
  columns.forEach((column, x) =>
    column.forEach((tier, y) => {
      g.blocks.push({ x, y, tier, id: g.serial++ });
      g.unlocked = Math.max(tier, g.unlocked);
    }),
  );
  return g;
}
const left = { x: 0, rotation: 0 };
test("published opening earns 120 and leaves orange in column two", () => {
  const g = start(1, true);
  const { game, landed } = drop(g, center);
  assert.deepEqual(
    landed.map((b) => b.y),
    [0, 1],
  );
  assert.equal(game.score, 120);
  assert.deepEqual(game.blocks, [{ id: 6, x: 1, y: 0, tier: 2 }]);
  assert.deepEqual(game.pair, [2, 1]);
  assert.equal(game.unlocked, 2);
  assert.deepEqual(g, start(1, true));
});
test("right pivot, reverse order, wall kick and bounds", () => {
  const g = setup([], [1, 2]);
  let aim = center;
  for (const expected of [
    [
      [2, 7],
      [3, 7],
    ],
    [
      [3, 7],
      [3, 8],
    ],
    [
      [3, 7],
      [2, 7],
    ],
    [
      [3, 8],
      [3, 7],
    ],
  ]) {
    assert.deepEqual(
      active(g, aim).map((b) => [b.x, b.y]),
      expected,
    );
    aim = rotate(aim);
  }
  assert.deepEqual(aim, center);
  assert.deepEqual(rotate(move(rotate(left), -1)), { x: 0, rotation: 2 });
  assert.equal(move(center, 6).x, 4);
  assert.equal(move(rotate(center), 6).x, 5);
  assert.deepEqual(
    drop(g, { x: 0, rotation: 3 }).game.blocks.map((b) => b.tier),
    [2, 1],
  );
});
test("diagonals do not connect", () => {
  assert.equal(drop(setup([[2], [1, 2]], [1, 1]), left).waves.length, 0);
});
test("lowest row wins over leftmost extent", () => {
  const { waves } = drop(setup([[2], [1]], [1, 1]), left);
  assert.equal(waves[0].merges[0].result.x, 1);
});
test("simultaneous groups share a multiplier", () => {
  const { game, waves } = drop(
    setup(
      [
        [1, 1],
        [2, 2],
      ],
      [1, 2],
    ),
    left,
  );
  assert.equal(waves[0].merges.length, 2);
  assert.equal(game.score, 180);
});
test("gravity feeds a second wave at triple base score", () => {
  const { game, waves } = drop(setup([[1, 2], [1, 1], [2]], [2, 1]), {
    x: 1,
    rotation: 0,
  });
  assert.equal(waves.length, 2);
  assert.equal(game.score, 80 + 4 * 20 * 3);
  assert.equal(game.unlocked, 3);
});
test("overflow loses only after searching through the two extra rows", () => {
  const column = [2, 3, 2, 3, 2, 3, 1];
  const vertical = { x: 0, rotation: 1 };
  assert.equal(drop(setup([column], [1, 1]), vertical).game.over, false);
  assert.equal(drop(setup([column], [2, 1]), vertical).game.over, true);
});
test("black takes precedence, scores every tier, leaves one black and resets generator", () => {
  const g = setup([[1, 1], [10, 10], [9]], [1, 10]);
  g.next = [5, 4];
  const { game } = drop(g, left);
  assert.deepEqual(game.blocks, [{ id: 7, x: 1, y: 0, tier: 10 }]);
  assert.equal(game.score, (30 + 7500 + 300) * 2);
  assert.equal(game.unlocked, 1);
  assert.deepEqual(game.pair, [5, 4]);
  assert.deepEqual(game.next, [1, 1]);
});
test("every weighted ticket for every unlocked prefix", () => {
  for (let n = 1; n <= 10; n++) {
    const tickets = weights.slice(0, n).flatMap((w, i) => Array(w).fill(i + 1));
    tickets.forEach((tier, i) =>
      assert.equal(sample(n, (i + 0.5) / tickets.length), tier),
    );
  }
});

import { eclipseDemo } from "../src/eclipse.ts";
test("the eclipse preview reaches the black clear by ordinary play", () => {
  const { game, turn } = eclipseDemo();
  assert.deepEqual(
    turn.waves.map((w) => w.merges.map((m) => m.group[0].tier)),
    [[7], [8], [9], [10]],
  );
  assert.equal(turn.game.blocks.length, 1);
  assert.equal(turn.game.unlocked, 1);
  assert.equal(game.score, 0);
});
