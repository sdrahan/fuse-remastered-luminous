import { eclipseDemo } from "../src/eclipse.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { center, drop, start } from "../src/engine.ts";
import { key, openSession, restore } from "../src/session.ts";
import { initialRecords, recordTurn } from "../src/records.ts";

const fresh = () => ({
  game: start(77, true),
  aim: center,
  best: 0,
  sound: true,
});
function memory() {
  const values = new Map<string, string>();
  const store = {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      values.set(k, v);
    },
  };
  return { values, store, open: () => openSession(() => store, fresh) };
}
const legacy = fresh();
const turn = drop(legacy.game, center);
const records = recordTurn(
  initialRecords(legacy.game),
  legacy.game,
  center,
  turn,
);
const played = { ...legacy, game: turn.game, best: 120, records };

test("legacy saves keep the board and infer missing run history", () => {
  const old = restore(JSON.stringify({ ...legacy, game: turn.game }));
  assert.deepEqual(old?.game, turn.game);
  assert.equal(old?.best, 120);
  assert.equal(old?.run?.partial, true);
  assert.equal(old?.records?.highest, 2);
});
test("reject malformed positions before rendering or simulating them", () => {
  const { blocks } = legacy.game;
  for (const invalid of [
    { blocks: null },
    { blocks: [null] },
    { blocks: [blocks[1]] },
    { blocks: [...blocks, blocks[0]] },
    { blocks: [blocks[0], { ...blocks[1], id: 0 }] },
    { blocks: [{ ...blocks[0], x: 6 }] },
    { blocks: [...blocks, { id: 4, x: 2, y: 0, tier: 1 }], serial: 5 },
    { over: true },
    { pair: [1, 11] },
    { next: [0, 1] },
    { seed: -1 },
    { score: 0.1 },
    { unlocked: 0 },
    { serial: 2 },
  ])
    assert.equal(
      restore(
        JSON.stringify({ ...legacy, game: { ...legacy.game, ...invalid } }),
      ),
      undefined,
    );
  for (const raw of [null, "", "{", "[]", "null", "0", "true"])
    assert.equal(restore(raw), undefined);
});
test("repair optional settings and replay metadata without discarding the board", () => {
  const saved = {
    ...played,
    aim: { x: 5, rotation: 0 },
    musicLevel: -1,
    sound: "false",
    intro: { step: "oops" },
    records: {
      ...records,
      highlight: { ...records.highlight, depth: 400, gain: -1 },
    },
  };
  const fixed = restore(JSON.stringify(saved))!;
  assert.deepEqual(fixed.game, turn.game);
  assert.deepEqual(fixed.aim, center);
  assert.equal(fixed.musicLevel, undefined);
  assert.equal(fixed.sound, true);
  assert.equal(fixed.intro, undefined);
  assert.deepEqual(fixed.records, records);
  assert.equal(
    restore(
      JSON.stringify({
        ...saved,
        records: { ...records, highlight: { before: {} } },
      }),
    )?.records?.highlight,
    undefined,
  );
});
test("round-trip whole runs including losses above the rim", () => {
  for (let seed = 0; seed < 100; seed++) {
    let game = start(seed);
    for (let i = 0; i < 500 && !game.over; i++) {
      const rotation = (game.seed >>> 16) % 4;
      const aim = { rotation, x: game.seed % (5 + (rotation % 2)) };
      game = drop(game, aim).game;
      assert.deepEqual(
        restore(JSON.stringify({ ...legacy, game, aim }))?.game,
        game,
      );
    }
    assert.equal(game.over, true);
  }
});
test("recover a damaged primary from the last drop, never resurrect a cleared save", () => {
  const { values, open } = memory();
  const tab = open();
  tab.save(legacy);
  tab.save(played);
  tab.save({ ...played, aim: { x: 4, rotation: 3 } });
  values.set(key, "{");
  const recovered = open();
  assert.equal(recovered.restoredCheckpoint, true);
  assert.deepEqual(recovered.session?.game, played.game);
  assert.deepEqual(recovered.session?.records, records);
  assert.equal(recovered.save(recovered.session!), "saved");
  assert.equal(open().recovered, false);
  values.delete(key);
  assert.equal(open().session, undefined);
});
test("keep readable personal records when no valid board remains", () => {
  const { values, open } = memory();
  values.set(key, JSON.stringify({ ...played, game: null }));
  const fallback = open();
  assert.equal(fallback.recovered, true);
  assert.equal(fallback.restoredCheckpoint, false);
  assert.equal(fallback.session?.best, 120);
  assert.deepEqual(fallback.session?.records, records);
  assert.deepEqual(fallback.session?.game, legacy.game);
});
test("a stale tab cannot overwrite a newer turn or recreate a cleared save", () => {
  const { open, values } = memory();
  const a = open();
  a.save(legacy);
  const b = open();
  a.save(played);
  assert.equal(b.changed(), true);
  assert.equal(b.save(legacy), "changed");
  assert.equal(open().session?.game.score, 120);
  values.clear();
  assert.equal(a.save(played), "changed");
  assert.equal(values.size, 0);
});
test("blocked storage and full quota do not prevent play or later retries", () => {
  const fail = () => {
    throw new Error("blocked");
  };
  assert.equal(openSession(fail, fresh).save(legacy), "unavailable");
  const { store, open } = memory();
  const write = store.setItem;
  const tab = open();
  store.setItem = fail;
  assert.equal(tab.save(legacy), "unavailable");
  store.setItem = (k, v) => (k === key ? write(k, v) : fail());
  assert.equal(tab.save(played), "saved");
  assert.equal(open().session?.best, 120);
});

test("an Eclipse keeps black, a higher queued pair and its four-wave replay", () => {
  const { game, turn } = eclipseDemo();
  const records = recordTurn(initialRecords(game), game, center, turn);
  const restored = restore(
    JSON.stringify({ ...legacy, game: turn.game, records }),
  )!;
  assert.equal(restored.game.unlocked, 1);
  assert.deepEqual(restored.game.pair, [3, 5]);
  assert.equal(restored.game.blocks[0].tier, 10);
  assert.deepEqual(restored.records, records);
  assert.equal(restored.records?.highlight?.depth, 4);
});
