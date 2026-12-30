import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { start, active, drop } from "../src/engine.ts";

// Optional differential check against the unmodified Cocos model, without its UI.
test(
  "original GameBoard and ScoreCalculator agree across 200 runs",
  { skip: !process.env.FUSE_SOURCE },
  () => {
    const context = { lowfat: {} };
    runInNewContext(
      readFileSync(process.env.FUSE_SOURCE + "/src/gamefield.js", "utf8"),
      context,
    );
    const { GameBoard, ScoreCalculator } = context.lowfat;
    let seed = 341,
      turns = 0;
    function random(n) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((seed * n) / 2 ** 32);
    }
    for (let i = 1; i <= 200; i++) {
      let game = start(i, i % 2 === 0);
      while (!game.over) {
        const rotation = random(4),
          aim = { rotation, x: random(5 + (rotation % 2)) };
        let unlocked = game.unlocked,
          depth = 0;
        const score = ScoreCalculator();
        const board = GameBoard(
          6,
          7,
          10,
          () => {},
          (merges) => {
            score.processChains(merges, ++depth);
            if (merges[0].chain[0].value === 10) unlocked = 1;
            board.applyGravity();
          },
          () => unlocked,
          (value) => (unlocked = value),
          () => board.searchForMatches(),
        );
        game.blocks.forEach((b) => board.addBlockAt(b.x, b.y, b.tier));
        const pair = active(game, aim).map((b) =>
          board.addBlockAt(b.x, b.y, b.tier),
        );
        for (const b of pair.sort((a, b) => a.y - b.y))
          b.y = board.getColHeightIgnoringBlock(b.x, b);
        board.searchForMatches();
        const turn = drop(game, aim);
        assert.equal(turn.game.score, game.score + score.getResultingScore());
        assert.equal(turn.waves.length, depth);
        game = turn.game;
        assert.equal(game.unlocked, unlocked);
        assert.equal(game.over, board.getIsLost());
        const dump = Array(42).fill(0);
        for (const b of game.blocks) if (b.y < 7) dump[b.x + b.y * 6] = b.tier;
        assert.deepEqual(dump, [...board.getDump()]);
        turns++;
      }
    }
    console.log(turns, "turns compared");
  },
);
