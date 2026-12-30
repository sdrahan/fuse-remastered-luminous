// Feed pointer coordinates relative to the viewport. Keep sub-cell horizontal
// travel between events and allow a downward flick after a sideways slide.
export function gesture(x: number, y: number, step: number) {
  let moved = false,
    finished = false;
  return {
    update(nextX: number, nextY: number) {
      if (finished) return;
      const columns = Math.trunc((nextX - x) / step);
      if (columns) {
        x += columns * step;
        y = nextY;
        moved = true;
        return columns;
      }
      y = Math.min(y, nextY);
      if (nextY - y > step) {
        finished = true;
        return "drop";
      }
    },
    release() {
      if (!finished && !moved) return "rotate";
    },
  };
}
