// A falling tile accelerates from rest. Equal distances keep vertical
// pairs together and split landings arrive at different times.
export const fallTime = (cells: number, depth = 0) =>
  Math.round(132 * Math.sqrt(Math.max(0, cells)) * chainPace(depth));

export const chainPace = (depth: number) =>
  1 - Math.min(5, Math.max(0, depth - 1)) * 0.045;

// The two pieces turn around their moving midpoint. Interpolate the
// center separately so a wall kick shifts the pair without crossing it.
export function turnArc(
  dx: number,
  dy: number,
  fromSide: number,
  fromHeight: number,
) {
  const frames = [];
  for (let i = 1; i < 4; i++) {
    const t = i / 4,
      angle = (t * Math.PI) / 2;
    const x = fromSide * Math.cos(angle) + fromHeight * Math.sin(angle);
    const y = fromHeight * Math.cos(angle) - fromSide * Math.sin(angle);
    frames.push({
      x: dx * (1 - t) + x - (fromSide * (1 - t) + fromHeight * t),
      y: dy * (1 - t) + y - (fromHeight * (1 - t) - fromSide * t),
      scale: 1 - 0.23 * Math.sin(angle * 2),
    });
  }
  return frames;
}
