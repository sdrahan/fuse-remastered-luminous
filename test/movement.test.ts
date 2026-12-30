import { test } from "node:test";
import assert from "node:assert/strict";
import { active, rotate, start, landing, center } from "../src/engine.ts";
import { turnArc, fallTime, chainPace } from "../src/movement.ts";

test("each quarter turn keeps centers one cell apart, including the wall kick", () => {
  const game = start(42);
  for (let rotation = 0; rotation < 4; rotation++)
    for (let x = 0; x < 5 + (rotation % 2); x++) {
      const aim = { rotation, x };
      const before = active(game, aim),
        after = active(game, rotate(aim));
      const paths = before.map((b, i) =>
        turnArc(
          b.x - after[i].x,
          after[i].y - b.y,
          (b.x - before[1 - i].x) / 2,
          (before[1 - i].y - b.y) / 2,
        ),
      );
      for (let i = 0; i < 3; i++) {
        const [a, b] = paths.map((path, j) => ({
          x: after[j].x + path[i].x,
          y: after[j].y - path[i].y,
        }));
        assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - 1) < 1e-8);
      }
    }
});
test("landings accelerate with distance and cascades stay bounded", () => {
  assert.equal(fallTime(4), 2 * fallTime(1));
  assert.ok(fallTime(5) < fallTime(6));
  assert.ok(chainPace(4) < chainPace(2));
  assert.equal(chainPace(100), chainPace(6));
  const game = start(42, true);
  const distances = (aim) =>
    landing(game, aim).map(
      (b) => active(game, aim).find((a) => a.id === b.id)!.y - b.y,
    );
  const [left, right] = distances(center);
  assert.ok(fallTime(left) > fallTime(right));
  const [lower, upper] = distances(rotate(center));
  assert.equal(fallTime(lower), fallTime(upper));
});
