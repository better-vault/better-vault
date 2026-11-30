import { useCallback, useEffect, useRef } from "react";

const COLUMNS = 40;
const ROWS = 25;
const DURATION = 1150;

/** When each cell of the grid fills: scattered, and later the further it is from the button. */
function delays(): number[] {
  return Array.from({ length: COLUMNS * ROWS }, (_, at) => {
    const x = at % COLUMNS;
    const y = Math.floor(at / COLUMNS);
    const distance = Math.hypot(x - COLUMNS * 0.9, y - ROWS * 0.88) / Math.hypot(COLUMNS, ROWS);
    return Math.random() * 0.55 + distance * 0.45;
  });
}

/**
 * Changes one pixel scene for the next: cells of the night fill the canvas,
 * the scene changes behind them, and they clear. Under reduced motion the
 * scene changes at once.
 */
export function usePixelWipe() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const wipe = useCallback((change: () => void) => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      change();
      return;
    }
    cancelAnimationFrame(frame.current);
    context.fillStyle = getComputedStyle(element).color;
    const at = delays();
    const start = performance.now();
    let changed = false;
    const draw = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION);
      const filled = Math.min(1, progress * 2.1);
      const cleared = Math.max(0, progress * 2.1 - 1.1);
      context.clearRect(0, 0, COLUMNS, ROWS);
      at.forEach((delay, cell) => {
        if (delay < filled && delay >= cleared)
          context.fillRect(cell % COLUMNS, Math.floor(cell / COLUMNS), 1, 1);
      });
      if (progress > 0.5 && !changed) {
        changed = true;
        change();
      }
      if (progress < 1) frame.current = requestAnimationFrame(draw);
      else context.clearRect(0, 0, COLUMNS, ROWS);
    };
    frame.current = requestAnimationFrame(draw);
  }, []);

  return { canvas, wipe, width: COLUMNS, height: ROWS };
}
