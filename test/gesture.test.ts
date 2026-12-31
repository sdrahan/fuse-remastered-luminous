import { gesture } from "../src/gesture.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
test("tap tolerates drift and rotates", () => {
  const tap = gesture(75, 200, 40);
  assert.equal(tap.update(79, 192), undefined);
  assert.equal(tap.release(), "rotate");
});
test("slide preserves remainder and suppresses tap", () => {
  const swipe = gesture(75, 200, 40);
  assert.equal(swipe.update(170, 200), 2);
  assert.equal(swipe.update(196, 200), 1);
  assert.equal(swipe.update(145, 200), -1);
  assert.equal(swipe.release(), undefined);
});
test("slide then flick drops only once without rotation", () => {
  const swipe = gesture(75, 200, 40);
  assert.equal(swipe.update(32, 208), -1);
  assert.equal(swipe.update(32, 190), undefined);
  assert.equal(swipe.update(32, 232), "drop");
  assert.equal(swipe.update(32, 300), undefined);
  assert.equal(swipe.release(), undefined);
});

test("an abandoned slide or upward swipe never rotates or drops on recoil", () => {
  const drag = gesture(100, 200, 40);
  assert.equal(drag.update(122, 201), undefined);
  assert.equal(drag.release(), undefined);
  const up = gesture(100, 200, 40);
  up.update(100, 100);
  assert.equal(up.update(100, 203), undefined);
  assert.equal(up.release(), undefined);
});
test("diagonal aiming stays horizontal until a deliberate downward flick", () => {
  const drag = gesture(100, 200, 40);
  assert.equal(drag.update(141, 244), 1);
  assert.equal(drag.update(179, 285), undefined);
  assert.equal(drag.update(183, 360), "drop");
  assert.equal(drag.release(), undefined);
});
test("on narrow boards a short vertical drift does not commit a turn", () => {
  const drag = gesture(80, 100, 24);
  assert.equal(drag.update(80, 127), undefined);
  assert.equal(drag.release(), undefined);
});

test("returning from an upward diagonal slide does not drop the pair", () => {
  const swipe = gesture(100, 200, 40);
  assert.equal(swipe.update(142, 100), 1);
  assert.equal(swipe.update(142, 200), undefined);
  assert.equal(swipe.release(), undefined);
});
