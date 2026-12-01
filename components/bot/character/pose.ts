import type { Look } from "@/lib/bot/look";
import { paint, plain } from "./parts";

/**
 * How the character is put together and how it moves, free of the DOM. The
 * drawing is 400×400; the head (with its eyes, face and hat) turns about the
 * neck, over the body and behind the arms that a mood lifts.
 */
export type Mood = "idle" | "thinking" | "happy" | "waiting";

export const SIZE = 400;
export const NECK = { x: 200, y: 250 };

interface Pose {
  /** How far the head leans, in degrees, and where it sits. */
  lean: number;
  dx: number;
  dy: number;
  /** How it moves: the head's rise in pixels, its sway in degrees, and how long one turn takes. */
  rise: number;
  sway: number;
  period: number;
}

export const poses: Record<Mood, Pose> = {
  idle: { lean: 0, dx: 0, dy: 0, rise: 2, sway: 0, period: 4.2 },
  thinking: { lean: -7, dx: -2, dy: 0, rise: 1.5, sway: 1.5, period: 3 },
  happy: { lean: -2, dx: 0, dy: -1, rise: 6, sway: 1, period: 1.3 },
  waiting: { lean: -11, dx: -5, dy: 2, rise: 1.5, sway: 2, period: 2.6 },
};

export interface Moment {
  /** The head's lean in degrees, and its place. */
  lean: number;
  dx: number;
  dy: number;
  blink: boolean;
}

/** Where the head is at `time` (seconds). `seed` keeps bots out of step. */
export function moment(mood: Mood, time: number, seed = 0): Moment {
  const pose = poses[mood];
  const t = ((time + seed) / pose.period) * Math.PI * 2;
  return {
    lean: pose.lean + Math.sin(t / 2) * pose.sway,
    dx: pose.dx,
    dy: pose.dy - ((1 - Math.cos(t)) / 2) * pose.rise,
    blink: mood !== "happy" && (time + seed) % 4.6 < 0.13,
  };
}

export const rest = (mood: Mood): Moment => {
  const { lean, dx, dy } = poses[mood];
  return { lean, dx, dy, blink: false };
};

/** Glasses that leave little room are worn with smaller eyes, as in the art. */
const small = new Set(["round-glasses", "square-glasses", "star-glasses", "heart-glasses"]);

const known = (name: string) => name in plain || name in paint;

/** A look's parts, back to front: the body's, the head's, then the arms in front. */
export function parts(look: Look, mood: Mood, blink = false) {
  const eyes =
    look.face === "sunglasses"
      ? "none"
      : mood === "happy"
        ? "eyes-happy"
        : blink
          ? "eyes-blink"
          : small.has(look.face)
            ? "eyes-small"
            : "eyes-open";
  return {
    body: [`body-${mood}`, `neck-${look.neck}`].filter(known),
    head: ["head", eyes, `face-${look.face}`, `head-${look.head}`].filter(known),
    front: [`front-${mood}`].filter(known),
  };
}

/** The part of the drawing that is shown: all of it, or only the face where it is small. */
export function frame(
  look: Look,
  size: number,
  close?: "head" | "face" | "neck",
): { x: number; y: number; size: number } {
  if (close === "head") return { x: 48, y: 4, size: 304 };
  if (close === "face") return { x: 78, y: 80, size: 244 };
  if (close === "neck") return { x: 84, y: 180, size: 232 };
  const bare = look.head === "none" || look.head === "bandana";
  if (size < 40) return bare ? { x: 76, y: 76, size: 248 } : { x: 48, y: 0, size: 304 };
  return bare ? { x: 40, y: 84, size: 316 } : { x: 2, y: 2, size: 396 };
}
