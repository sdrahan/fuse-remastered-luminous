import { drop, matches, type Game } from "./engine.ts";
import type { Highlight } from "./records.ts";

export const cascadePrefix = "#cascade=";
// V1: two pairs, unlocked tier, column, rotation, then 42 cells from
// bottom left in row order. One hex digit per value, zero for empty.
export function encodeCascade({
  before,
  aim,
}: Pick<Highlight, "before" | "aim">) {
  const cells = Array<number>(42).fill(0);
  for (const b of before.blocks) cells[6 * b.y + b.x] = b.tier;
  const body = [
    ...before.pair,
    ...before.next,
    before.unlocked,
    aim.x,
    aim.rotation,
    ...cells,
  ]
    .map((n) => n.toString(16))
    .join("");
  return cascadePrefix + "1." + body + check(body);
}

// Catch typing errors. Shared replays are never proof of a record.
function check(body: string) {
  let sum = 0;
  for (const digit of body) sum = (sum * 31 + parseInt(digit, 16)) % 251;
  return sum.toString(16).padStart(2, "0");
}

export function decodeCascade(hash: string): Highlight | undefined {
  const prefix = cascadePrefix + "1.";
  if (hash.length !== prefix.length + 51 || !hash.startsWith(prefix)) return;
  const body = hash.slice(prefix.length, -2);
  if (
    !/^[1-9a]{5}[0-5][0-3][0-9a]{42}$/.test(body) ||
    check(body) !== hash.slice(-2)
  )
    return;
  const [a, b, c, d, unlocked, x, rotation, ...cells] = Array.from(body, (n) =>
    parseInt(n, 16),
  );
  if (x === 5 && rotation % 2 === 0) return;
  const before: Game = {
    pair: [a, b],
    next: [c, d],
    unlocked,
    blocks: [],
    serial: 0,
    score: 0,
    seed: 1,
    over: false,
  };
  for (const [i, tier] of cells.entries()) {
    if (!tier) continue;
    if (i >= 6 && !cells[i - 6]) return;
    before.blocks.push({
      x: i % 6,
      y: Math.floor(i / 6),
      tier,
      id: before.serial++,
    });
  }
  // The board must be settled. The queued pair and surviving black block
  // can exceed the unlocked tier after an eclipse.
  if (matches(before.blocks).length) return;
  const aim = { x, rotation };
  const turn = drop(before, aim);
  if (!turn.waves.length) return;
  return { before, aim, depth: turn.waves.length, gain: turn.game.score };
}
