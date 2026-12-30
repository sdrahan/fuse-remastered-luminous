import { test } from "node:test";
import assert from "node:assert/strict";
import { start, drop, center, landing } from "../src/engine.ts";
import { eclipseDemo } from "../src/eclipse.ts";
import {
  hintFor,
  afterDrop,
  afterRotation,
  type Introduction,
} from "../src/intro.ts";
const opening: Introduction = { step: "drop", rotated: false };

test("all 22 opening placements fuse four or six coral tiles clear of the hints", () => {
  const game = start(42, true);
  for (let rotation = 0; rotation < 4; rotation++) {
    for (let x = 0; x < 5 + (rotation % 2); x++) {
      const aim = { rotation, x };
      const { waves, game: next } = drop(game, aim);
      assert.equal(waves.length, 1);
      assert.equal(waves[0].merges.length, 1);
      const { group, result } = waves[0].merges[0];
      assert.ok(group.length === 4 || group.length === 6);
      assert.equal(result.tier, 2);
      assert.equal(next.score, group.length * 20);
      assert.ok(landing(game, aim).every((b) => b.y < 4));
      const intro = afterDrop(
        rotation ? afterRotation(opening) : opening,
        waves,
      );
      if (rotation) assert.equal(hintFor(intro, "keyboard"), undefined);
      else {
        assert.equal(hintFor(intro, "mouse").count, group.length);
        for (let col = 0; col < 5; col++)
          assert.ok(
            landing(next, { x: col, rotation: 0 }).every((b) => b.y < 4),
          );
      }
    }
  }
});
test("guidance follows input and disappears on rotation or the next drop", () => {
  assert.match(hintFor(opening, "touch").action, /swipe down/);
  assert.match(hintFor(opening, "mouse").action, /Click/);
  assert.match(hintFor(opening, "keyboard").action, /↓/);
  const turn = drop(start(42, true), center);
  const second = JSON.parse(JSON.stringify(afterDrop(opening, turn.waves)));
  assert.match(hintFor(second, "touch").action, /Tap/);
  assert.match(hintFor(second, "keyboard").action, /↑/);
  assert.equal(hintFor(afterRotation(second), "keyboard"), undefined);
  assert.equal(
    hintFor(afterDrop(second, drop(turn.game, center).waves), "mouse"),
    undefined,
  );
});
test("ordinary drops keep the first cascade pending, completed and legacy saves stay silent", () => {
  const waiting = afterDrop({ step: "cascade" }, []);
  assert.deepEqual(waiting, { step: "cascade" });
  assert.equal(afterDrop(waiting, eclipseDemo().turn.waves), undefined);
  assert.equal(
    afterDrop(undefined, drop(start(1, true), center).waves),
    undefined,
  );
  assert.equal(afterRotation(undefined), undefined);
});
