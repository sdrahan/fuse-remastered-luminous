import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeCascade, decodeCascade } from "../src/cascade.ts";
import { center, drop, start, type Block } from "../src/engine.ts";
import { eclipseDemo } from "../src/eclipse.ts";

const eclipse =
  "#cascade=1.7135a2015a56247a31563927421964606883000700000700026";
test("version one Eclipse remains playable without sender history", () => {
  const { game, turn } = eclipseDemo();
  const clip = decodeCascade(eclipse)!;
  assert.equal(clip.depth, 4);
  assert.equal(clip.gain, 46740);
  assert.deepEqual(
    drop(clip.before, clip.aim).waves.map((w) => w.score),
    turn.waves.map((w) => w.score),
  );
  game.score = 99999;
  game.seed = 837283;
  game.serial += 100;
  game.blocks.reverse();
  assert.equal(encodeCascade({ before: game, aim: center }), eclipse);
  assert.equal(clip.before.score, 0);
});

test("reject truncated, oversized, damaged and unknown fragments", () => {
  for (const bad of [
    "",
    eclipse.slice(0, -1),
    eclipse + "a".repeat(1e5),
    eclipse.replace("713", "813"),
    eclipse.replace("1.", "2."),
    eclipse.replace("713", "%13"),
  ])
    assert.equal(decodeCascade(bad), undefined);
});

test("valid check digits cannot authorize bad placements, floating blocks or idle boards", () => {
  const before = start(1, true);
  const read = () => decodeCascade(encodeCascade({ before, aim: center }));
  assert.ok(read());
  assert.equal(
    decodeCascade(encodeCascade({ before, aim: { x: 5, rotation: 0 } })),
    undefined,
  );
  before.blocks[1].y = 2;
  assert.equal(read(), undefined);
  before.blocks[1].y = 1;
  before.blocks.push({ x: 1, y: 2, tier: 1, id: 4 });
  assert.equal(read(), undefined);
  before.blocks = [];
  assert.equal(read(), undefined);
});

test("scoring drops replay with identical waves, gravity, colors and points", () => {
  const cells = (blocks: Block[]) =>
    blocks.map((b) => [b.x, b.y, b.tier]).sort();
  let count = 0;
  for (let seed = 1; seed <= 25; seed++) {
    let before = start(seed, seed === 1);
    for (let i = 0; i < 80 && !before.over; i++) {
      const rotation = (i + seed) % 4;
      const aim = { rotation, x: (i * 7 + seed * 3) % (5 + (rotation % 2)) };
      const turn = drop(before, aim);
      if (turn.waves.length) {
        const clip = decodeCascade(encodeCascade({ before, aim }))!;
        assert.deepEqual(clip.aim, aim);
        assert.deepEqual(clip.before.next, before.next);
        assert.equal(clip.gain, turn.game.score - before.score);
        const replay = drop(clip.before, clip.aim);
        assert.equal(replay.game.over, turn.game.over);
        assert.equal(replay.waves.length, turn.waves.length);
        for (const [index, wave] of turn.waves.entries()) {
          const other = replay.waves[index];
          assert.equal(other.score, wave.score - before.score);
          assert.equal(other.unlocked, wave.unlocked);
          assert.deepEqual(cells(other.settled), cells(wave.settled));
        }
        count++;
      }
      before = turn.game;
    }
  }
  assert.ok(count > 100);
});
