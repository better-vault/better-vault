export const ease = (value: number) => value * value * (3 - 2 * value);

/** Keep the wingbeat, banking and blink continuous as the brush changes direction. */
export function brushMotion(sprite: SVGSVGElement, blink: SVGImageElement) {
  let last = 0;
  let lastX = 0;
  let lastY = 0;
  let clock = 0;
  let wing = 0;
  let bank = 0;
  let blinkAt = 2;

  return (now: number, x: number, y: number, travelling = false) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    const dx = dt ? (x - lastX) / dt : 0;
    const dy = dt ? (y - lastY) / dt : 0;
    last = now;
    lastX = x;
    lastY = y;
    clock += dt;
    wing += dt * (travelling ? 28 : 13 + Math.min(9, Math.hypot(dx, dy) / 60));
    const cell = Math.floor(wing) % 16;
    sprite.setAttribute("viewBox", `${(cell % 4) * 560} ${Math.floor(cell / 4) * 376} 560 376`);
    const tilt = Math.max(-14, Math.min(14, dx * 0.022 + dy * 0.009));
    bank += (tilt - bank) * Math.min(1, dt * 9);
    if (clock > blinkAt + 0.13) blinkAt = clock + 2 + Math.random() * 2;
    blink.setAttribute("opacity", clock > blinkAt ? "1" : "0");
    return bank;
  };
}
