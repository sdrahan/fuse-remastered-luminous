export type Block = { x: number; y: number; tier: number; id: number };
export type Pair = [number, number];
export type Game = {
  blocks: Block[];
  pair: Pair;
  next: Pair;
  unlocked: number;
  score: number;
  seed: number;
  serial: number;
  over: boolean;
};
export type Aim = { x: number; rotation: number };
export const center: Aim = { x: 2, rotation: 0 };
export const weights = [65, 55, 34, 21, 13, 8, 5, 3, 2, 1];
export const points = [10, 20, 30, 40, 50, 60, 70, 80, 300, 2500];

export function sample(max: number, unit: number) {
  let ticket = Math.floor(unit * weights.slice(0, max).reduce((a, b) => a + b));
  for (let i = 0; i < max; i++) {
    ticket -= weights[i];
    if (ticket < 0) return i + 1;
  }
  throw new RangeError("Invalid sample");
}
function draw(game: Game) {
  game.seed = (Math.imul(game.seed, 1664525) + 1013904223) >>> 0;
  return sample(game.unlocked, game.seed / 2 ** 32);
}
export function start(seed: number, tutorial = false): Game {
  const blocks = tutorial
    ? [
        [1, 0],
        [1, 1],
        [3, 0],
        [4, 0],
      ].map(([x, y], id) => ({ x, y, id, tier: 1 }))
    : [];
  const game: Game = {
    blocks,
    seed,
    serial: blocks.length,
    pair: [1, 1],
    next: [1, 1],
    unlocked: 1,
    score: 0,
    over: false,
  };
  if (tutorial) game.next = [2, 1];
  else {
    game.pair = [draw(game), draw(game)];
    game.next = [draw(game), draw(game)];
  }
  return game;
}
export function move(aim: Aim, x: number) {
  return { ...aim, x: Math.max(0, Math.min(4 + (aim.rotation % 2), x)) };
}
export function rotate({ x, rotation }: Aim) {
  return {
    rotation: (rotation + 1) % 4,
    x: rotation % 2 ? Math.max(0, x - 1) : x + 1,
  };
}
// Identity order stays constant as the pair turns, including the left wall kick.
export function active(game: Game, { x, rotation: r }: Aim): Block[] {
  return game.pair.map((tier, i) => {
    const second = (i + (r >> 1)) % 2;
    return {
      id: game.serial + i,
      tier,
      x: x + (r % 2 ? 0 : second),
      y: 7 + (r % 2 ? second : 0),
    };
  });
}
function settle(blocks: Block[]) {
  const heights = Array(6).fill(0);
  return [...blocks]
    .sort((a, b) => a.y - b.y)
    .map((b) => ({ ...b, y: heights[b.x]++ }));
}
export function landing(game: Game, aim: Aim) {
  return settle([...game.blocks, ...active(game, aim)]).filter(
    (b) => b.id >= game.serial,
  );
}

export function matches(blocks: Block[]) {
  const remaining = new Map(blocks.map((b) => [b.y * 6 + b.x, b]));
  const groups: Block[][] = [];
  // Only visible cells start a search. Connected overflow cells participate.
  for (let i = 0; i < 42; i++) {
    const root = remaining.get(i);
    if (!root) continue;
    const group = [root];
    remaining.delete(i);
    for (const { x, y } of group) {
      for (const [a, b] of [
        [x + 1, y],
        [x, y + 1],
        [x - 1, y],
        [x, y - 1],
      ]) {
        if (a < 0 || a >= 6) continue;
        const key = b * 6 + a,
          neighbor = remaining.get(key);
        if (neighbor?.tier === root.tier) {
          remaining.delete(key);
          group.push(neighbor);
        }
      }
    }
    if (group.length >= 3) {
      if (root.tier === 10)
        return [[root, ...blocks.filter((b) => b !== root)]];
      groups.push(group);
    }
  }
  return groups;
}
export type Wave = {
  merges: { group: Block[]; result: Block; gain: number }[];
  settled: Block[];
  score: number;
  unlocked: number;
};
export function drop(input: Game, aim: Aim) {
  if (input.over) throw new Error("Game over");
  const landed = landing(input, aim);
  const game = {
    ...input,
    blocks: [...input.blocks, ...landed],
    serial: input.serial + 2,
  };
  const waves: Wave[] = [];
  while (true) {
    const groups = matches(game.blocks);
    if (!groups.length) break;
    const removed = new Set(groups.flat());
    const merges = groups.map((group) => {
      const root = group[0],
        tier = Math.min(10, root.tier + 1);
      const result = { ...root, tier, id: game.serial++ };
      game.unlocked = root.tier === 10 ? 1 : Math.max(game.unlocked, tier);
      // ScoreCalculator.processChains increments the scene's one-based depth again.
      const gain =
        group.reduce((sum, b) => sum + points[b.tier - 1], 0) *
        (waves.length + 2);
      game.score += gain;
      return { group, result, gain };
    });
    game.blocks = settle([
      ...game.blocks.filter((b) => !removed.has(b)),
      ...merges.map((m) => m.result),
    ]);
    waves.push({
      merges,
      settled: game.blocks,
      score: game.score,
      unlocked: game.unlocked,
    });
  }
  game.over = game.blocks.some((b) => b.y >= 7);
  if (!game.over) {
    game.pair = input.next;
    game.next = [draw(game), draw(game)];
  }
  return { game, landed, waves };
}
