import { start, center, drop } from "./engine.ts";

// A legal demonstration turn. Two indigos meet a third in overflow. The resulting moon joins two more, then
// the newly created pink star completes a trio just above two black blocks.
export function eclipseDemo() {
  const game = start(24);
  const columns = [
    [1, 4, 6, 2],
    [5, 7, 3, 1, 6],
    [10, 10, 9, 9, 8, 7, 7],
    [5, 3, 2, 6, 8],
    [6, 1, 7, 4, 3],
    [2, 5, 4, 6],
  ];
  columns.forEach((column, x) =>
    column.forEach((tier, y) =>
      game.blocks.push({ x, y, tier, id: game.serial++ }),
    ),
  );
  game.pair = [7, 1];
  game.next = [3, 5];
  game.unlocked = 10;
  return { game, turn: drop(game, center) };
}
