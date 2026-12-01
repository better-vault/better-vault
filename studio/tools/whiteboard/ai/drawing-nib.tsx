import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { brushMotion, ease } from "../brush-motion";
import type { Point } from "../geometry";
import { NibBrush } from "../nib-brush";

export interface BrushPose {
  at: Point;
  travelling: boolean;
  finished: boolean;
}

const star = "M0 -5Q0.8 -0.8 5 0Q0.8 0.8 0 5Q-0.8 0.8 -5 0Q-0.8 -0.8 0 -5Z";
const dustColors = ["var(--bird)", "var(--bird-cyan)", "var(--night-line)", "var(--ice)"];
const particles = Array.from({ length: 48 }, (_, i) => ({
  angle: i * 2.39996,
  radius: 0.26 + ((i * 17) % 43) / 61,
  delay: (i % 17) * 0.034,
  color: dustColors[i % dustColors.length],
}));

/** The brush tracks the pen in screen space, then Nib loops and scatters into stars. */
export function DrawingNib({ pose }: { pose: BrushPose }) {
  const root = useRef<SVGSVGElement>(null);
  const bird = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const sprite = useRef<SVGSVGElement>(null);
  const blink = useRef<SVGImageElement>(null);
  const dust = useRef<SVGGElement>(null);
  const mask = useRef<SVGFEColorMatrixElement>(null);
  const maskId = useId();
  const live = useRef(pose);

  useLayoutEffect(() => {
    live.current = pose;
  }, [pose]);

  useEffect(() => {
    if (
      !root.current ||
      !bird.current ||
      !body.current ||
      !sprite.current ||
      !blink.current ||
      !dust.current ||
      !mask.current
    )
      return;
    const scene = root.current;
    const nib = bird.current;
    const feathers = body.current;
    const stars = Array.from(dust.current.children);
    const threshold = mask.current;
    const move = brushMotion(sprite.current, blink.current);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let finale: { start: number; at: Point; scale: number } | undefined;

    const draw = (now: number) => {
      const { at, travelling, finished } = live.current;
      const scale = Math.min(0.86, scene.clientWidth / 785);
      if (finished) finale ??= { start: now, at, scale };
      const [x, y] = finale?.at ?? at;
      const bank = move(now, x, y, travelling);
      const size = finale?.scale ?? scale;
      const elapsed = finale ? (now - finale.start) / 1000 : 0;
      const loop = ease(Math.min(1, elapsed / 0.95)) * Math.PI * 2;
      const loopX = Math.sin(loop) * 86 * size;
      const loopY = (Math.cos(loop) - 1) * 63 * size;
      nib.setAttribute("opacity", elapsed >= 1.8 ? "0" : "1");
      nib.setAttribute(
        "transform",
        `translate(${x + loopX} ${y + loopY}) scale(${size}) rotate(${bank + (loop * 180) / Math.PI} ${finished ? "140 -85" : "0 0"})`,
      );

      if (elapsed >= 0.82) {
        feathers.setAttribute("filter", `url(#${maskId})`);
        const fade = Math.min(1, (elapsed - 0.82) / 0.98);
        threshold.setAttribute("values", `0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 16 0 0 0 ${2 - 18 * fade}`);
        particles.forEach(({ angle, radius, delay }, i) => {
          const progress = (elapsed - 0.82 - delay) / 1.03;
          if (progress <= 0 || progress >= 1) {
            stars[i].setAttribute("opacity", "0");
            return;
          }
          const spread = radius * (108 + progress * 115) * size;
          const sx = x + 140 * size + Math.cos(angle) * spread;
          const sy = y - (84 + progress * 68) * size + Math.sin(angle) * spread * 0.6;
          stars[i].setAttribute(
            "transform",
            `translate(${sx} ${sy}) rotate(${progress * 150}) scale(${Math.sin(progress * Math.PI) * size * (0.6 + radius)})`,
          );
          stars[i].setAttribute("opacity", String(Math.min(1, (1 - progress) * 2)));
        });
      }
      if (elapsed < 2.5) frame = requestAnimationFrame(draw);
    };

    const syncMotion = () => {
      cancelAnimationFrame(frame);
      if (!motion.matches) frame = requestAnimationFrame(draw);
    };
    syncMotion();
    motion.addEventListener("change", syncMotion);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", syncMotion);
    };
  }, [maskId]);

  return (
    <svg
      ref={root}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 size-full motion-reduce:hidden"
    >
      <defs>
        <filter id={maskId} x="-12" y="-220" width="360" height="258" filterUnits="userSpaceOnUse">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves="3"
            seed="7"
            result="noise"
          />
          <feColorMatrix ref={mask} in="noise" type="matrix" result="alpha" />
          <feComposite in="SourceGraphic" in2="alpha" operator="in" />
        </filter>
      </defs>
      <g ref={dust}>
        {particles.map(({ color }, index) => (
          <path key={index} d={star} fill={color} opacity="0" />
        ))}
      </g>
      <g ref={bird} opacity="0">
        <g ref={body}>
          <NibBrush sprite={sprite} blink={blink} />
        </g>
      </g>
    </svg>
  );
}
