// A tap stays near its starting point. Sliding can turn into a deliberate
// downward flick, but a diagonal adjustment should not also drop the pair.
export function gesture(x: number, y: number, step: number) {
  const startX = x,
    startY = y;
  const slop = Math.min(12, step * 0.3);
  const threshold = Math.max(32, step);
  let tap = true,
    done = false,
    anchorX = x;
  return {
    update(nextX: number, nextY: number) {
      if (done) return;
      if (Math.hypot(nextX - startX, nextY - startY) > slop) tap = false;
      y = Math.min(y, Math.max(startY - slop, nextY));
      const down = nextY - y;
      if (down > threshold && down > Math.abs(nextX - anchorX) * 1.45) {
        done = true;
        return "drop";
      }
      const columns = Math.trunc((nextX - x) / step);
      if (columns) {
        x += columns * step;
        anchorX = nextX;
        y = Math.max(startY - slop, nextY);
        return columns;
      }
    },
    release() {
      if (!done && tap) return "rotate";
    },
  };
}
