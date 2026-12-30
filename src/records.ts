import { drop, type Game, type Aim, type Wave, type Block } from "./engine.ts";

export type Highlight = {
  before: Game;
  aim: Aim;
  depth: number;
  gain: number;
};
export type Records = {
  highest: number;
  fusions: number;
  eclipses: number;
  bestDrop: number;
  highlight?: Highlight;
};

// Older saves know the current tier but have no turn history. A surviving
// black block also proves the whole spectrum was reached before a reset.
export function initialRecords(game: Game): Records {
  return {
    highest: Math.max(game.unlocked, ...game.blocks.map((b) => b.tier)),
    fusions: 0,
    eclipses: 0,
    bestDrop: 0,
  };
}

// Only live drops call this function. Keep one immutable pre-drop position,
// not a growing history of boards or an animation timeline.
export function recordTurn(
  records: Records,
  before: Game,
  aim: Aim,
  turn: ReturnType<typeof drop>,
): Records {
  const depth = turn.waves.length;
  if (!depth) return records;
  const gain = turn.game.score - before.score;
  const next = { ...records, bestDrop: Math.max(gain, records.bestDrop) };
  for (const wave of turn.waves) {
    for (const { group, result } of wave.merges) {
      next.fusions++;
      next.highest = Math.max(next.highest, result.tier);
      if (group[0].tier === 10) next.eclipses++;
    }
  }
  const old = records.highlight;
  if (!old || depth > old.depth || (depth === old.depth && gain > old.gain)) {
    next.highlight = { before, aim, depth, gain };
  }
  return next;
}

// A legacy mid-game save can tell us its score and colors, but not how
// many groups produced them. Keep that distinction through future saves.
export function initialRun(game: Game, best: number) {
  return {
    stats: initialRecords(game),
    previousBest: best,
    partial: game.score > 0,
  };
}
export type Run = ReturnType<typeof initialRun>;

// Live play climbs one tier at a time. If two groups both create a new
// color, only the first anchor in engine order leads the celebration.
export function discoveries(
  waves: Wave[],
  highest: number,
): (Block | undefined)[] {
  return waves.map((wave) => {
    let leader: Block | undefined;
    for (const { result, group } of wave.merges) {
      if (group[0].tier === 10 || result.tier <= highest) continue;
      highest = result.tier;
      leader = result;
    }
    return leader;
  });
}
