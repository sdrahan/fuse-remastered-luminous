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
