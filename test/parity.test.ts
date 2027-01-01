import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { active, drop, landing, rotate } from "../src/engine.ts";
import { decodeCascade, encodeCascade } from "../src/cascade.ts";
import { initialRun, recordTurn } from "../src/records.ts";
import { restore } from "../src/session.ts";
const { turns, rotations } = JSON.parse(
  readFileSync(new URL("../reference/turns.json", import.meta.url), "utf8"),
);
test("every mobile reference position loads and reproduces all turn phases", () => {
  assert.equal(turns.length, 9);
  for (const { name, before, aim, result, link } of turns) {
    assert.deepEqual(
      restore(JSON.stringify({ game: before, aim }))?.game,
      before,
      name,
    );
    assert.deepEqual(drop(before, aim), result, name);
    if (result.waves.length) {
      assert.equal(encodeCascade({ before, aim }), link, name);
      const replay = decodeCascade(link);
      assert.equal(replay?.depth, result.waves.length, name);
      assert.equal(replay?.gain, result.game.score - before.score, name);
    }
  }
});
test("all 22 mobile rotation and landing fixtures match the split board", () => {
  const before = turns.find((t) => t.name === "split").before;
  assert.equal(rotations.length, 22);
  for (const item of rotations) {
    assert.deepEqual(active(before, item.aim), item.active);
    assert.deepEqual(landing(before, item.aim), item.landing);
    assert.deepEqual(rotate(item.aim), item.rotated);
  }
});

test("the run shares two waves worth 300 over one worth 1,800 in either order", () => {
  const longer = turns.find((t) => t.name === "cascade");
  const richer = turns.find((t) => t.name === "first-black");
  for (const order of [
    [longer, richer],
    [richer, longer],
  ]) {
    const run = initialRun(order[0].before, 0);
    for (const { before, aim, result } of order) {
      run.stats = recordTurn(run.stats, before, aim, result);
    }
    assert.equal(run.stats.bestDrop, 1800);
    assert.equal(encodeCascade(run.stats.highlight!), longer.link);
  }
});
